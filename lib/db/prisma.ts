import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaPGlite } from "pglite-prisma-adapter";
import pg from "pg";
import { PrismaClient } from "@/generated/prisma/client";

type GlobalPrismaCache = {
  prisma?: PrismaClient;
  pgPool?: pg.Pool;
  pglitePromise?: Promise<PrismaClient>;
};

const globalForPrisma = globalThis as unknown as GlobalPrismaCache;

function hasDatabaseUrl(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function isPublishedHost(): boolean {
  return Boolean(process.env.CURSOR_APP_ID?.trim());
}

function isBuildPhase(): boolean {
  return (
    process.env.npm_lifecycle_event === "build" ||
    process.env.NEXT_PHASE === "phase-production-build"
  );
}

async function createPGlitePrisma(): Promise<PrismaClient> {
  const storageDir =
    process.env.NODE_ENV === "production" || process.env.VITEST
      ? undefined
      : path.join(process.cwd(), ".pglite");

  const client = new PGlite(storageDir);
  try {
    await client.exec(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())",
    );

    const appliedResult = await client.query<{ name: string }>(
      "SELECT name FROM schema_migrations",
    );
    const done = new Set(appliedResult.rows.map((r) => r.name));

    const migrationsDir = path.join(process.cwd(), "migrations");
    const files = (await readdir(migrationsDir).catch(() => []))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    for (const file of files.filter((f) => !done.has(f))) {
      const sql = await readFile(path.join(migrationsDir, file), "utf8");
      await client.transaction(async (tx) => {
        await tx.exec(sql);
        await tx.query("INSERT INTO schema_migrations (name) VALUES ($1)", [
          file,
        ]);
      });
    }

    const adapter = new PrismaPGlite(client);
    return new PrismaClient({ adapter });
  } catch (error) {
    await client.close().catch(() => undefined);
    throw error;
  }
}

export async function getPrisma(): Promise<PrismaClient> {
  if (hasDatabaseUrl()) {
    if (!globalForPrisma.prisma) {
      const connectionString = process.env.DATABASE_URL!.trim();
      globalForPrisma.pgPool ??= new pg.Pool({
        connectionString,
        max: 5,
      });
      const adapter = new PrismaPg(globalForPrisma.pgPool);
      globalForPrisma.prisma = new PrismaClient({ adapter });
    }
    return globalForPrisma.prisma;
  }

  if (isPublishedHost() && !isBuildPhase()) {
    throw new Error(
      "DATABASE_URL est requis en production. Déclarez la base PostgreSQL dans cursor-app.json ou configurez Neon PostgreSQL.",
    );
  }

  if (!globalForPrisma.pglitePromise) {
    globalForPrisma.pglitePromise = createPGlitePrisma().catch((error) => {
      globalForPrisma.pglitePromise = undefined;
      throw error;
    });
  }

  return globalForPrisma.pglitePromise;
}

export function getDatabaseMode(): "postgres" | "pglite-local" {
  return hasDatabaseUrl() ? "postgres" : "pglite-local";
}
