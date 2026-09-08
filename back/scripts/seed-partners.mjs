// Seed déterministe des 6 enseignes de démonstration (retour V1.0, cf. mail
// Thomas Vignal du 07/09 — remplace les 4 anciens partenaires nominatifs).
// Idempotent : peut être relancé sur une base déjà seedée sans dupliquer
// ni écraser (ON CONFLICT DO NOTHING partout).
//
// Chaque partenaire est créé déjà `approved`, avec une décision tracée dans
// partner_validations (agent = compte système "seed", motif explicite) —
// cohérent avec le circuit de validation même si le seed ne passe pas par
// les routes HTTP.
//
// Usage : node scripts/seed-partners.mjs

import "dotenv/config";
import argon2 from "argon2";
import pg from "pg";

const SEED_AGENT_EMAIL = "seed-system@cartepro.local";
// Compte système sans vocation à être utilisé pour une vraie connexion —
// seulement pour attribuer un agent_id aux décisions du seed.
const SEED_AGENT_PASSWORD = "seed-system-account-not-for-login";
const DEMO_PARTNER_PASSWORD = "demo-password-1234";

const PARTNERS = [
  {
    siren: "900000001",
    companyName: "Le Comptoir du Midi",
    category: "Restauration",
    email: "contact@comptoir-du-midi.demo.local",
    companyDescription: "Restaurant de quartier, cuisine du marché.",
    socialPurpose: "Restauration traditionnelle.",
    location: "Provence-Alpes-Côte d'Azur",
  },
  {
    siren: "900000002",
    companyName: "Épicerie Sainte-Claire",
    category: "Alimentation",
    email: "contact@epicerie-sainte-claire.demo.local",
    companyDescription: "Épicerie de proximité, produits locaux et vrac.",
    socialPurpose: "Commerce de détail alimentaire.",
    location: "Auvergne-Rhône-Alpes",
  },
  {
    siren: "900000003",
    companyName: "Librairie Vasseur",
    category: "Culture",
    email: "contact@librairie-vasseur.demo.local",
    companyDescription: "Librairie indépendante généraliste.",
    socialPurpose: "Vente de livres et fournitures culturelles.",
    location: "Hauts-de-France",
  },
  {
    siren: "900000004",
    companyName: "Pharmacie du Parc",
    category: "Santé",
    email: "contact@pharmacie-du-parc.demo.local",
    companyDescription: "Officine de quartier.",
    socialPurpose: "Pharmacie d'officine.",
    location: "Nouvelle-Aquitaine",
  },
  {
    siren: "900000005",
    companyName: "Transports Régionaux Unifiés",
    category: "Mobilité",
    email: "contact@tru-mobilite.demo.local",
    companyDescription: "Réseau de transport régional multimodal.",
    socialPurpose: "Transport de voyageurs.",
    location: "Occitanie",
  },
  {
    siren: "900000006",
    companyName: "Sport Loisirs Aubagne",
    category: "Sport",
    email: "contact@sport-loisirs-aubagne.demo.local",
    companyDescription: "Magasin d'articles de sport et location de matériel.",
    socialPurpose: "Commerce d'articles de sport.",
    location: "Provence-Alpes-Côte d'Azur",
  },
];

async function ensureSeedAgent(client) {
  const passwordHash = await argon2.hash(SEED_AGENT_PASSWORD, { type: argon2.argon2id });
  const { rows } = await client.query(
    `insert into users (email, password_hash, role)
     values ($1, $2, 'admin')
     on conflict (email) do update set email = excluded.email
     returning id`,
    [SEED_AGENT_EMAIL, passwordHash],
  );
  return rows[0].id;
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("seed-partners: DATABASE_URL manquant");
    process.exit(1);
  }

  const client = new pg.Client({ connectionString: url });
  await client.connect();

  try {
    const agentId = await ensureSeedAgent(client);
    const passwordHash = await argon2.hash(DEMO_PARTNER_PASSWORD, { type: argon2.argon2id });

    let created = 0;
    for (const p of PARTNERS) {
      await client.query("begin");
      try {
        const { rows: companyRows } = await client.query(
          `insert into companies (siren, company_name)
           values ($1, $2)
           on conflict (siren) do update set company_name = excluded.company_name
           returning company_id`,
          [p.siren, p.companyName],
        );
        const companyId = companyRows[0].company_id;

        const { rows: userRows } = await client.query(
          `insert into users (email, password_hash, role)
           values ($1, $2, 'partner')
           on conflict (email) do nothing
           returning id`,
          [p.email, passwordHash],
        );
        if (userRows.length === 0) {
          // Déjà seedé : on ne recrée rien, on ne recompte pas.
          await client.query("commit");
          continue;
        }
        const userId = userRows[0].id;

        await client.query(
          `insert into partners
             (user_id, company_id, company_name, company_description, location, siren,
              social_purpose, partners_status, category)
           values ($1, $2, $3, $4, $5, $6, $7, 'approved', $8)`,
          [
            userId,
            companyId,
            p.companyName,
            p.companyDescription,
            p.location,
            p.siren,
            p.socialPurpose,
            p.category,
          ],
        );

        await client.query(
          `insert into partner_validations (partner_id, agent_id, decision, motif)
           values ($1, $2, 'approved', $3)`,
          [userId, agentId, "Partenaire de démonstration — décision initiale du seed déterministe (07/09)."],
        );

        await client.query("commit");
        created += 1;
      } catch (err) {
        await client.query("rollback");
        throw err;
      }
    }

    console.log(
      `seed-partners: ${created} enseigne(s) créée(s), ${PARTNERS.length - created} déjà présente(s)`,
    );
  } finally {
    await client.end();
  }
}

await main();
