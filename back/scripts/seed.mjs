import "dotenv/config";
import argon2 from "argon2";
import pg from "pg";
import { recordAuditLog } from "./lib/audit-log.mjs";

const SEED_ADMIN_EMAIL = "seed-admin@cartepro.local";
const SEED_ADMIN_PASSWORD = "seed-admin-password-1234";
const SEED_PARTNER_PASSWORD = "seed-partner-password-1234";
const SEED_EMPLOYEE_PASSWORD = "seed-employee-password-1234";
const SEED_CREATED_AT = "2026-06-01T00:00:00.000Z";

import seedData from "./seedData.js";

const { PARTNERS, EMPLOYEES, TRANSACTIONS } = seedData;

async function ensureSeedAdmin(client) {
  const passwordHash = await argon2.hash(SEED_ADMIN_PASSWORD, { type: argon2.argon2id });
  const { rows } = await client.query(
    `insert into users (email, password_hash, role)
     values ($1, $2, 'admin')
      on conflict (email) do update
      set email = excluded.email,
          created_at = $3
     returning id`,
        [SEED_ADMIN_EMAIL, passwordHash, SEED_CREATED_AT],
  );
  return rows[0].id;
}

async function seedEmployee(client, employee, adminId, passwordHash) {
  await client.query("begin");
  try {
    const { rows: companyRows } = await client.query(
      "select company_id from companies where siren = $1",
      [employee.employerSiren],
    );
    if (companyRows.length === 0) {
      throw new Error(`Partenaire introuvable pour le SIREN ${employee.employerSiren}`);
    }

    const { rows: userRows } = await client.query(
      `insert into users (email, password_hash, role, created_at)
       values ($1, $2, 'employee', $3)
       on conflict (email) do update
       set created_at = $3
       returning id`,
      [employee.email, passwordHash, SEED_CREATED_AT],
    );
    let employeeId = userRows[0]?.id;

    let employeeCreated = false;
    if (employeeId) {
      const { rows: employeeRows } = await client.query(
        `insert into employees (user_id, first_name, last_name, employer_id, employee_status)
         values ($1, $2, $3, $4, 'approved')
         on conflict (user_id) do nothing
         returning user_id`,
        [employeeId, employee.firstName, employee.lastName, companyRows[0].company_id],
      );
      employeeCreated = employeeRows.length > 0;
    } else {
      const { rows: existingEmployeeRows } = await client.query(
        "select id from users where email = $1 and role = 'employee'",
        [employee.email],
      );
      employeeId = existingEmployeeRows[0]?.id;
    }

    if (!employeeId) {
      throw new Error(`Salarié introuvable pour l'adresse ${employee.email}`);
    }

    if (employee.firstTopUp > 0) {
      const { rows: existingTopUpRows } = await client.query(
        `select 1
         from audit_log
         where action = 'employee.credit'
           and target_id = $1
           and payload ->> 'reason' = 'seed-first-top-up'
         limit 1`,
        [employeeId],
      );

      if (existingTopUpRows.length === 0) {
        const { rows: transactionRows } = await client.query(
          `insert into transactions (employee_id, amount_cents, type, created_at)
           values ($1, $2, 'credit', $3)
           returning id`,
          [employeeId, employee.firstTopUp, SEED_CREATED_AT],
        );

        await recordAuditLog(client, {
          actorId: adminId,
          actorRole: "admin",
          action: "employee.credit",
          targetType: "employee",
          targetId: employeeId,
          payload: {
            amountCents: employee.firstTopUp,
            transactionId: transactionRows[0].id,
            reason: "seed-first-top-up",
          },
        });
      }
    }

    await client.query("commit");
    return employeeCreated;
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
}

async function seedPartner(client, partner, adminId, passwordHash) {
  await client.query("begin");
  try {
    const { rows: companyRows } = await client.query(
      `insert into companies (siren, company_name)
      values ($1, $2)
      on conflict (siren) do update
      set company_name = excluded.company_name,
          created_at = $3
       returning company_id`,
      [partner.siren, partner.companyName, SEED_CREATED_AT],
    );
    const companyId = companyRows[0].company_id;

    const { rows: userRows } = await client.query(
      `insert into users (email, password_hash, role, created_at)
       values ($1, $2, 'partner', $3)
       on conflict (email) do update
       set created_at = $3
       returning id`,
      [partner.email, passwordHash, SEED_CREATED_AT],
    );
    if (userRows.length === 0) {
      await client.query("commit");
      return false;
    }
    const userId = userRows[0].id;

    const { rows: existingPartnerRows } = await client.query(
      "select 1 from partners where user_id = $1",
      [userId],
    );

    await client.query(
      `insert into partners
         (user_id, company_id, company_name, company_description, location, siren,
          social_purpose, partners_status, category)
       values ($1, $2, $3, $4, $5, $6, $7, 'approved', $8)
       on conflict (user_id) do update set
         company_id = excluded.company_id,
         company_name = excluded.company_name,
         company_description = excluded.company_description,
         location = excluded.location,
         siren = excluded.siren,
         social_purpose = excluded.social_purpose,
         partners_status = excluded.partners_status,
         category = excluded.category`,
      [
        userId,
        companyId,
        partner.companyName,
        partner.companyDescription,
        partner.location,
        partner.siren,
        partner.socialPurpose,
        partner.category,
      ],
    );

    await client.query(
      `insert into partner_validations (partner_id, agent_id, decision, motif)
       select $1, $2, 'approved', $3
       where not exists (
         select 1
         from partner_validations
         where partner_id = $1
           and agent_id = $2
           and decision = 'approved'
       )`,
      [userId, adminId, "Partenaire de démonstration — décision initiale du seed déterministe (07/09)."],
    );

    await client.query("commit");
    return existingPartnerRows.length === 0;
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
}

async function seedPartners(client, adminId, passwordHash) {
  let created = 0;
  for (const partner of PARTNERS) {
    if (await seedPartner(client, partner, adminId, passwordHash)) created += 1;
  }
  return created;
}

async function seedEmployees(client, adminId, passwordHash) {
  let created = 0;
  for (const employee of EMPLOYEES) {
    if (await seedEmployee(client, employee, adminId, passwordHash)) created += 1;
  }
  return created;
}

async function seedTransactions(client) {
  let created = 0;

  for (const [index, transaction] of TRANSACTIONS.entries()) {
    await client.query("begin");
    try {
      const { rows: employeeRows } = await client.query(
        "select id from users where email = $1 and role = 'employee'",
        [transaction.employeeEmail],
      );
      const { rows: partnerRows } = await client.query(
        "select id from users where email = $1 and role = 'partner'",
        [transaction.partnerEmail],
      );

      if (employeeRows.length === 0 || partnerRows.length === 0) {
        throw new Error(
          `Utilisateur introuvable pour la transaction ${index + 1}: ` +
            `${transaction.employeeEmail} -> ${transaction.partnerEmail}`,
        );
      }

      const seedReason = `seed-transaction-${index + 1}`;
      const { rows: existingRows } = await client.query(
        `select 1
         from audit_log
         where payload ->> 'reason' = $1
         limit 1`,
        [seedReason],
      );

      if (existingRows.length === 0) {
        const employeeId = employeeRows[0].id;
        const partnerId = partnerRows[0].id;
        const amountCents = transaction.amount;

        if (transaction.status === "APPROVED") {
          const { rows: insertedRows } = await client.query(
            `insert into transactions
               (employee_id, partner_id, amount_cents, type, created_at)
             values ($1, $2, $3, 'debit', $4)
             returning id`,
            [employeeId, partnerId, amountCents, transaction.date],
          );

          await recordAuditLog(client, {
            actorId: partnerId,
            actorRole: "partner",
            action: "transaction.validated",
            targetType: "transaction",
            targetId: insertedRows[0].id,
            payload: {
              employeeId,
              partnerId,
              amountCents,
              reason: seedReason,
            },
          });
        } else if (transaction.status === "DECLINED_INSUFFICIENT_FUNDS") {
          await recordAuditLog(client, {
            actorId: partnerId,
            actorRole: "partner",
            action: "transaction.refused",
            targetType: "transaction",
            payload: {
              employeeId,
              partnerId,
              amountCents,
              reason: seedReason,
              refusalReason: "insufficient_balance",
            },
          });
        } else {
          throw new Error(`Statut de transaction inconnu: ${transaction.status}`);
        }

        created += 1;
      }

      await client.query("commit");
    } catch (err) {
      await client.query("rollback");
      throw err;
    }
  }

  return created;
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
    const adminId = await ensureSeedAdmin(client);
    const partnerPasswordHash = await argon2.hash(SEED_PARTNER_PASSWORD, { type: argon2.argon2id });
    const employeePasswordHash = await argon2.hash(SEED_EMPLOYEE_PASSWORD, { type: argon2.argon2id });

    const created = await seedPartners(client, adminId, partnerPasswordHash);
    const employeesCreated = await seedEmployees(client, adminId, employeePasswordHash);
    const transactionsCreated = await seedTransactions(client);

    console.log(
      `seed-partners: ${created} partner(s) created, ${PARTNERS.length - created} already present, ` +
        `${employeesCreated} employee(s) created, ${EMPLOYEES.length - employeesCreated} already present, ` +
        `${transactionsCreated} transaction(s) created, ${TRANSACTIONS.length - transactionsCreated} already present`,
    );
  } finally {
    await client.end();
  }
}

await main();
