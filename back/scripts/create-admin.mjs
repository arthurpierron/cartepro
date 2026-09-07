import "dotenv/config";
import argon2 from "argon2";
import pg from "pg";

const [, , email, password, perm] = process.argv;

if (!email || !password) {
  console.error("Usage: node scripts/create-admin.mjs <email> <mot-de-passe> [ministers-pick]");
  process.exit(1);
}

if (perm !== undefined && perm !== "ministers-pick") {
  console.error(`create-admin: permission inconnue "${perm}" (seule "ministers-pick" est supportée)`);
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
  await client.query("begin");
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const { rows } = await client.query(
    `insert into users (email, password_hash, role) values ($1, $2, 'admin')
     returning id, email, role`,
    [email, passwordHash],
  );
  await client.query("insert into admins (user_id, ministers_pick) values ($1, $2)", [
    rows[0].id,
    perm === "ministers-pick",
  ]);
  await client.query("commit");
  console.log(
    `create-admin: compte créé — ${rows[0].email} (${rows[0].id})${perm ? " [ministers-pick]" : ""}`,
  );
} catch (err) {
  await client.query("rollback");
  if (err.code === "23505") {
    console.error(`create-admin: un compte existe déjà avec l'email ${email}`);
    process.exit(1);
  }
  throw err;
} finally {
  await client.end();
}
