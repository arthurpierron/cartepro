// Comptes et profils (employee/partner). registerPartner crée/réutilise
// toujours sa propre fiche companies : un partner est aussi un employeur
// potentiel, pour que ses salariés puissent s'y rattacher par SIREN.

import { db } from "../config/database";
import { hashPassword } from "./password";
import { recordAuditLog } from "../lib/audit-log";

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
    company: { id: string; companyName: string };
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
    companySiren: string;
}

export class CompanyNotFoundError extends Error {}
export class CompanySuspendedError extends Error {}

export interface RegisterPartnerInput {
    email: string;
    password: string;
    companyName: string;
    companyTag?: string;
    companyDescription: string;
    location: string;
    siren: string;
    socialPurpose: string;
    category: string;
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
                e.employer_id as employee_employer_id, c.company_name as employee_employer_name,
                p.company_name, p.siren, p.partners_status as partner_status
         from users u
         left join employees e on e.user_id = u.id
         left join companies c on c.company_id = e.employer_id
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
            company: { id: row.employee_employer_id, companyName: row.employee_employer_name },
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

export async function registerEmployee(input: RegisterEmployeeInput, ip?: string): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    const client = await db.connect();
    try {
        await client.query("begin");

        const companyLookup = await client.query(
            "select company_id, status from companies where siren = $1",
            [input.companySiren],
        );
        if (companyLookup.rows.length === 0) {
            throw new CompanyNotFoundError(`Aucune entreprise trouvée pour le SIREN ${input.companySiren}`);
        }
        if (companyLookup.rows[0].status === "suspended") {
            throw new CompanySuspendedError("Cet employeur est temporairement suspendu");
        }
        const employerId = companyLookup.rows[0].company_id;

        const { rows } = await client.query(
            "insert into users (email, password_hash, role) values ($1, $2, 'employee') returning id, email, role, user_status as status",
            [input.email, passwordHash],
        );
        const user = rows[0];
        await client.query(
            "insert into employees (user_id, first_name, last_name, employer_id) values ($1, $2, $3, $4)",
            [user.id, input.firstName, input.lastName, employerId],
        );
        await recordAuditLog(
            {
                actorId: user.id,
                actorRole: "employee",
                action: "account.create",
                targetType: "user",
                targetId: user.id,
                payload: { email: input.email, role: "employee" },
                ...(ip !== undefined ? { ip } : {}),
            },
            client,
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

export async function registerPartner(input: RegisterPartnerInput, ip?: string): Promise<PublicUser> {
    const passwordHash = await hashPassword(input.password);
    const client = await db.connect();
    try {
        await client.query("begin");

        const companyUpsert = await client.query(
            `insert into companies (siren, company_name)
             values ($1, $2)
             on conflict (siren) do update set company_name = excluded.company_name
             returning company_id`,
            [input.siren, input.companyName],
        );
        const companyId = companyUpsert.rows[0].company_id;

        const { rows } = await client.query(
            "insert into users (email, password_hash, role) values ($1, $2, 'partner') returning id, email, role, user_status as status",
            [input.email, passwordHash],
        );
        const user = rows[0];
        await client.query(
            `insert into partners (user_id, company_id, company_name, company_tag, company_description, location, siren, social_purpose, category)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [
                user.id,
                companyId,
                input.companyName,
                input.companyTag ?? null,
                input.companyDescription,
                input.location,
                input.siren,
                input.socialPurpose,
                input.category,
            ],
        );
        await recordAuditLog(
            {
                actorId: user.id,
                actorRole: "partner",
                action: "account.create",
                targetType: "user",
                targetId: user.id,
                payload: { email: input.email, role: "partner" },
                ...(ip !== undefined ? { ip } : {}),
            },
            client,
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

/** Le salarié ne peut modifier que son email — pas son nom/prénom (fixés à
 * l'inscription, changement de nom d'état civil rare et à traiter par
 * l'admin, cf. PATCH /admin/employees/:id) ni son rattachement entreprise. */
export async function updateEmployeeEmail(userId: string, email: string, ip?: string): Promise<PublicUserWithProfile> {
    const client = await db.connect();
    try {
        await client.query("begin");
        await client.query("update users set email = $1 where id = $2", [email, userId]);
        await recordAuditLog(
            {
                actorId: userId,
                actorRole: "employee",
                action: "account.update",
                targetType: "user",
                targetId: userId,
                payload: { email },
                ...(ip !== undefined ? { ip } : {}),
            },
            client,
        );
        await client.query("commit");
    } catch (err) {
        await client.query("rollback");
        throw err;
    } finally {
        client.release();
    }

    return (await findUserById(userId))!;
}
