// RGPD Art. 30 (mail Florine Pontaillac) : l'historique des transactions
// permet de déduire les habitudes de fréquentation d'un salarié (quel
// partenaire, quand). Rétention fixée à 13 mois pour cette finalité.
//
// Mécanisme choisi : anonymisation, pas purge. Après 13 mois, partner_id est
// mis à null sur la transaction — le fait comptable (montant, type, date,
// salarié) reste intact et immuable (obligation comptable + irréversibilité
// des transactions validées), seul le lien vers "chez qui" disparaît. Le
// solde (SUM sur amount_cents/type) n'est jamais affecté par ce champ.
//
// Idempotent par construction : ne touche que les lignes qui ont encore un
// partner_id après la date de coupure ; déjà anonymisées, elles ne
// remontent plus au passage suivant.
//
// Usage : node scripts/anonymize-old-transactions.mjs <email-admin>

import "dotenv/config";
import pg from "pg";
import { recordAuditLog } from "./lib/audit-log.mjs";

const [, , adminEmail] = process.argv;
const RETENTION_MONTHS = 13;

if (!adminEmail) {
  console.error("Usage: node scripts/anonymize-old-transactions.mjs <email-admin>");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("anonymize-old-transactions: DATABASE_URL manquant");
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
    console.error(`anonymize-old-transactions: aucun admin trouvé pour l'email ${adminEmail}`);
    process.exit(1);
  }
  const agentId = adminRows[0].id;

  await client.query("begin");
  try {
    const { rows: updated } = await client.query(
      `update transactions
       set partner_id = null
       where partner_id is not null
         and created_at < now() - interval '${RETENTION_MONTHS} months'
       returning id`,
    );

    if (updated.length === 0) {
      console.log("anonymize-old-transactions: aucune transaction à anonymiser");
    } else {
      await recordAuditLog(client, {
        actorId: agentId,
        actorRole: "admin",
        action: "transactions.anonymize",
        targetType: "transaction",
        payload: {
          motif: `Anonymisation RGPD — rétention ${RETENTION_MONTHS} mois dépassée, partner_id retiré (montant et salarié conservés pour la comptabilité).`,
          count: updated.length,
          retentionMonths: RETENTION_MONTHS,
        },
      });
      console.log(`anonymize-old-transactions: ${updated.length} transaction(s) anonymisée(s)`);
    }
    await client.query("commit");
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
} finally {
  await client.end();
}
