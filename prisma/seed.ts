import "dotenv/config";
import { readFile } from "node:fs/promises";
import pg from "pg";

async function main() {
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!url) {
    console.log(
      "DATABASE_URL non défini : le seed SQL est automatiquement appliqué par PGlite au démarrage local.",
    );
    return;
  }

  const sql = await readFile("migrations/002_seed_demo.sql", "utf8");
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(sql);
    console.log("Seed de démonstration NEXORA appliqué avec succès.");
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("Erreur lors du seed :", err);
  process.exit(1);
});
