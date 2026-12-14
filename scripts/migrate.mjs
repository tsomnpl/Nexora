import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL?.trim() ?? "";
const files = (await readdir("migrations").catch(() => []))
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (url === "" || files.length === 0) {
  console.log("migrate: DATABASE_URL unset or no migrations — skipping");
  process.exit(0);
}

const directUrl =
  process.env.DIRECT_URL?.trim() ||
  process.env.DATABASE_URL_UNPOOLED?.trim() ||
  url;

const client = new pg.Client({ connectionString: directUrl });
await client.connect();

try {
  await client.query("set lock_timeout = '60s'");
  await client.query("select pg_advisory_lock(7272741)");
  await client.query(
    "create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const done = new Set(
    (await client.query("select name from schema_migrations")).rows.map(
      (r) => r.name,
    ),
  );
  const seedEnabled = process.env.NEXORA_SEED_DEMO === "true";
  for (const file of files.filter((f) => !done.has(f))) {
    const isSeedFile = /seed/i.test(file);
    if (isSeedFile && !seedEnabled) {
      console.log(
        `migrate: skipped ${file} (set NEXORA_SEED_DEMO=true to apply demo seed)`,
      );
      continue;
    }
    await client.query("begin");
    try {
      await client.query(await readFile(`migrations/${file}`, "utf8"));
      await client.query("insert into schema_migrations (name) values ($1)", [
        file,
      ]);
      await client.query("commit");
      console.log(`migrate: applied ${file}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} finally {
  await client.end();
}
