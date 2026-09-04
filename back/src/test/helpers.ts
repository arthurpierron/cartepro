import { randomUUID } from "node:crypto";
import { db } from "../config/database";
import { hashPassword } from "../services/password";

// Garde-fou : ce module tape TEST_DATABASE_URL et fait des TRUNCATE. Interdit
// hors NODE_ENV=test pour ne jamais toucher la base de dev.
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
    "session",
];

/** Vide les tables de données entre deux tests (garde `schema_migrations`). */
export async function resetDb(): Promise<void> {
    await db.query(`truncate ${DATA_TABLES.join(", ")} restart identity cascade`);
}

/** Ferme le pool — à appeler dans un `after()` de fichier de test. */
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
    /** Mot de passe en clair, pour se connecter dans le test. */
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
        `insert into users (email, password_hash, role, status)
         values ($1, $2, $3, $4)
         returning id, email, role, status`,
        [email, passwordHash, role, status],
    );
    return { ...rows[0], password };
}

interface MakeEmployeeOptions extends MakeUserOptions {
    employerName?: string;
}

export async function makeEmployee(options: MakeEmployeeOptions = {}): Promise<TestUser> {
    const user = await makeUser({ ...options, role: "employee" });
    await db.query("insert into employees (user_id, employer_name) values ($1, $2)", [
        user.id,
        options.employerName ?? "ACME Corp",
    ]);
    return user;
}

interface MakePartnerOptions extends MakeUserOptions {
    companyName?: string;
    companyDescription?: string;
    companyLocation?: string;
    siren?: string;
    objetSocial?: string;
    partnerStatus?: "pending" | "approved" | "rejected";
}

export async function makePartner(options: MakePartnerOptions = {}): Promise<TestUser> {
    const user = await makeUser({ ...options, role: "partner" });
    await db.query(
        `insert into partners
           (user_id, company_name, company_description, company_location, siren, objet_social, status)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [
            user.id,
            options.companyName ?? "ACME Corp",
            options.companyDescription ?? "Vente de biens et services.",
            options.companyLocation ?? "Lille",
            options.siren ?? "123456789",
            options.objetSocial ?? "Commerce de détail divers.",
            options.partnerStatus ?? "pending",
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
