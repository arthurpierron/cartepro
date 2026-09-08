// Solde = somme des crédits moins débits (pas de colonne cache, calculé à
// la volée). Le solde ne peut jamais passer sous 0 : chargeEmployeeByQr
// vérifie le solde avant d'insérer le débit, sous verrou de ligne pour
// éviter qu'un même salarié dépense deux fois en concurrence.

import { db } from "../config/database";
import type { PageParams } from "../lib/pagination";
import { recordAuditLog } from "../lib/audit-log";
import { verifyEmployeeCode, verifyEmployeeQr, InvalidQrError } from "./qr.service";

const BALANCE_QUERY = `
    select coalesce(sum(case when type = 'credit' then amount_cents else -amount_cents end), 0)::bigint as balance
    from transactions
    where employee_id = $1
`;

export async function getEmployeeBalance(employeeId: string): Promise<number> {
    const { rows } = await db.query(BALANCE_QUERY, [employeeId]);
    return Number(rows[0].balance);
}

export async function getEmployeeBalanceById(employeeId: string): Promise<number> {
    const { rows } = await db.query("select 1 from employees where user_id = $1", [employeeId]);
    if (!rows[0]) {
        throw new EmployeeNotFoundError();
    }
    return getEmployeeBalance(employeeId);
}

export interface EmployeeTransaction {
    id: string;
    type: "credit" | "debit";
    amountCents: number;
    partnerName: string | null;
    createdAt: string;
}

export async function listEmployeeTransactions(
    employeeId: string,
    { limit, offset }: PageParams,
): Promise<{ data: EmployeeTransaction[]; total: number }> {
    const { rows: countRows } = await db.query(
        "select count(*)::int as total from transactions where employee_id = $1",
        [employeeId],
    );

    const { rows } = await db.query(
        `select t.id, t.type, t.amount_cents, t.created_at, p.company_name as partner_name
         from transactions t
         left join partners p on p.user_id = t.partner_id
         where t.employee_id = $1
         order by t.created_at desc
         limit $2 offset $3`,
        [employeeId, limit, offset],
    );

    return {
        total: countRows[0].total,
        data: rows.map((r) => ({
            id: r.id,
            type: r.type,
            amountCents: Number(r.amount_cents),
            partnerName: r.partner_name,
            createdAt: r.created_at,
        })),
    };
}

export interface PartnerTransaction {
    id: string;
    createdAt: string;
    employeeName: string;
    amountCents: number;
}

/**
 * Encaissements reçus par ce partenaire, triés par date puis id — ordre
 * stable et déterministe (même jeu de données → même export CSV, toujours).
 * Uniquement des débits : c'est le seul type de transaction qui porte un
 * partner_id (cf. chargeEmployeeByQr).
 */
export async function listPartnerTransactions(partnerId: string): Promise<PartnerTransaction[]> {
    const { rows } = await db.query(
        `select t.id, t.created_at, t.amount_cents,
                e.first_name || ' ' || e.last_name as employee_name
         from transactions t
         join employees e on e.user_id = t.employee_id
         where t.partner_id = $1
         order by t.created_at asc, t.id asc`,
        [partnerId],
    );
    return rows.map((r) => ({
        id: r.id,
        createdAt: r.created_at,
        employeeName: r.employee_name,
        amountCents: Number(r.amount_cents),
    }));
}

export class EmployeeNotFoundError extends Error {}
export class EmployeeNotApprovedError extends Error {}
export class PartnerNotApprovedError extends Error {}
export class InsufficientBalanceError extends Error {}
export class QrAlreadyUsedError extends Error {}

export async function creditEmployee(
    employeeId: string,
    amountCents: number,
    agentUserId: string,
    motif?: string,
): Promise<{ id: string; balanceCents: number }> {
    const { rows } = await db.query("select employee_status from employees where user_id = $1", [
        employeeId,
    ]);
    if (!rows[0]) {
        throw new EmployeeNotFoundError();
    }
    if (rows[0].employee_status !== "approved") {
        throw new EmployeeNotApprovedError();
    }

    const { rows: inserted } = await db.query(
        `insert into transactions (employee_id, amount_cents, type)
         values ($1, $2, 'credit')
         returning id`,
        [employeeId, amountCents],
    );

    await recordAuditLog({
        agentUserId,
        action: "employee.credit",
        targetType: "employee",
        targetId: employeeId,
        metadata: { amountCents },
        ...(motif !== undefined ? { motif } : {}),
    });

    return { id: inserted[0].id, balanceCents: await getEmployeeBalance(employeeId) };
}

export async function chargeEmployeeByQr(
    partnerId: string,
    qrToken: string,
    amountCents: number,
): Promise<{ id: string; employeeId: string; balanceCents: number }> {
    let employeeId: string;
    let jti: string;
    try {
        ({ employeeId, jti } = verifyEmployeeQr(qrToken));
    } catch (err) {
        if (err instanceof InvalidQrError) throw err;
        throw new InvalidQrError("QR invalide ou expiré");
    }
    return chargeEmployeeByJti(partnerId, employeeId, jti, amountCents);
}

/** Mode dégradé : identique à chargeEmployeeByQr, mais identifié par le code
 * à 8 chiffres saisi à la main plutôt que par le token du QR scanné. Même
 * jti au final, donc même garantie d'usage unique (qr_jti unique). */
export async function chargeEmployeeByCode(
    partnerId: string,
    code: string,
    amountCents: number,
): Promise<{ id: string; employeeId: string; balanceCents: number }> {
    const { employeeId, jti } = await verifyEmployeeCode(code);
    return chargeEmployeeByJti(partnerId, employeeId, jti, amountCents);
}

async function chargeEmployeeByJti(
    partnerId: string,
    employeeId: string,
    jti: string,
    amountCents: number,
): Promise<{ id: string; employeeId: string; balanceCents: number }> {
    const client = await db.connect();
    try {
        await client.query("begin");

        const { rows: empRows } = await client.query(
            "select employee_status from employees where user_id = $1 for update",
            [employeeId],
        );
        if (!empRows[0]) {
            throw new EmployeeNotFoundError();
        }
        if (empRows[0].employee_status !== "approved") {
            throw new EmployeeNotApprovedError();
        }

        const { rows: partnerRows } = await client.query(
            "select partners_status from partners where user_id = $1",
            [partnerId],
        );
        if (!partnerRows[0] || partnerRows[0].partners_status !== "approved") {
            throw new PartnerNotApprovedError();
        }

        const { rows: balanceRows } = await client.query(BALANCE_QUERY, [employeeId]);
        if (Number(balanceRows[0].balance) < amountCents) {
            throw new InsufficientBalanceError();
        }

        const { rows: inserted } = await client.query(
            `insert into transactions (employee_id, partner_id, amount_cents, type, qr_jti)
             values ($1, $2, $3, 'debit', $4)
             returning id`,
            [employeeId, partnerId, amountCents, jti],
        );

        await client.query("commit");
        return { id: inserted[0].id, employeeId, balanceCents: await getEmployeeBalance(employeeId) };
    } catch (err) {
        await client.query("rollback");
        if (typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "23505") {
            throw new QrAlreadyUsedError();
        }
        throw err;
    } finally {
        client.release();
    }
}
