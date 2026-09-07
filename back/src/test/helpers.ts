import { randomUUID } from "node:crypto";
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
    "categories",
    "audit_log",
    "admins",
    "ministers_pick",
    "transactions",
    "session",
];

export async function resetDb(): Promise<void> {
    await db.query(`truncate ${DATA_TABLES.join(", ")} restart identity cascade`);
}

export async function closeDb(): Promise<void> {
    await db.end();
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
}

/** companies n'a pas de compte associé (pas de login) — juste une fiche créée par un admin. */
export async function makeCompany(options: MakeCompanyOptions = {}): Promise<TestCompany> {
    const { rows } = await db.query(
        `insert into companies (siren, company_name)
         values ($1, $2)
         returning company_id as id, siren, company_name as "companyName"`,
        [options.siren ?? randomSiren(), options.companyName ?? "ACME Corp"],
    );
    return rows[0];
}

interface MakeEmployeeOptions extends MakeUserOptions {
    firstName?: string;
    lastName?: string;
    /** Entreprise à laquelle rattacher le salarié. Une entreprise est créée si omise. */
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
    companyDescription?: string;
    companyLocation?: string;
    siren?: string;
    socialPurpose?: string;
    partnerStatus?: "pending" | "approved" | "rejected";
    categoryId?: string;
    iban?: string;
    agreedAt?: string;
    renewalAt?: string;
    dossierRef?: string;
    region?: string;
}

export async function makePartner(options: MakePartnerOptions = {}): Promise<TestUser> {
    const user = await makeUser({ ...options, role: "partner" });
    const siren = options.siren ?? randomSiren();
    const companyName = options.companyName ?? "ACME Corp";
    // Un partner est toujours aussi un employeur — même règle qu'en prod (registerPartner).
    const { rows } = await db.query(
        `insert into companies (siren, company_name) values ($1, $2)
         on conflict (siren) do update set company_name = excluded.company_name
         returning company_id`,
        [siren, companyName],
    );
    const companyId = rows[0].company_id;

    await db.query(
        `insert into partners
           (user_id, company_id, company_name, company_description, company_location, siren, social_purpose,
            partners_status, category_id, iban, agreed_at, renewal_at, dossier_ref, region)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
            user.id,
            companyId,
            companyName,
            options.companyDescription ?? "Vente de biens et services.",
            options.companyLocation ?? "Lille",
            siren,
            options.socialPurpose ?? "Commerce de détail divers.",
            options.partnerStatus ?? "pending",
            options.categoryId ?? null,
            options.iban ?? null,
            options.agreedAt ?? null,
            options.renewalAt ?? null,
            options.dossierRef ?? null,
            options.region ?? null,
        ],
    );
    return user;
}

export async function makeCategory(name: string): Promise<{ id: string; name: string }> {
    const { rows } = await db.query(
        "insert into categories (name) values ($1) returning id, name",
        [name],
    );
    return rows[0];
}
