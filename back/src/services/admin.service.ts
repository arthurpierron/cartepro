import { db } from "../config/database";
import type { PageParams } from "../lib/pagination";
import { recordAuditLog } from "../lib/audit-log";

export type AdminAccountType = "employee" | "partner";
export type AdminAccountStatus = "active" | "suspended";

export interface AdminUserDTO {
    id: string;
    nom: string;
    identifiant: string;
    type: AdminAccountType;
    cree: string;
    etat: AdminAccountStatus;
}

export interface AdminUserFilters {
    q?: string;
    role?: AdminAccountType;
    status?: AdminAccountStatus;
}

export interface AdminUserCounts {
    total: number;
    active: number;
    suspended: number;
}

function toIsoDate(value: unknown): string {
    const date = value instanceof Date ? value : new Date(value as string);
    return date.toISOString().slice(0, 10);
}

/** `/admin/users` = salariés + partenaires uniquement (décision c) — pas d'employeur. */
function baseFilter(filters: Pick<AdminUserFilters, "q" | "role">, params: unknown[]): string {
    const conditions = ["u.role in ('employee', 'partner')"];
    if (filters.role) {
        params.push(filters.role);
        conditions.push(`u.role = $${params.length}`);
    }
    if (filters.q) {
        params.push(`%${filters.q}%`);
        conditions.push(
            `(u.email ilike $${params.length} or p.company_name ilike $${params.length} or p.siren ilike $${params.length})`,
        );
    }
    return conditions.join(" and ");
}

export async function listUsers(
    filters: AdminUserFilters,
    { limit, offset }: PageParams,
): Promise<{ data: AdminUserDTO[]; total: number; counts: AdminUserCounts }> {
    const baseParams: unknown[] = [];
    const baseWhere = baseFilter(filters, baseParams);

    const { rows: countRows } = await db.query(
        `select
            count(*)::int as total,
            (count(*) filter (where u.user_status = 'active'))::int as active,
            (count(*) filter (where u.user_status = 'suspended'))::int as suspended
         from users u
         left join partners p on p.user_id = u.id
         where ${baseWhere}`,
        baseParams,
    );
    const counts: AdminUserCounts = countRows[0];
    const total = filters.status ? counts[filters.status] : counts.total;

    const dataParams = [...baseParams];
    let where = baseWhere;
    if (filters.status) {
        dataParams.push(filters.status);
        where += ` and u.user_status = $${dataParams.length}`;
    }
    dataParams.push(limit, offset);

    const { rows } = await db.query(
        `select u.id, u.role, u.user_status as status, u.created_at, u.email, p.company_name, p.siren
         from users u
         left join partners p on p.user_id = u.id
         where ${where}
         order by u.created_at desc
         limit $${dataParams.length - 1} offset $${dataParams.length}`,
        dataParams,
    );

    const data: AdminUserDTO[] = rows.map((r) => ({
        id: r.id,
        nom: r.role === "partner" ? r.company_name : r.email,
        identifiant: r.role === "partner" ? r.siren : r.email,
        type: r.role,
        cree: toIsoDate(r.created_at),
        etat: r.status,
    }));

    return { data, total, counts };
}

export class UserNotFoundError extends Error {}
export class AlreadyInStatusError extends Error {}

/** Bascule `users.user_status` + trace `audit_log` (décisions 3/4 de la spec). */
export async function setUserStatus(
    targetId: string,
    status: AdminAccountStatus,
    agentUserId: string,
    motif?: string,
): Promise<{ id: string; etat: AdminAccountStatus }> {
    const { rows } = await db.query("select user_status from users where id = $1", [targetId]);
    if (!rows[0]) {
        throw new UserNotFoundError();
    }
    if (rows[0].user_status === status) {
        throw new AlreadyInStatusError();
    }

    await db.query("update users set user_status = $1 where id = $2", [status, targetId]);
    await recordAuditLog({
        agentUserId,
        action: status === "suspended" ? "account.suspend" : "account.reactivate",
        targetType: "user",
        targetId,
        motif,
    });

    return { id: targetId, etat: status };
}
