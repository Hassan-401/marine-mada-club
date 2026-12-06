// Builds db/seed.sql from the demo dataset and loads it into D1.
//   node scripts/seed-db.mjs            → local D1 (wrangler dev state)
//   node scripts/seed-db.mjs --remote   → the production D1 (asks wrangler to confirm)
//   node scripts/seed-db.mjs --sql-only → only write db/seed.sql
//   add --prod to load the PRODUCTION data (db/seed/prod.ts → db/seed.prod.sql) instead of the demo
import { build } from "esbuild";
import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = new Set(process.argv.slice(2));
const prod = args.has("--prod");
const entry = prod ? "db/seed/prod.ts" : "db/seed/build-sql.ts";
const sqlFile = prod ? "db/seed.prod.sql" : "db/seed.sql";
const dir = mkdtempSync(join(tmpdir(), "mm-seed-"));
const outfile = join(dir, "build-sql.mjs");

await build({
  entryPoints: [entry],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile,
  tsconfig: "tsconfig.json",
  logLevel: "warning",
});

execFileSync(process.execPath, [outfile, sqlFile], { stdio: "inherit" });
rmSync(dir, { recursive: true, force: true });

if (!args.has("--sql-only")) {
  const target = args.has("--remote") ? "--remote" : "--local";
  execSync(`npx wrangler d1 execute marine-mada-db ${target} --file ${sqlFile}`, { stdio: "inherit" });
}
