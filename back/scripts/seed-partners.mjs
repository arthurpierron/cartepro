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
    siren: "842731605",
    companyName: "Le Comptoir du Midi",
    category: "Restauration",
    email: "comptoir.midi@example.fr",
    companyDescription: "Restaurant de cuisine traditionnelle et restauration sur place (Restauration)",
    socialPurpose: "L'exploitation de tous fonds de commerce de restauration traditionnelle, la préparation de repas, la restauration sur place, la vente à emporter, la fourniture de boissons et toutes activités connexes.",
    location: "Provence-Alpes-Côte d'Azur",
  },
  {
    siren: "531864207",
    companyName: "Épicerie Sainte-Claire",
    category: "Alimentation",
    email: "epicerie.sainte-claire@example.fr",
    companyDescription: "Épicerie de proximité proposant des produits alimentaires du quotidien (Alimentation)",
    socialPurpose: "Le commerce de détail de produits alimentaires du quotidien, produits frais, boissons, produits locaux et régionaux, articles de bazar et de consommation courante.",
    location: "Hauts-de-France",
  },
  {
    siren: "719405283",
    companyName: "Librairie Vasseur",
    category: "Culture",
    email: "librairie.vasseur@example.fr",
    companyDescription: "Librairie indépendante proposant livres, presse et animations culturelles (Culture et loisirs)",
    socialPurpose: "Le commerce de détail de livres neufs et d'occasion, d'articles de papeterie, de presse et de jeux, ainsi que l'organisation d'événements et d'animations culturelles.",
    location: "Nouvelle-Aquitaine",
  },
  {
    siren: "463928170",
    companyName: "Pharmacie du Parc",
    category: "Santé",
    email: "pharmacie.parc@example.fr",
    companyDescription: "Pharmacie de proximité et conseil en santé au quotidien (Santé)",
    socialPurpose: "L'exploitation d'une officine de pharmacie, le commerce de détail de produits pharmaceutiques, parapharmaceutiques, de matériel médical et le conseil en santé.",
    location: "Île-de-France",
  },
  {
    siren: "608157492",
    companyName: "Transports Régionaux Unifiés",
    category: "Mobilité",
    email: "transports.regionaux.unifies@example.fr",
    companyDescription: "Service de transport régional pour les déplacements du quotidien (Mobilité)",
    socialPurpose: "L'exploitation de services de transports publics et privés de personnes, la gestion de réseaux de mobilité urbaine et interurbaine et toutes prestations de services associées.",
    location: "Auvergne-Rhône-Alpes",
  },
  {
    siren: "275640813",
    companyName: "Sport Loisirs Aubagne",
    category: "Sport",
    email: "sport.loisirs.aubagne@example.fr",
    companyDescription: "Espace dédié aux activités sportives, au loisir et au bien-être (Sport)",
    socialPurpose: "La création, l'organisation, la gestion et l'animation de complexes ou salles dédiés aux activités sportives, récréatives, de loisirs et de bien-être.",
    location: "Occitanie",
  },
  {
    siren: "394817260",
    companyName: "L'Épi d'Or",
    category: "Alimentation",
    email: "boulangerie.epi.dor@example.fr",
    companyDescription: "Boulangerie-pâtisserie artisanale et vente de produits régionaux (Alimentation)",
    socialPurpose: "La fabrication et la vente au détail de pain, viennoiseries, pâtisseries, confiseries, traiteur et produits alimentaires régionaux.",
    location: "Bretagne",
  },
  {
    siren: "918273645",
    companyName: "Cinéma Lumina",
    category: "Culture",
    email: "cinema.lumina@example.fr",
    companyDescription: "Cinéma indépendant et centre de diffusion culturelle (Culture et loisirs)",
    socialPurpose: "L'exploitation de salles de projection cinématographique, l'organisation d'événements culturels, de festivals et la diffusion d'œuvres audiovisuelles.",
    location: "Pays de la Loire",
  },
  {
    siren: "736451928",
    companyName: "Nature & Jardin",
    category: "Culture",
    email: "nature.jardin.azur@example.fr",
    companyDescription: "Jardinerie, pépinière et vente de matériel d'horticulture (Jardinage)",
    socialPurpose: "La vente au détail de plantes, fleurs, articles de jardinerie, matériel horticole, produits d'aménagement extérieur et articles pour animaux de compagnie.",
    location: "Normandie",
  },
  {
    siren: "827163549",
    companyName: "Le Lagon Bleu",
    category: "Sport",
    email: "centre.aquatique.lagon@example.fr",
    companyDescription: "Complexe aquatique, remise en forme et activités nautiques (Sport)",
    socialPurpose: "La gestion, l'exploitation et l'animation de structures aquatiques, de centres de remise en forme et l'enseignement des activités physiques et sportives d'entretien.",
    location: "Centre-Val de Loire",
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
