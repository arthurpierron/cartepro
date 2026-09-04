import { db } from "../config/database";
import { hashPassword } from "./password";

export type UserRole = "employee" | "partner" | "admin";
export type UserStatus = "active" | "suspended";
export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface PublicUser {
    id: string;
    email: string;
    role: UserRole;
    status: UserStatus;
}

export interface EmployeeProfile {
    firstName: string;
    lastName: string;
    status: ApprovalStatus;
    partner: { id: string; companyName: string };
}

export interface PartnerProfile {
    status: ApprovalStatus;
    companyName: string;
    siren: string;
}

export interface PublicUserWithProfile extends PublicUser {
    employee?: EmployeeProfile;
    partner?: PartnerProfile;
}

export interface RegisterEmployeeInput {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    partnerSiren: string;
}

export class PartnerNotFoundError extends Error {}

export async function findPartnerBySiren(
    siren: string,
): Promise<{ id: string; companyName: string } | null> {
    const { rows } = await db.query("select user_id, company_name from partners where siren = $1", [
        siren,
    ]);
    return rows[0] ? { id: rows[0].user_id, companyName: rows[0].company_name } : null;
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
        "select id, email, role, user_status as status, password_hash from users where email = $1",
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

export async function findUserById(id: string): Promise<PublicUserWithProfile | null> {
    const { rows } = await db.query(
        `select u.id, u.email, u.role, u.user_status as status,
                e.first_name, e.last_name, e.employee_status,
                e.partner_id as employee_partner_id, ep.company_name as employee_partner_name,
                p.company_name, p.siren, p.partners_status as partner_status
         from users u
         left join employees e on e.user_id = u.id
         left join partners ep on ep.user_id = e.partner_id
         left join partners p on p.user_id = u.id
         where u.id = $1`,
        [id],
    );
    const row = rows[0];
    if (!row) return null;

    const user: PublicUserWithProfile = {
        id: row.id,
        email: row.email,
        role: row.role,
        status: row.status,
    };
    if (row.role === "employee" && row.first_name) {
        user.employee = {
            firstName: row.first_name,
            lastName: row.last_name,
            status: row.employee_status,
            partner: { id: row.employee_partner_id, companyName: row.employee_partner_name },
        };
    }
    if (row.role === "partner" && row.company_name) {
        user.partner = {
            status: row.partner_status,
            companyName: row.company_name,
            siren: row.siren,
        };
    }
    return user;
}

export async function registerEmployee(input: RegisterEmployeeInput): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    const client = await db.connect();
    try {
        await client.query("begin");

        const partnerLookup = await client.query(
            "select user_id from partners where siren = $1",
            [input.partnerSiren],
        );
        if (partnerLookup.rows.length === 0) {
            throw new PartnerNotFoundError(`Aucun partenaire trouvé pour le SIREN ${input.partnerSiren}`);
        }
        const partnerId = partnerLookup.rows[0].user_id;

        const { rows } = await client.query(
            "insert into users (email, password_hash, role) values ($1, $2, 'employee') returning id, email, role, user_status as status",
            [input.email, passwordHash],
        );
        const user = rows[0];
        await client.query(
            "insert into employees (user_id, first_name, last_name, partner_id) values ($1, $2, $3, $4)",
            [user.id, input.firstName, input.lastName, partnerId],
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

export async function registerPartner(input: RegisterPartnerInput): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query(
            "insert into users (email, password_hash, role) values ($1, $2, 'partner') returning id, email, role, user_status as status",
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
