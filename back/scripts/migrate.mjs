// Applique les migrations SQL en attente (back/db/migrations/*.sql), dans l'ordre.
// Chaque fichier tourne dans sa transaction et est inscrit dans schema_migrations.
// Forward-only : pour défaire, ajouter une nouvelle migration.
//
// Base ciblée : MIGRATE_TEST_DATABASE_URL si NODE_ENV=test, sinon
// MIGRATE_DATABASE_URL — le rôle superuser, jamais DATABASE_URL (rôle
// applicatif restreint, sans les droits CREATE ROLE/GRANT dont ce script
// a besoin pour audit_log.sql).
// Usage : node scripts/migrate.mjs  (npm run db:migrate)

import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import pg from "pg";

const MIGRATIONS_DIR = fileURLToPath(new URL("../db/migrations/", import.meta.url));

async function main() {
  const url =
    process.env.NODE_ENV === "test"
      ? (process.env.MIGRATE_TEST_DATABASE_URL ?? process.env.MIGRATE_DATABASE_URL)
      : process.env.MIGRATE_DATABASE_URL;

  if (!url) {
    console.error(
      "migrate: MIGRATE_DATABASE_URL manquant (ou MIGRATE_TEST_DATABASE_URL si NODE_ENV=test)",
    );
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: url });
  await client.connect();

  try {
    await client.query(`
      create table if not exists schema_migrations (
        filename   text primary key,
        applied_at timestamptz not null default now()
      )
    `);

    const { rows } = await client.query("select filename from schema_migrations");
    const applied = new Set(rows.map((r) => r.filename));

    // init.sql en premier, le reste par ordre alphabétique.
    const files = (await readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith(".sql"))
      .sort((a, b) =>
        a === "init.sql" ? -1 : b === "init.sql" ? 1 : a.localeCompare(b),
      );

    const pending = files.filter((f) => !applied.has(f));

    if (pending.length === 0) {
      console.log(
        `migrate: rien à appliquer (${files.length} migration(s) déjà en base)`,
      );
      return;
    }

    for (const file of pending) {
      const sql = await readFile(MIGRATIONS_DIR + file, "utf8");
      process.stdout.write(`migrate: ${file} … `);
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query(
          "insert into schema_migrations (filename) values ($1)",
          [file],
        );
        await client.query("commit");
        console.log("ok");
      } catch (err) {
        await client.query("rollback");
        console.log("échec");
        throw err;
      }
    }

    console.log(`migrate: ${pending.length} migration(s) appliquée(s)`);
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
