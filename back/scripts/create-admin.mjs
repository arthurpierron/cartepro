// Crée un compte admin. Aucune route publique ne le permet — c'est
// volontaire, seul un accès direct à la base/au serveur peut créer un admin.
// Usage : node scripts/create-admin.mjs <email> <mot-de-passe>

import "dotenv/config";
import argon2 from "argon2";
import pg from "pg";

const [, , email, password] = process.argv;

if (!email || !password) {
  console.error("Usage: node scripts/create-admin.mjs <email> <mot-de-passe>");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("create-admin: DATABASE_URL manquant");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const { rows } = await client.query(
    `insert into users (email, password_hash, role) values ($1, $2, 'admin')
     returning id, email, role`,
    [email, passwordHash],
  );
  console.log(`create-admin: compte créé — ${rows[0].email} (${rows[0].id})`);
} catch (err) {
  if (err.code === "23505") {
    console.error(`create-admin: un compte existe déjà avec l'email ${email}`);
    process.exit(1);
  }
  throw err;
} finally {
  await client.end();
}
