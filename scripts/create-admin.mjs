// Creates the first administrator account and prints a one-time link to set its password.
// No password is ever typed on the command line or stored in shell history.
//
//   node scripts/create-admin.mjs --phone 01xxxxxxxxx --name "Nadia Farouk"            (local D1)
//   node scripts/create-admin.mjs --phone 01xxxxxxxxx --name "Nadia Farouk" --remote   (production)
//   add --site https://marinemadasc.com to print the link for the live domain
import { execSync } from "node:child_process";
import { webcrypto as crypto } from "node:crypto";

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
// Sign-in is by mobile number (same normalisation as src/lib/phone.ts for Egyptian mobiles).
const rawPhone = (opt("phone") ?? "").replace(/[\s().-]/g, "");
const phone = /^(\+20|0020|20)?0?1[0125]\d{8}$/.test(rawPhone) ? "0" + rawPhone.slice(-10) : null;
const email = opt("email")?.trim().toLowerCase() ?? null;
const name = opt("name")?.trim();
const remote = args.includes("--remote");
const site = opt("site") ?? (remote ? "https://marinemadasc.com" : "http://localhost:3000");
if (!phone || !name || (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))) {
  console.error('Usage: node scripts/create-admin.mjs --phone 01xxxxxxxxx --name "Full Name" [--email you@example.com] [--remote] [--site https://…]');
  process.exit(1);
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newId = (p) => `${p}_${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
const b64url = (buf) => Buffer.from(buf).toString("base64url");
const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
const tokenHash = b64url(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

const userId = newId("us");
const expires = new Date(Date.now() + 2 * 86_400_000).toISOString();
const sql = [
  `INSERT INTO users (id, role, admin_level, phone, email, name_i18n, status) VALUES (${q(userId)}, 'admin', 'owner', ${q(phone)}, ${email ? q(email) : "NULL"}, ${q(JSON.stringify({ en: name, ar: name }))}, 'invited')`,
  `INSERT INTO auth_tokens (id, user_id, kind, expires_at) VALUES (${q(tokenHash)}, ${q(userId)}, 'invite', ${q(expires)})`,
].join("; ");

execSync(`npx wrangler d1 execute marine-mada-db ${remote ? "--remote" : "--local"} --command "${sql.replace(/"/g, '\\"')}"`, { stdio: "inherit" });
console.log(`\nAdmin created: ${phone}\nOpen this link within 48 hours to choose the password:\n\n  ${site}/portal/access/${token}\n`);
