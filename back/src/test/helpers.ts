// Fabriques de fixtures pour les tests d'intégration (insertion directe en
// base, sans passer par les routes HTTP). resetDb tronque toutes les tables
// de données entre chaque test.

import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import { db } from "../config/database";
import { hashPassword } from "../services/password";

if (process.env.NODE_ENV !== "test") {
    throw new Error("src/test/helpers.ts : à n'importer qu'avec NODE_ENV=test");
}

const DATA_TABLES = [
    "users",
    "employees",
    "partners",
    "partner_validations",
    "companies",
    "audit_log",
    "transactions",
    "qr_codes",
    "session",
];

// TRUNCATE (et DELETE sur audit_log) exige des droits que le rôle
// applicatif restreint (`db`, cartepro_app) n'a plus depuis la séparation
// des rôles — c'est justement le but du revoke sur audit_log. Le nettoyage
// entre tests reste un besoin du harnais de test, pas de l'app : il passe
// par le rôle superuser des migrations.
const adminDb = new Pool({ connectionString: process.env.MIGRATE_TEST_DATABASE_URL });

export async function resetDb(): Promise<void> {
    await adminDb.query(`truncate ${DATA_TABLES.join(", ")} restart identity cascade`);
}

export async function closeDb(): Promise<void> {
    await db.end();
    await adminDb.end();
}

export type UserRole = "employee" | "partner" | "admin";
export type UserStatus = "active" | "suspended";

export interface TestUser {
    id: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    password: string;
}

interface MakeUserOptions {
    email?: string;
    password?: string;
    role?: UserRole;
    status?: UserStatus;
}

export async function makeUser(options: MakeUserOptions = {}): Promise<TestUser> {
    const email = options.email ?? `user-${randomUUID()}@example.test`;
    const password = options.password ?? "correct horse battery staple";
    const role = options.role ?? "employee";
    const status = options.status ?? "active";
    const passwordHash = await hashPassword(password);

    const { rows } = await db.query(
        `insert into users (email, password_hash, role, user_status)
         values ($1, $2, $3, $4)
         returning id, email, role, user_status as status`,
        [email, passwordHash, role, status],
    );
    return { ...rows[0], password };
}

function randomSiren(): string {
    return String(100000000 + Math.floor(Math.random() * 899999999));
}

interface MakeAdminOptions extends MakeUserOptions {}

export async function makeAdmin(options: MakeAdminOptions = {}): Promise<TestUser> {
    return makeUser({ ...options, role: "admin" });
}

export interface TestCompany {
    id: string;
    siren: string;
    companyName: string;
}

interface MakeCompanyOptions {
    siren?: string;
    companyName?: string;
    status?: "active" | "suspended";
}

export async function makeCompany(options: MakeCompanyOptions = {}): Promise<TestCompany> {
    const { rows } = await db.query(
        `insert into companies (siren, company_name, status)
         values ($1, $2, $3)
         returning company_id as id, siren, company_name as "companyName"`,
        [options.siren ?? randomSiren(), options.companyName ?? "ACME Corp", options.status ?? "active"],
    );
    return rows[0];
}

interface MakeEmployeeOptions extends MakeUserOptions {
    firstName?: string;
    lastName?: string;
    employerId?: string;
    employeeStatus?: "pending" | "approved" | "rejected";
}

export async function makeEmployee(options: MakeEmployeeOptions = {}): Promise<TestUser> {
    const user = await makeUser({ ...options, role: "employee" });
    const employerId = options.employerId ?? (await makeCompany()).id;
    await db.query(
        "insert into employees (user_id, first_name, last_name, employer_id, employee_status) values ($1, $2, $3, $4, $5)",
        [
            user.id,
            options.firstName ?? "Jean",
            options.lastName ?? "Dupont",
            employerId,
            options.employeeStatus ?? "pending",
        ],
    );
    return user;
}

interface MakePartnerOptions extends MakeUserOptions {
    companyName?: string;
    companyTag?: string;
    companyDescription?: string;
    location?: string;
    siren?: string;
    socialPurpose?: string;
    partnerStatus?: "pending" | "approved" | "rejected";
    category?: string;
}

export async function makePartner(options: MakePartnerOptions = {}): Promise<TestUser> {
    const user = await makeUser({ ...options, role: "partner" });
    const siren = options.siren ?? randomSiren();
    const companyName = options.companyName ?? "ACME Corp";
    const { rows } = await db.query(
        `insert into companies (siren, company_name) values ($1, $2)
         on conflict (siren) do update set company_name = excluded.company_name
         returning company_id`,
        [siren, companyName],
    );
    const companyId = rows[0].company_id;

    await db.query(
        `insert into partners
           (user_id, company_id, company_name, company_tag, company_description, location, siren, social_purpose,
            partners_status, category)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
            user.id,
            companyId,
            companyName,
            options.companyTag ?? null,
            options.companyDescription ?? "Vente de biens et services.",
            options.location ?? "Hauts-de-France",
            siren,
            options.socialPurpose ?? "Commerce de détail divers.",
            options.partnerStatus ?? "pending",
            options.category ?? "Alimentation",
        ],
    );
    return user;
}
