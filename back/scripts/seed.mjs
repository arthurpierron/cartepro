import "dotenv/config";
import argon2 from "argon2";
import pg from "pg";

const SEED_ADMIN_EMAIL = "seed-admin@cartepro.local";
const SEED_ADMIN_PASSWORD = "seed-admin-password-1234";
const SEED_PARTNER_PASSWORD = "seed-partner-password-1234";
const SEED_EMPLOYEE_PASSWORD = "seed-employee-password-1234";

import seedData from "./seedData.js";

const { PARTNERS, EMPLOYEES } = seedData;

async function ensureSeedAdmin(client) {
  const passwordHash = await argon2.hash(SEED_ADMIN_PASSWORD, { type: argon2.argon2id });
  const { rows } = await client.query(
    `insert into users (email, password_hash, role)
     values ($1, $2, 'admin')
     on conflict (email) do update set email = excluded.email
     returning id`,
    [SEED_ADMIN_EMAIL, passwordHash],
  );
  return rows[0].id;
}

async function seedEmployee(client, employee, passwordHash) {
  const { rows: companyRows } = await client.query(
    "select company_id from companies where siren = $1",
    [employee.employerSiren],
  );
  if (companyRows.length === 0) {
    throw new Error(`Partenaire introuvable pour le SIREN ${employee.employerSiren}`);
  }

  const { rows: userRows } = await client.query(
    `insert into users (email, password_hash, role)
     values ($1, $2, 'employee')
     on conflict (email) do nothing
     returning id`,
    [employee.email, passwordHash],
  );
  if (userRows.length === 0) return false;

  await client.query(
    `insert into employees (user_id, first_name, last_name, employer_id, employee_status)
     values ($1, $2, $3, $4, 'approved')`,
    [userRows[0].id, employee.firstName, employee.lastName, companyRows[0].company_id],
  );
  return true;
}

async function seedPartner(client, partner, adminId, passwordHash) {
  await client.query("begin");
  try {
    const { rows: companyRows } = await client.query(
      `insert into companies (siren, company_name)
       values ($1, $2)
       on conflict (siren) do update set company_name = excluded.company_name
       returning company_id`,
      [partner.siren, partner.companyName],
    );
    const companyId = companyRows[0].company_id;

    const { rows: userRows } = await client.query(
      `insert into users (email, password_hash, role)
       values ($1, $2, 'partner')
       on conflict (email) do nothing
       returning id`,
      [partner.email, passwordHash],
    );
    if (userRows.length === 0) {
      await client.query("commit");
      return false;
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
       values ($1, $2, 'approved', $3)`,
      [userId, adminId, "Partenaire de démonstration — décision initiale du seed déterministe (07/09)."],
    );

    await client.query("commit");
    return true;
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

async function seedEmployees(client, passwordHash) {
  let created = 0;
  for (const employee of EMPLOYEES) {
    if (await seedEmployee(client, employee, passwordHash)) created += 1;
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
    const employeesCreated = await seedEmployees(client, employeePasswordHash);

    console.log(
      `seed-partners: ${created} partner(s) created, ${PARTNERS.length - created} already present, ` +
        `${employeesCreated} employee(s) created, ${EMPLOYEES.length - employeesCreated} already present`,
    );
  } finally {
    await client.end();
  }
}

await main();
