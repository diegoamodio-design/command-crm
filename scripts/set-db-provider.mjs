#!/usr/bin/env node
/**
 * Switch the Prisma datasource provider between "sqlite" (local demo/dev) and
 * "postgresql" (production / AWS RDS) without hand-editing the schema.
 *
 * Usage:
 *   node scripts/set-db-provider.mjs postgresql
 *   node scripts/set-db-provider.mjs sqlite
 *
 * This works because every status/category field in the schema is a portable
 * `String` (validated in src/lib/constants.ts), not a native DB enum — so the
 * SAME schema is valid on both engines and only the provider line changes.
 *
 * Implementation note: we match the actual datasource `provider` LINE (not a
 * comment), so header comments that mention `provider = "..."` are never
 * touched. The generator's `provider = "prisma-client-js"` is also ignored.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const target = process.argv[2];
if (!["sqlite", "postgresql"].includes(target)) {
  console.error("Usage: set-db-provider.mjs <sqlite|postgresql>");
  process.exit(1);
}

const here = dirname(fileURLToPath(import.meta.url));
const schemaPath = join(here, "..", "prisma", "schema.prisma");

const lines = readFileSync(schemaPath, "utf8").split("\n");
// A real datasource provider line: starts with whitespace + `provider`,
// is NOT a comment, and points at a DB engine (sqlite|postgresql).
const lineRe = /^(\s*provider\s*=\s*)"(sqlite|postgresql)"(.*)$/;
let changed = false;
const next = lines.map((line) => {
  if (line.trimStart().startsWith("//")) return line; // skip comments
  const m = line.match(lineRe);
  if (!m) return line;
  changed = true;
  return `${m[1]}"${target}"${m[3]}`;
});

if (!changed) {
  console.error("Could not find a datasource provider line to update.");
  process.exit(1);
}
writeFileSync(schemaPath, next.join("\n"));
console.log(`Prisma datasource provider set to "${target}".`);
