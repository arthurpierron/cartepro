import { db } from "../config/database";
import { hashPassword } from "./password";

export type UserRole = "employee" | "partner" | "admin";
export type UserStatus = "active" | "suspended";

export interface PublicUser {
    id: string;
    email: string;
    role: UserRole;
    status: UserStatus;
}

export interface RegisterEmployeeInput {
    email: string;
    password: string;
    employerName: string;
}

export interface RegisterPartnerInput {
    email: string;
    password: string;
    companyName: string;
    companyTag?: string;
    companyDescription: string;
    companyLocation: string;
    siren: string;
    objetSocial: string;
}

export async function findUserByEmail(
    email: string,
): Promise<(PublicUser & { passwordHash: string }) | null> {
    const { rows } = await db.query(
        "select id, email, role, status, password_hash from users where email = $1",
        [email],
    );
    return rows[0]
        ? {
              id: rows[0].id,
              email: rows[0].email,
              role: rows[0].role,
              status: rows[0].status,
              passwordHash: rows[0].password_hash,
          }
        : null;
}

export async function findUserById(id: string): Promise<PublicUser | null> {
    const { rows } = await db.query(
        "select id, email, role, status from users where id = $1",
        [id],
    );
    return rows[0] ?? null;
}

export async function registerEmployee(input: RegisterEmployeeInput): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query(
            "insert into users (email, password_hash, role) values ($1, $2, 'employee') returning id, email, role, status",
            [input.email, passwordHash],
        );
        const user = rows[0];
        await client.query("insert into employees (user_id, employer_name) values ($1, $2)", [
            user.id,
            input.employerName,
        ]);
        await client.query("commit");
        return user;
    } catch (err) {
        await client.query("rollback");
        throw err;
    } finally {
        client.release();
    }
}

export async function registerPartner(input: RegisterPartnerInput): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query(
            "insert into users (email, password_hash, role) values ($1, $2, 'partner') returning id, email, role, status",
            [input.email, passwordHash],
        );
        const user = rows[0];
        await client.query(
            `insert into partners (user_id, company_name, company_tag, company_description, company_location, siren, objet_social)
             values ($1, $2, $3, $4, $5, $6, $7)`,
            [
                user.id,
                input.companyName,
                input.companyTag ?? null,
                input.companyDescription,
                input.companyLocation,
                input.siren,
                input.objetSocial,
            ],
        );
        await client.query("commit");
        return user;
    } catch (err) {
        await client.query("rollback");
        throw err;
    } finally {
        client.release();
    }
}
