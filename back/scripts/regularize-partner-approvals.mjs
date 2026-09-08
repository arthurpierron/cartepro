// Rattrapage retour V1.0 (mail Thomas Vignal du 07/09) : le circuit de
// validation partenaire est restauré (décision motivée + traçabilité
// obligatoires), mais des partenaires ont été activés directement pendant
// la semaine passée, avant que ce circuit existe côté API. Ce script leur
// donne une décision et un motif rétroactifs, pour qu'ils soient dans un
// état cohérent avec le circuit — sans toucher leur partners_status
// (déjà approved, ça reste approved).
//
// Ne touche que les partenaires approved qui n'ont AUCUNE ligne dans
// partner_validations — idempotent, relançable sans dupliquer.
//
// Usage : node scripts/regularize-partner-approvals.mjs <email-admin>

import "dotenv/config";
import pg from "pg";

const [, , adminEmail] = process.argv;

if (!adminEmail) {
  console.error("Usage: node scripts/regularize-partner-approvals.mjs <email-admin>");
  process.exit(1);
}

const MOTIF = "Régularisation du 07/09 — partenaire activé avant la restauration du circuit de validation.";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("regularize-partner-approvals: DATABASE_URL manquant");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  const { rows: adminRows } = await client.query(
    "select id from users where email = $1 and role = 'admin'",
    [adminEmail],
  );
  if (adminRows.length === 0) {
    console.error(`regularize-partner-approvals: aucun admin trouvé pour l'email ${adminEmail}`);
    process.exit(1);
  }
  const agentId = adminRows[0].id;

  const { rows: orphans } = await client.query(
    `select p.user_id, p.company_name, p.siren
     from partners p
     where p.partners_status = 'approved'
       and not exists (
         select 1 from partner_validations pv where pv.partner_id = p.user_id
       )`,
  );

  if (orphans.length === 0) {
    console.log("regularize-partner-approvals: aucun partenaire à régulariser");
  } else {
    for (const p of orphans) {
      await client.query(
        `insert into partner_validations (partner_id, agent_id, decision, motif)
         values ($1, $2, 'approved', $3)`,
        [p.user_id, agentId, MOTIF],
      );
      console.log(`regularize-partner-approvals: ${p.company_name} (${p.siren}) régularisé`);
    }
    console.log(`regularize-partner-approvals: ${orphans.length} partenaire(s) régularisé(s)`);
  }
} finally {
  await client.end();
}
