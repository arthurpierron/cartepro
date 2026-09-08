// Prépare la base de test : la crée si besoin, puis applique les migrations.
// Lancé par `pretest` avant `npm test`.

import "dotenv/config";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pg from "pg";

// CREATE DATABASE veut un rôle avec le droit CREATEDB : le rôle applicatif
// restreint (TEST_DATABASE_URL, cartepro_app) ne l'a pas — on se connecte
// avec le superuser des migrations pour cette étape.
const migrateTestUrl = process.env.MIGRATE_TEST_DATABASE_URL;
if (!migrateTestUrl) {
  console.error("setup-test-db: MIGRATE_TEST_DATABASE_URL manquant");
  process.exit(1);
}

const dbName = new URL(migrateTestUrl).pathname.slice(1);
if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(dbName)) {
  console.error(`setup-test-db: nom de base invalide (${dbName})`);
  process.exit(1);
}

// Connexion à la base de maintenance `postgres` pour un éventuel CREATE DATABASE.
const adminUrl = new URL(migrateTestUrl);
adminUrl.pathname = "/postgres";

const admin = new pg.Client({ connectionString: adminUrl.toString() });
await admin.connect();
try {
  await admin.query(`create database "${dbName}"`);
  console.log(`setup-test-db: base ${dbName} créée`);
} catch (err) {
  if (err.code === "42P04") console.log(`setup-test-db: base ${dbName} déjà présente`);
  else throw err;
} finally {
  await admin.end();
}

execFileSync("node", [fileURLToPath(new URL("./migrate.mjs", import.meta.url))], {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: "test" },
});
