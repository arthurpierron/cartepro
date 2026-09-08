// Archive un partenaire par SIREN (retour V1.0, mail Thomas Vignal du 07/09) :
// conserve la fiche et toutes ses transactions intactes (aucune contrainte
// de clé étrangère désactivée, aucune écriture réécrite), retire seulement
// sa visibilité commerciale (catalogue, recherche — cf. catalog.service.ts,
// un partenaire "archived" ne matche plus jamais le filtre "approved").
//
// Idempotent : relancer sur un partenaire déjà archivé ne fait rien de plus
// (pas de double entrée audit_log).
//
// Usage : node scripts/archive-partner.mjs <siren> <email-admin> <motif>

import "dotenv/config";
import pg from "pg";
import { recordAuditLog } from "./lib/audit-log.mjs";

const [, , siren, adminEmail, motif] = process.argv;

if (!siren || !adminEmail || !motif) {
  console.error("Usage: node scripts/archive-partner.mjs <siren> <email-admin> <motif>");
  process.exit(1);
}
if (!/^\d{9}$/.test(siren)) {
  console.error("archive-partner: siren doit contenir exactement 9 chiffres");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("archive-partner: DATABASE_URL manquant");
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
    console.error(`archive-partner: aucun admin trouvé pour l'email ${adminEmail}`);
    process.exit(1);
  }
  const agentId = adminRows[0].id;

  const { rows: partnerRows } = await client.query(
    `select p.user_id, p.company_name, p.partners_status
     from partners p
     where p.siren = $1`,
    [siren],
  );
  if (partnerRows.length === 0) {
    console.error(`archive-partner: aucun partenaire trouvé pour le siren ${siren}`);
    process.exit(1);
  }
  const partner = partnerRows[0];

  if (partner.partners_status === "archived") {
    console.log(`archive-partner: ${partner.company_name} (${siren}) déjà archivé, rien à faire`);
    process.exit(0);
  }

  await client.query("begin");
  try {
    await client.query("update partners set partners_status = 'archived' where user_id = $1", [
      partner.user_id,
    ]);
    await recordAuditLog(client, {
      actorId: agentId,
      actorRole: "admin",
      action: "partner.archive",
      targetType: "partner",
      targetId: partner.user_id,
      payload: { motif },
    });
    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  }

  console.log(`archive-partner: ${partner.company_name} (${siren}) archivé — motif : ${motif}`);
} finally {
  await client.end();
}
