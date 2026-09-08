// Retour V1.0 (mail Thomas Vignal du 07/09) : le découvert est supprimé, le
// solde ne peut plus jamais passer sous 0. Mais des salariés peuvent être
// en négatif dans l'historique, produit sous l'ancienne règle — ces
// transactions sont validées, donc immuables, on ne les efface pas.
//
// Décision : abondement de régularisation à la charge du Ministère. Pour
// chaque salarié en négatif, une transaction credit ramène exactement le
// solde à 0€ — l'historique reste lisible (on voit le négatif, puis la
// régularisation, jamais une écriture modifiée ou supprimée).
//
// Idempotent par construction : le solde est recalculé à chaque exécution,
// donc un salarié déjà à 0 ou positif n'est pas retouché lors d'un second
// passage.
//
// Usage : node scripts/regularize-negative-balances.mjs <email-admin>

import "dotenv/config";
import pg from "pg";
import { recordAuditLog } from "./lib/audit-log.mjs";

const [, , adminEmail] = process.argv;

if (!adminEmail) {
  console.error("Usage: node scripts/regularize-negative-balances.mjs <email-admin>");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("regularize-negative-balances: DATABASE_URL manquant");
  process.exit(1);
}

function euros(cents) {
  return (cents / 100).toFixed(2).replace(".", ",") + " €";
}

const client = new pg.Client({ connectionString: url });
await client.connect();

try {
  const { rows: adminRows } = await client.query(
    "select id from users where email = $1 and role = 'admin'",
    [adminEmail],
  );
  if (adminRows.length === 0) {
    console.error(`regularize-negative-balances: aucun admin trouvé pour l'email ${adminEmail}`);
    process.exit(1);
  }
  const agentId = adminRows[0].id;

  const { rows: negatives } = await client.query(`
    select e.user_id, u.email,
           coalesce(sum(case when t.type = 'credit' then t.amount_cents else -t.amount_cents end), 0)::bigint as balance
    from employees e
    join users u on u.id = e.user_id
    left join transactions t on t.employee_id = e.user_id
    group by e.user_id, u.email
    having coalesce(sum(case when t.type = 'credit' then t.amount_cents else -t.amount_cents end), 0) < 0
  `);

  if (negatives.length === 0) {
    console.log("regularize-negative-balances: aucun salarié en négatif, rien à régulariser");
  } else {
    let totalCents = 0;
    for (const emp of negatives) {
      const amountCents = -Number(emp.balance);
      const motif = `Régularisation du 07/09 — solde plafonné à 0€ (suppression du découvert). Montant régularisé : ${euros(amountCents)}, à la charge du Ministère.`;

      await client.query("begin");
      try {
        const { rows: inserted } = await client.query(
          `insert into transactions (employee_id, amount_cents, type)
           values ($1, $2, 'credit')
           returning id`,
          [emp.user_id, amountCents],
        );
        await recordAuditLog(client, {
          actorId: agentId,
          actorRole: "admin",
          action: "employee.credit",
          targetType: "employee",
          targetId: emp.user_id,
          payload: {
            motif,
            amountCents,
            transactionId: inserted[0].id,
            reason: "negative-balance-regularization",
          },
        });
        await client.query("commit");
      } catch (err) {
        await client.query("rollback");
        throw err;
      }

      totalCents += amountCents;
      console.log(`regularize-negative-balances: ${emp.email} régularisé (+${euros(amountCents)})`);
    }
    console.log(
      `regularize-negative-balances: ${negatives.length} salarié(s) régularisé(s), coût total : ${euros(totalCents)}`,
    );
  }
} finally {
  await client.end();
}
