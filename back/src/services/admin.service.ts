// Deux domaines distincts dans ce fichier : le rattachement salarié↔entreprise
// (listEmployees/setEmployeeApproval) et la gestion des comptes utilisateurs
// (listUsers/setUserStatus). Les deux journalisent dans audit_log.

import { db } from "../config/database";
import type { ApprovalStatus } from "./auth.service";
import type { PageParams } from "../lib/pagination";
import { recordAuditLog } from "../lib/audit-log";

export interface EmployeeForReview {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: ApprovalStatus;
    companyId: string;
    companyName: string;
}

export interface ListEmployeesFilter {
    status?: ApprovalStatus;
    companyId?: string;
}

/** Une page = 10 salariés (fixe, pas configurable par l'appelant). */
export const EMPLOYEES_PAGE_SIZE = 10;

export async function listEmployees(
    filter: ListEmployeesFilter = {},
    page = 1,
): Promise<{ data: EmployeeForReview[]; total: number }> {
    const conditions: string[] = [];
    const params: string[] = [];
    if (filter.status) {
        params.push(filter.status);
        conditions.push(`e.employee_status = $${params.length}`);
    }
    if (filter.companyId) {
        params.push(filter.companyId);
        conditions.push(`e.employer_id = $${params.length}`);
    }
    const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";

    const { rows: countRows } = await db.query(
        `select count(*)::int as total
         from employees e
         join users u on u.id = e.user_id
         join companies c on c.company_id = e.employer_id
         ${where}`,
        params,
    );
    const total = countRows[0].total;

    const offset = (page - 1) * EMPLOYEES_PAGE_SIZE;
    const dataParams = [...params, EMPLOYEES_PAGE_SIZE, offset];
    const { rows } = await db.query(
        `select u.id, u.email, e.first_name, e.last_name, e.employee_status,
                c.company_id, c.company_name
         from employees e
         join users u on u.id = e.user_id
         join companies c on c.company_id = e.employer_id
         ${where}
         order by u.created_at
         limit $${dataParams.length - 1} offset $${dataParams.length}`,
        dataParams,
    );

    return {
        total,
        data: rows.map((r) => ({
            id: r.id,
            email: r.email,
            firstName: r.first_name,
            lastName: r.last_name,
            status: r.employee_status,
            companyId: r.company_id,
            companyName: r.company_name,
        })),
    };
}

export interface EmployeeDetail {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: ApprovalStatus;
    companyId: string;
    companyName: string;
    companySiren: string;
    createdAt: string;
}

/** Fiche complète d'un salarié (écran de détail admin) — listEmployees ne
 * renvoie que le nécessaire pour une ligne de tableau. */
export async function getEmployeeDetail(userId: string): Promise<EmployeeDetail> {
    const { rows } = await db.query(
        `select u.id, u.email, u.created_at, e.first_name, e.last_name, e.employee_status,
                c.company_id, c.company_name, c.siren as company_siren
         from employees e
         join users u on u.id = e.user_id
         join companies c on c.company_id = e.employer_id
         where e.user_id = $1`,
        [userId],
    );
    const row = rows[0];
    if (!row) {
        throw new EmployeeNotFoundError("Aucun salarié trouvé");
    }
    return {
        id: row.id,
        email: row.email,
        firstName: row.first_name,
        lastName: row.last_name,
        status: row.employee_status,
        companyId: row.company_id,
        companyName: row.company_name,
        companySiren: row.company_siren,
        createdAt: row.created_at,
    };
}

export interface UpdateEmployeeProfileInput {
    email?: string;
    firstName?: string;
    lastName?: string;
    employerId?: string;
}

const EMPLOYEE_COLUMN_BY_FIELD: Record<string, string> = {
    firstName: "first_name",
    lastName: "last_name",
    employerId: "employer_id",
};

export interface EmployeeProfileUpdateActor {
    actorId: string;
    actorRole: "employee" | "admin";
}

/**
 * Champs mutables d'une fiche salarié. Partagé entre PATCH /employees/me
 * (le salarié ne peut y passer que email, filtré au niveau du contrôleur) et
 * PATCH /admin/employees/:id (admin, tous les champs) — même principe que
 * updatePartnerProfile côté partenaire. employee_status n'est délibérément
 * pas ici — même raison que partners_status côté partenaire : c'est une
 * décision du circuit d'approbation (setEmployeeApproval), pas un champ de
 * fiche à modifier au fil de l'eau.
 */
export async function updateEmployeeProfile(
    userId: string,
    input: UpdateEmployeeProfileInput,
    actor: EmployeeProfileUpdateActor,
    ip?: string,
): Promise<EmployeeDetail> {
    const client = await db.connect();
    try {
        await client.query("begin");

        const { rowCount } = await client.query("select 1 from employees where user_id = $1 for update", [userId]);
        if (rowCount === 0) {
            throw new EmployeeNotFoundError("Aucun salarié trouvé");
        }

        if (input.email !== undefined) {
            await client.query("update users set email = $1 where id = $2", [input.email, userId]);
        }

        const sets: string[] = [];
        const params: unknown[] = [];
        for (const [field, column] of Object.entries(EMPLOYEE_COLUMN_BY_FIELD)) {
            const value = (input as Record<string, unknown>)[field];
            if (value !== undefined) {
                params.push(value);
                sets.push(`${column} = $${params.length}`);
            }
        }
        if (sets.length > 0) {
            params.push(userId);
            await client.query(`update employees set ${sets.join(", ")} where user_id = $${params.length}`, params);
        }

        await recordAuditLog(
            {
                actorId: actor.actorId,
                actorRole: actor.actorRole,
                action: "account.update",
                targetType: "user",
                targetId: userId,
                payload: { ...input },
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

    return getEmployeeDetail(userId);
}

export interface CompanyEmployee {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
}

/** Une page = 5 salariés (fixe, pas configurable par l'appelant) — écran
 * d'abondement, affichage à part de EMPLOYEES_PAGE_SIZE (10, l'écran de
 * revue des rattachements). */
export const COMPANY_EMPLOYEES_PAGE_SIZE = 5;

/** Pour l'écran d'abondement : une fois l'entreprise choisie (listCompanies),
 * tous ses salariés (tout statut confondu — pas seulement approved, l'admin
 * doit pouvoir voir qui n'est pas encore rattaché). */
export async function listCompanyEmployees(
    companyId: string,
    page = 1,
): Promise<{ data: CompanyEmployee[]; total: number }> {
    const { rows: countRows } = await db.query(
        "select count(*)::int as total from employees where employer_id = $1",
        [companyId],
    );
    const total = countRows[0].total;

    const offset = (page - 1) * COMPANY_EMPLOYEES_PAGE_SIZE;
    const { rows } = await db.query(
        `select u.id, e.first_name, e.last_name, u.email
         from employees e
         join users u on u.id = e.user_id
         where e.employer_id = $1
         order by e.last_name, e.first_name
         limit $2 offset $3`,
        [companyId, COMPANY_EMPLOYEES_PAGE_SIZE, offset],
    );
    return {
        total,
        data: rows.map((r) => ({
            id: r.id,
            firstName: r.first_name,
            lastName: r.last_name,
            email: r.email,
        })),
    };
}

export class EmployeeNotFoundError extends Error {}

export async function setEmployeeApproval(
    employeeUserId: string,
    decision: "approved" | "rejected",
    agentUserId: string,
    motif?: string,
    ip?: string,
): Promise<void> {
    const { rowCount } = await db.query(
        "update employees set employee_status = $1 where user_id = $2",
        [decision, employeeUserId],
    );
    if (rowCount === 0) {
        throw new EmployeeNotFoundError("Aucun salarié trouvé");
    }
    await recordAuditLog({
        actorId: agentUserId,
        actorRole: "admin",
        action: decision === "approved" ? "employee.approve" : "employee.reject",
        targetType: "employee",
        targetId: employeeUserId,
        payload: { ...(motif !== undefined ? { motif } : {}) },
        ...(ip !== undefined ? { ip } : {}),
    });
}

export interface PartnerForReview {
    id: string;
    email: string;
    companyName: string;
    siren: string;
    socialPurpose: string;
    category: string;
    createdAt: string;
    rejectionReason?: string;
    status: ApprovalStatus;
}

export interface ListPartnersFilter {
    status?: ApprovalStatus;
}

/** Pièces justificatives du dossier (SIREN, objet social) incluses — contrôle
 * par un agent, pas de validation en un clic. */
export async function listPartners(filter: ListPartnersFilter = {}): Promise<PartnerForReview[]> {
    const conditions: string[] = [];
    const params: string[] = [];
    if (filter.status) {
        params.push(filter.status);
        conditions.push(`p.partners_status = $${params.length}`);
    }
    const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";

    const { rows } = await db.query(
        `select u.id, u.email, u.created_at, p.company_name, p.siren, p.social_purpose, p.category, p.partners_status,
                (select pv.motif from partner_validations pv
                 where pv.partner_id = p.user_id
                 order by pv.decided_at desc limit 1) as motif
         from partners p
         join users u on u.id = p.user_id
         ${where}
         order by u.created_at`,
        params,
    );
    return rows.map((r) => ({
        id: r.id,
        email: r.email,
        companyName: r.company_name,
        siren: r.siren,
        category: r.category,
        createdAt: toIsoDate(r.created_at),
        ...(r.motif !== null ? { rejectionReason: r.motif } : {}),
        socialPurpose: r.social_purpose,
        status: r.partners_status,
    }));
}

export interface PartnerDetail {
    id: string;
    email: string;
    companyName: string;
    companyTag: string | null;
    companyDescription: string;
    location: string;
    siren: string;
    socialPurpose: string;
    category: string;
    status: ApprovalStatus;
    createdAt: string;
}

/** Fiche complète d'un partenaire (écran de détail admin) — listPartners ne
 * renvoie que le nécessaire pour une ligne de tableau. */
export async function getPartnerDetail(userId: string): Promise<PartnerDetail> {
    const { rows } = await db.query(
        `select u.id, u.email, u.created_at, p.company_name, p.company_tag, p.company_description,
                p.location, p.siren, p.social_purpose, p.category, p.partners_status
         from partners p
         join users u on u.id = p.user_id
         where p.user_id = $1`,
        [userId],
    );
    const row = rows[0];
    if (!row) {
        throw new PartnerNotFoundError("Aucun partenaire trouvé");
    }
    return {
        id: row.id,
        email: row.email,
        companyName: row.company_name,
        companyTag: row.company_tag,
        companyDescription: row.company_description,
        location: row.location,
        siren: row.siren,
        socialPurpose: row.social_purpose,
        category: row.category,
        status: row.partners_status,
        createdAt: row.created_at,
    };
}

export class PartnerNotFoundError extends Error {}

/** Décision motivée obligatoire, tracée dans partner_validations (pas de
 * validation en un clic — cf. retour V1.0, mail Thomas Vignal du 07/09). */
export async function setPartnerApproval(
    partnerUserId: string,
    decision: "approved" | "rejected",
    agentUserId: string,
    motif: string,
    ip?: string,
): Promise<void> {
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rowCount } = await client.query(
            "update partners set partners_status = $1 where user_id = $2",
            [decision, partnerUserId],
        );
        if (rowCount === 0) {
            throw new PartnerNotFoundError("Aucun partenaire trouvé");
        }
        await client.query(
            `insert into partner_validations (partner_id, agent_id, decision, motif)
             values ($1, $2, $3, $4)`,
            [partnerUserId, agentUserId, decision, motif],
        );
        await recordAuditLog(
            {
                actorId: agentUserId,
                actorRole: "admin",
                action: decision === "approved" ? "partner.approve" : "partner.reject",
                targetType: "partner",
                targetId: partnerUserId,
                payload: { motif },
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
}

export type AdminAccountType = "employee" | "partner" | "employer";
export type AdminAccountStatus = "active" | "suspended";

/** Identité affichée : nom/prénom/email pour un salarié, company_name/siren
 * pour un partenaire ou un employeur créé à la main — jamais les deux à la fois. */
export interface AdminUserDTO {
    id: string;
    type: AdminAccountType;
    cree: string;
    etat: AdminAccountStatus;
    firstName?: string;
    lastName?: string;
    email?: string;
    companyName?: string;
    siren?: string;
}

/** Une page = 10 comptes (fixe, pas configurable par l'appelant). */
export const USERS_PAGE_SIZE = 10;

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

/**
 * Comptes salariés/partenaires (table users) et employeurs créés à la main
 * par un admin (table companies, sans compte/login) : une entreprise créée
 * à l'inscription d'un partenaire a déjà son propre compte listé comme tel
 * ci-dessus, elle n'est donc pas reprise ici (not exists sur partners).
 */
const ACCOUNTS_CTE = `
    with accounts as (
        select u.id, u.role::text as role, u.user_status::text as status, u.created_at, u.email,
               p.company_name, p.siren, e.first_name, e.last_name
        from users u
        left join partners p on p.user_id = u.id
        left join employees e on e.user_id = u.id
        where u.role in ('employee', 'partner')
        union all
        select c.company_id as id, 'employer' as role, c.status::text as status, c.created_at,
               null as email, c.company_name, c.siren, null as first_name, null as last_name
        from companies c
        where not exists (select 1 from partners p where p.company_id = c.company_id)
    )
`;

function baseFilter(filters: Pick<AdminUserFilters, "q" | "role">, params: unknown[]): string {
    const conditions: string[] = [];
    if (filters.role) {
        params.push(filters.role);
        conditions.push(`role = $${params.length}`);
    }
    if (filters.q) {
        params.push(`%${filters.q}%`);
        conditions.push(
            `(email ilike $${params.length} or company_name ilike $${params.length} or siren ilike $${params.length})`,
        );
    }
    return conditions.length > 0 ? conditions.join(" and ") : "true";
}

export async function listUsers(
    filters: AdminUserFilters,
    { limit, offset }: PageParams,
): Promise<{ data: AdminUserDTO[]; total: number; counts: AdminUserCounts }> {
    const baseParams: unknown[] = [];
    const baseWhere = baseFilter(filters, baseParams);

    const { rows: countRows } = await db.query(
        `${ACCOUNTS_CTE}
         select
            count(*)::int as total,
            (count(*) filter (where status = 'active'))::int as active,
            (count(*) filter (where status = 'suspended'))::int as suspended
         from accounts
         where ${baseWhere}`,
        baseParams,
    );
    const counts: AdminUserCounts = countRows[0];
    const total = filters.status ? counts[filters.status] : counts.total;

    const dataParams = [...baseParams];
    let where = baseWhere;
    if (filters.status) {
        dataParams.push(filters.status);
        where += ` and status = $${dataParams.length}`;
    }
    dataParams.push(limit, offset);

    const { rows } = await db.query(
        `${ACCOUNTS_CTE}
         select id, role, status, created_at, email, company_name, siren, first_name, last_name
         from accounts
         where ${where}
         order by created_at desc
         limit $${dataParams.length - 1} offset $${dataParams.length}`,
        dataParams,
    );

    const data: AdminUserDTO[] = rows.map((r) => ({
        id: r.id,
        type: r.role,
        cree: toIsoDate(r.created_at),
        etat: r.status,
        ...(r.role === "partner" || r.role === "employer"
            ? { companyName: r.company_name, siren: r.siren }
            : { firstName: r.first_name, lastName: r.last_name, email: r.email }),
    }));

    return { data, total, counts };
}

export class UserNotFoundError extends Error {}
export class AlreadyInStatusError extends Error {}

export async function setUserStatus(
    targetId: string,
    status: AdminAccountStatus,
    agentUserId: string,
    motif?: string,
    ip?: string,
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
        actorId: agentUserId,
        actorRole: "admin",
        action: status === "suspended" ? "account.suspend" : "account.reactivate",
        targetType: "user",
        targetId,
        payload: { ...(motif !== undefined ? { motif } : {}) },
        ...(ip !== undefined ? { ip } : {}),
    });

    return { id: targetId, etat: status };
}

export class UserHasTransactionsError extends Error {}
export class CannotDeleteAdminError extends Error {}

/**
 * Suppression définitive (pas un statut de plus) : bloquée si le compte a un
 * historique de transactions — transactions.employee_id/partner_id n'a
 * volontairement pas de cascade (cf. init.sql), l'historique financier ne
 * doit pas pouvoir disparaître avec le compte. Bloque aussi un admin : hors
 * périmètre de cet écran, et de toute façon rattrapé par les FK de
 * partner_validations.agent_id / audit_log.actor_id dès qu'il a agi.
 */
export async function deleteUserAccount(
    targetId: string,
    agentUserId: string,
    actorRole: "admin" | "employee" | "partner",
    ip?: string,
): Promise<{ id: string }> {
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query("select role from users where id = $1 for update", [targetId]);
        if (!rows[0]) {
            throw new UserNotFoundError();
        }
        if (rows[0].role === "admin") {
            throw new CannotDeleteAdminError();
        }

        const { rows: txRows } = await client.query(
            "select 1 from transactions where employee_id = $1 or partner_id = $1 limit 1",
            [targetId],
        );
        if (txRows.length > 0) {
            throw new UserHasTransactionsError();
        }

        await client.query("delete from users where id = $1", [targetId]);
        await recordAuditLog(
            {
                // Auto-suppression (agentUserId === targetId) : actor_id référence
                // users(id), la ligne vient de disparaître, impossible de la
                // renseigner (avant ou après le delete, ça viole la FK dans les
                // deux sens). target_id + actor_role suffisent à tracer que le
                // compte s'est supprimé lui-même.
                ...(agentUserId === targetId ? {} : { actorId: agentUserId }),
                actorRole,
                action: "account.delete",
                targetType: "user",
                targetId,
                payload: { role: rows[0].role },
                ...(ip !== undefined ? { ip } : {}),
            },
            client,
        );
        await client.query("commit");
        return { id: targetId };
    } catch (err) {
        await client.query("rollback");
        throw err;
    } finally {
        client.release();
    }
}

export interface NetworkCounts {
    partnersTotal: number;
    employeesTotal: number;
}

/**
 * Effectifs du réseau pour le dashboard admin — jamais filtrés par période
 * (contrairement aux montants de transactions), c'est une taille de réseau
 * à un instant T, pas une activité sur une fenêtre de temps. partnersTotal
 * ne compte que les partenaires agréés (partners_status = 'approved') —
 * un dossier en attente ou refusé n'est pas encore "dans le réseau" ;
 * employeesTotal compte tous les salariés créés, quel que soit leur statut
 * de rattachement.
 */
export async function getNetworkCounts(): Promise<NetworkCounts> {
    const { rows } = await db.query(
        `select
            (select count(*)::int from partners where partners_status = 'approved') as partners_total,
            (select count(*)::int from employees) as employees_total`,
    );
    return {
        partnersTotal: rows[0].partners_total,
        employeesTotal: rows[0].employees_total,
    };
}
