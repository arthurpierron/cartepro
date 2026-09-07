// Insère le jeu de catégories de départ. Idempotent (ON CONFLICT DO NOTHING).
// Sera repris dans le seed global (livrable Thomas).
// Usage : node scripts/seed-categories.mjs

import "dotenv/config";
import pg from "pg";

const CATEGORIES = [
  "Alimentation",
  "Restauration",
  "Culture et loisirs",
  "Presse",
  "Santé",
  "Formation",
  "Automobile",
  "Services à la personne",
];

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("seed-categories: DATABASE_URL manquant");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const { rowCount } = await client.query(
    `insert into categories (name)
     select unnest($1::text[])
     on conflict (name) do nothing`,
    [CATEGORIES],
  );
  console.log(`seed-categories: ${rowCount} ajoutée(s), ${CATEGORIES.length - rowCount} déjà présente(s)`);
} finally {
  await client.end();
}
