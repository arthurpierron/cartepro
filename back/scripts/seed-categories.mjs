// Insère le jeu de catégories de départ. Idempotent (ON CONFLICT DO NOTHING).
// Six catégories, une par enseigne du seed de partenaires (retour V1.0,
// cf. mail Thomas Vignal du 07/09) — pas plus.
// Usage : node scripts/seed-categories.mjs

import "dotenv/config";
import pg from "pg";

export const CATEGORIES = ["Restauration", "Alimentation", "Culture", "Santé", "Mobilité", "Sport"];

async function main() {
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
}

// Exécuté directement (pas importé par seed-partners.mjs).
if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
