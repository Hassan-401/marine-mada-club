// Sets the passwords of existing staff accounts (coaches / office / media) from a file you keep private.
//
//   node scripts/set-passwords.mjs [.env.accounts] [--remote] [--check]
//
// File format, one account per line (lines starting with # are ignored):
//   01098472206=the-password
//
// Only numbers that already have a coach / office account are touched (never players or the
// owner). Passwords are hashed here (PBKDF2, same format as src/server/crypto.ts) — only the
// hashes go to the database, and nothing is printed except the numbers that were updated.
// The accounts become active, old sign-in links for them are cleared,
// and any open sessions are signed out. --check only lists which numbers match, changing nothing.
// Delete the file once you're done.
import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const remote = args.includes("--remote");
const check = args.includes("--check");
const file = args.find((a) => !a.startsWith("--")) ?? ".env.accounts";
const where = remote ? "--remote" : "--local";

// same normalisation as src/lib/phone.ts (Egyptian mobiles)
function normalizePhone(raw) {
  let d = String(raw)
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, "");
  if (d.startsWith("0020")) d = d.slice(4);
  else if (d.startsWith("20") && d.length === 12) d = d.slice(2);
  if (d.length === 10 && d.startsWith("1")) d = "0" + d;
  return /^01[0125]\d{8}$/.test(d) ? d : null;
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100_000 }, key, 256));
  return `pbkdf2$100000$${Buffer.from(salt).toString("base64")}$${Buffer.from(bits).toString("base64")}`;
}

// Reads go through --command: on the remote database a --file run is an import and returns no rows.
function query(sql) {
  const out = execSync(`npx wrangler d1 execute marine-mada-db ${where} --json --command "${sql}"`, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  return JSON.parse(out.slice(out.indexOf("[")))[0].results;
}

// Writes (password hashes only, never the passwords) go through a temporary file.
function write(sql) {
  const tmp = join(tmpdir(), `mm-${Date.now()}.sql`);
  writeFileSync(tmp, sql);
  try {
    execSync(`npx wrangler d1 execute marine-mada-db ${where} --file "${tmp}"`, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } finally {
    rmSync(tmp, { force: true });
  }
}
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

const entries = [];
for (const [i, line] of readFileSync(file, "utf8").replace(/^﻿/, "").split(/\r?\n/).entries()) {
  const t = line.trim();
  if (!t || t.startsWith("#")) continue;
  const eq = t.indexOf("=");
  const phone = eq > 0 ? normalizePhone(t.slice(0, eq)) : null;
  let password = eq > 0 ? t.slice(eq + 1).trim() : "";
  if (/^(["']).*\1$/.test(password)) password = password.slice(1, -1);
  if (!phone) {
    console.log(`line ${i + 1}: not a valid mobile number — skipped`);
    continue;
  }
  if (password.length < 8) {
    console.log(`${phone}: password shorter than 8 characters — skipped`);
    continue;
  }
  entries.push({ phone, password });
}
if (!entries.length) process.exit(console.log("Nothing to do."));

// phones are validated digits only, so they are safe inside the command
const rows = query(`SELECT id, phone FROM users WHERE role != 'player' AND (admin_level IS NULL OR admin_level = 'office') AND phone IN (${entries.map((e) => q(e.phone)).join(",")})`);
const ids = new Map(rows.map((r) => [r.phone, r.id]));

const sql = [];
const done = [];
for (const e of entries) {
  const id = ids.get(e.phone);
  if (!id) {
    console.log(`${e.phone}: no coach / office account with this number — skipped`);
    continue;
  }
  done.push(e.phone);
  if (check) continue;
  sql.push(
    `UPDATE users SET password_hash = ${q(await hashPassword(e.password))}, status = 'active' WHERE id = ${q(id)};`,
    `DELETE FROM auth_tokens WHERE user_id = ${q(id)};`,
    `DELETE FROM auth_sessions WHERE user_id = ${q(id)};`,
  );
}
if (check) process.exit(console.log(`\nCheck only — ${done.length} number(s) match an account:\n  ${done.join("\n  ") || "—"}`));
if (sql.length) write(sql.join("\n"));
console.log(`\nUpdated ${done.length} account(s) ${remote ? "on the live site" : "locally"}:\n  ${done.join("\n  ") || "—"}`);
console.log(`\nDelete ${file} now — the passwords shouldn't stay on disk.`);
