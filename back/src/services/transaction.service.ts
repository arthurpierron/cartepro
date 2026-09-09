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

export type EmployeeTransactionEtat = "validated" | "refused";

export interface EmployeeTransaction {
    id: string;
    type: "credit" | "debit";
    amountCents: number;
    partnerName: string | null;
    createdAt: string;
    etat: EmployeeTransactionEtat;
}

/**
 * Historique complet vu par le salarié : mouvements réussis (table
 * transactions, credit ET debit) + tentatives d'encaissement refusées
 * (audit_log — même raison que côté partenaire, cf.
 * listPartnerTransactionHistory : un refus ne crée jamais de ligne dans
 * transactions). Un refus est toujours de type debit — un abondement
 * (credit) ne peut pas être "refusé" côté salarié, c'est une action admin
 * directe, jamais initiée par le salarié.
 */
export async function listEmployeeTransactions(
    employeeId: string,
    { limit, offset }: PageParams,
): Promise<{ data: EmployeeTransaction[]; total: number }> {
    const unionQuery = `
        select t.id, t.type, t.amount_cents, t.created_at, p.company_name as partner_name, 'validated' as etat
        from transactions t
        left join partners p on p.user_id = t.partner_id
        where t.employee_id = $1
        union all
        select a.id, 'debit' as type, (a.payload ->> 'amountCents')::bigint as amount_cents,
               a.occurred_at as created_at, p.company_name as partner_name, 'refused' as etat
        from audit_log a
        left join partners p on p.user_id = (a.payload ->> 'partnerId')::uuid
        where a.action = 'transaction.refused' and (a.payload ->> 'employeeId')::uuid = $1
    `;

    const { rows: countRows } = await db.query(
        `select count(*)::int as total from (${unionQuery}) combined`,
        [employeeId],
    );

    const { rows } = await db.query(
        `select * from (${unionQuery}) combined
         order by created_at desc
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
            etat: r.etat,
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

/** Une page = 10 lignes (fixe, pas configurable par l'appelant) — même
 * convention que EMPLOYEES_PAGE_SIZE / CATALOG_PAGE_SIZE. */
export const PARTNER_TRANSACTIONS_PAGE_SIZE = 10;

export type PartnerTransactionEtat = "validated" | "refused";

export interface PartnerTransactionHistoryItem {
    id: string;
    createdAt: string;
    employeeName: string | null;
    amountCents: number;
    etat: PartnerTransactionEtat;
}

/**
 * Historique complet vu par le partenaire : encaissements réussis (table
 * transactions) + tentatives refusées (audit_log — aucune ligne n'est créée
 * dans transactions pour un refus, cf. chargeEmployeeByJti). employeeName
 * peut être null pour un refus "salarié introuvable" (EmployeeNotFoundError) :
 * aucun salarié à joindre.
 */
export async function listPartnerTransactionHistory(
    partnerId: string,
    { limit, offset }: PageParams,
): Promise<{ data: PartnerTransactionHistoryItem[]; total: number }> {
    const unionQuery = `
        select t.id, t.created_at, e.first_name || ' ' || e.last_name as employee_name,
               t.amount_cents, 'validated' as etat
        from transactions t
        join employees e on e.user_id = t.employee_id
        where t.partner_id = $1
        union all
        select a.id, a.occurred_at as created_at,
               e.first_name || ' ' || e.last_name as employee_name,
               (a.payload ->> 'amountCents')::bigint as amount_cents, 'refused' as etat
        from audit_log a
        left join employees e on e.user_id = (a.payload ->> 'employeeId')::uuid
        where a.actor_id = $1 and a.action = 'transaction.refused'
    `;

    const { rows: countRows } = await db.query(
        `select count(*)::int as total from (${unionQuery}) combined`,
        [partnerId],
    );

    const { rows } = await db.query(
        `select * from (${unionQuery}) combined
         order by created_at desc
         limit $2 offset $3`,
        [partnerId, limit, offset],
    );

    return {
        total: countRows[0].total,
        data: rows.map((r) => ({
            id: r.id,
            createdAt: r.created_at,
            employeeName: r.employee_name,
            amountCents: Number(r.amount_cents),
            etat: r.etat,
        })),
    };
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
    ip?: string,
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
        actorId: agentUserId,
        actorRole: "admin",
        action: "employee.credit",
        targetType: "employee",
        targetId: employeeId,
        payload: { amountCents, ...(motif !== undefined ? { motif } : {}) },
        ...(ip !== undefined ? { ip } : {}),
    });

    return { id: inserted[0].id, balanceCents: await getEmployeeBalance(employeeId) };
}

export async function chargeEmployeeByQr(
    partnerId: string,
    qrToken: string,
    amountCents: number,
    ip?: string,
): Promise<{ id: string; employeeId: string; balanceCents: number }> {
    let employeeId: string;
    let jti: string;
    try {
        ({ employeeId, jti } = verifyEmployeeQr(qrToken));
    } catch (err) {
        if (err instanceof InvalidQrError) throw err;
        throw new InvalidQrError("QR invalide ou expiré");
    }
    return chargeEmployeeByJti(partnerId, employeeId, jti, amountCents, ip);
}

/** Mode dégradé : identique à chargeEmployeeByQr, mais identifié par le code
 * à 8 chiffres saisi à la main plutôt que par le token du QR scanné. Même
 * jti au final, donc même garantie d'usage unique (qr_jti unique). */
export async function chargeEmployeeByCode(
    partnerId: string,
    code: string,
    amountCents: number,
    ip?: string,
): Promise<{ id: string; employeeId: string; balanceCents: number }> {
    const { employeeId, jti } = await verifyEmployeeCode(code);
    return chargeEmployeeByJti(partnerId, employeeId, jti, amountCents, ip);
}

/** Journalise un encaissement refusé — hors transaction (celle-ci vient
 * d'être annulée) donc via une connexion à part, jamais avec `client`. */
async function recordChargeRefused(
    partnerId: string,
    employeeId: string,
    amountCents: number,
    reason: string,
    ip?: string,
): Promise<void> {
    await recordAuditLog({
        actorId: partnerId,
        actorRole: "partner",
        action: "transaction.refused",
        targetType: "transaction",
        payload: { employeeId, partnerId, amountCents, reason },
        ...(ip !== undefined ? { ip } : {}),
    });
}

async function chargeEmployeeByJti(
    partnerId: string,
    employeeId: string,
    jti: string,
    amountCents: number,
    ip?: string,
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

        await recordAuditLog(
            {
                actorId: partnerId,
                actorRole: "partner",
                action: "transaction.validated",
                targetType: "transaction",
                targetId: inserted[0].id,
                payload: { employeeId, partnerId, amountCents },
                ...(ip !== undefined ? { ip } : {}),
            },
            client,
        );

        await client.query("commit");
        return { id: inserted[0].id, employeeId, balanceCents: await getEmployeeBalance(employeeId) };
    } catch (err) {
        await client.query("rollback");
        const isQrReplay =
            typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "23505";
        const reason = isQrReplay
            ? "qr-already-used"
            : err instanceof EmployeeNotFoundError
              ? "employee-not-found"
              : err instanceof EmployeeNotApprovedError
                ? "employee-not-approved"
                : err instanceof PartnerNotApprovedError
                  ? "partner-not-approved"
                  : err instanceof InsufficientBalanceError
                    ? "insufficient-balance"
                    : "unknown";
        try {
            await recordChargeRefused(partnerId, employeeId, amountCents, reason, ip);
        } catch {
            // Ne masque jamais l'erreur métier d'origine avec un échec d'écriture d'audit.
        }
        if (isQrReplay) {
            throw new QrAlreadyUsedError();
        }
        throw err;
    } finally {
        client.release();
    }
}

export type StatsPeriod = "mois" | "trimestre" | "annee";

export interface StatsBreakdownBucket {
    from: string;
    to: string;
    totalCents: number;
    count: number;
}

export interface TransactionStats {
    periode: StatsPeriod;
    from: string;
    to: string;
    totalCents: number;
    count: number;
    breakdown: StatsBreakdownBucket[];
}

/** Bornes [from, to) de la période EN COURS, en UTC — "à jour" à la seconde
 * où l'endpoint est appelé, jamais une période passée arbitraire. */
function periodBounds(period: StatsPeriod, now: Date): { from: Date; to: Date } {
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth();

    if (period === "mois") {
        return { from: new Date(Date.UTC(y, m, 1)), to: new Date(Date.UTC(y, m + 1, 1)) };
    }
    if (period === "trimestre") {
        const quarterStart = Math.floor(m / 3) * 3;
        return { from: new Date(Date.UTC(y, quarterStart, 1)), to: new Date(Date.UTC(y, quarterStart + 3, 1)) };
    }
    return { from: new Date(Date.UTC(y, 0, 1)), to: new Date(Date.UTC(y + 1, 0, 1)) };
}

/**
 * Granularité du graphique selon la période choisie — mois → semaines,
 * trimestre → mois, année → trimestres (cf. maquette du dashboard : mois
 * affiche "montant reçu par semaine", trimestre "par mois", année "par
 * trimestre"). Semaines ISO (lundi 00:00, comme date_trunc('week', ...) en
 * Postgres) — une semaine à cheval sur deux mois est normal et volontaire,
 * la maquette elle-même le montre (semaine 31 démarre fin juillet pour le
 * mois d'août).
 */
type BreakdownGranularity = "week" | "month" | "quarter";

function breakdownGranularity(period: StatsPeriod): BreakdownGranularity {
    if (period === "mois") return "week";
    if (period === "trimestre") return "month";
    return "quarter";
}

function truncateToGranularity(d: Date, granularity: BreakdownGranularity): Date {
    if (granularity === "week") {
        const day = d.getUTCDay();
        const daysSinceMonday = day === 0 ? 6 : day - 1;
        const truncated = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
        truncated.setUTCDate(truncated.getUTCDate() - daysSinceMonday);
        return truncated;
    }
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}

function nextBucketStart(d: Date, granularity: BreakdownGranularity): Date {
    if (granularity === "week") {
        return new Date(d.getTime() + 7 * 24 * 60 * 60 * 1000);
    }
    const step = granularity === "month" ? 1 : 3;
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + step, 1));
}

/**
 * Découpage en sous-périodes pour le graphique. `partnerId` filtre sur un
 * seul partenaire (dashboard partenaire) ; `null` agrège tous les
 * partenaires (dashboard admin). Les buckets sans transaction sont inclus à
 * 0 — un graphique avec un trou pour une semaine sans activité serait
 * trompeur.
 */
async function getBreakdown(
    period: StatsPeriod,
    from: Date,
    to: Date,
    partnerId: string | null,
): Promise<StatsBreakdownBucket[]> {
    const granularity = breakdownGranularity(period);

    const params: unknown[] = [granularity, from, to];
    let where = "type = 'debit' and created_at >= $2 and created_at < $3";
    if (partnerId !== null) {
        params.push(partnerId);
        where += ` and partner_id = $${params.length}`;
    }

    const { rows } = await db.query(
        `select date_trunc($1, created_at) as bucket_start,
                coalesce(sum(amount_cents), 0)::bigint as total,
                count(*)::int as count
         from transactions
         where ${where}
         group by bucket_start`,
        params,
    );

    const byBucket = new Map<number, { total: number; count: number }>();
    for (const r of rows) {
        byBucket.set(new Date(r.bucket_start).getTime(), { total: Number(r.total), count: r.count });
    }

    const buckets: StatsBreakdownBucket[] = [];
    let cursor = truncateToGranularity(from, granularity);
    while (cursor < to) {
        const bucketTo = nextBucketStart(cursor, granularity);
        const found = byBucket.get(cursor.getTime());
        buckets.push({
            from: cursor.toISOString(),
            to: bucketTo.toISOString(),
            totalCents: found?.total ?? 0,
            count: found?.count ?? 0,
        });
        cursor = bucketTo;
    }
    return buckets;
}

/**
 * Chiffres clés pour le dashboard partenaire : montant encaissé (débits
 * uniquement — c'est le seul type de transaction qui porte un partner_id)
 * et nombre d'encaissements, sur la période calendaire en cours, pour CE
 * partenaire uniquement, plus le détail par sous-période pour le graphique.
 */
export async function getTransactionStats(partnerId: string, period: StatsPeriod): Promise<TransactionStats> {
    const { from, to } = periodBounds(period, new Date());
    const { rows } = await db.query(
        `select coalesce(sum(amount_cents), 0)::bigint as total, count(*)::int as count
         from transactions
         where type = 'debit' and partner_id = $1 and created_at >= $2 and created_at < $3`,
        [partnerId, from, to],
    );
    const breakdown = await getBreakdown(period, from, to, partnerId);
    return {
        periode: period,
        from: from.toISOString(),
        to: to.toISOString(),
        totalCents: Number(rows[0].total),
        count: rows[0].count,
        breakdown,
    };
}

export interface AdminTransactionStats {
    periode: StatsPeriod;
    from: string;
    to: string;
    creditsGivenCents: number;
    creditsConsumedCents: number;
    breakdown: StatsBreakdownBucket[];
}

/**
 * Dashboard admin, volet transactions : crédits donnés (abondements admin →
 * salariés) et crédits consommés (dépenses salariés chez les partenaires),
 * sur la période calendaire en cours, plateforme entière (pas un salarié ou
 * un partenaire en particulier — cf. getTransactionStats pour ce cas-là).
 * breakdown agrège les encaissements de TOUS les partenaires (getBreakdown
 * appelée avec partnerId=null) — le graphique admin, réseau entier.
 */
export async function getAdminTransactionStats(period: StatsPeriod): Promise<AdminTransactionStats> {
    const { from, to } = periodBounds(period, new Date());
    const { rows } = await db.query(
        `select
            coalesce(sum(amount_cents) filter (where type = 'credit'), 0)::bigint as credits_given,
            coalesce(sum(amount_cents) filter (where type = 'debit'), 0)::bigint as credits_consumed
         from transactions
         where created_at >= $1 and created_at < $2`,
        [from, to],
    );
    const breakdown = await getBreakdown(period, from, to, null);
    return {
        periode: period,
        from: from.toISOString(),
        to: to.toISOString(),
        creditsGivenCents: Number(rows[0].credits_given),
        creditsConsumedCents: Number(rows[0].credits_consumed),
        breakdown,
    };
}

export interface RegionBreakdownBucket {
    region: string;
    totalCents: number;
    count: number;
}

// Doit rester synchronisé avec le type french_region (init.sql) — même
// liste que admin.controller.ts / auth.controller.ts / partner.controller.ts
// (dupliquée volontairement, cf. ces fichiers-là).
const FRENCH_REGIONS = [
    "Auvergne-Rhône-Alpes",
    "Bourgogne-Franche-Comté",
    "Bretagne",
    "Centre-Val de Loire",
    "Corse",
    "Grand Est",
    "Hauts-de-France",
    "Île-de-France",
    "Normandie",
    "Nouvelle-Aquitaine",
    "Occitanie",
    "Pays de la Loire",
    "Provence-Alpes-Côte d'Azur",
    "Guadeloupe",
    "Guyane",
    "Martinique",
    "La Réunion",
    "Mayotte",
];

/**
 * Encaissements (debit) par région du partenaire, même fenêtre calendaire
 * que getAdminTransactionStats — pour la carte des régions du dashboard
 * admin. Toutes les régions sont incluses même à 0, même principe que
 * getBreakdown (un trou serait trompeur).
 */
export async function getRegionBreakdown(period: StatsPeriod): Promise<RegionBreakdownBucket[]> {
    const { from, to } = periodBounds(period, new Date());
    const { rows } = await db.query(
        `select p.location as region,
                coalesce(sum(t.amount_cents), 0)::bigint as total,
                count(*)::int as count
         from transactions t
         join partners p on p.user_id = t.partner_id
         where t.type = 'debit' and t.created_at >= $1 and t.created_at < $2
         group by p.location`,
        [from, to],
    );
    const byRegion = new Map<string, { total: number; count: number }>();
    for (const r of rows) {
        byRegion.set(r.region, { total: Number(r.total), count: r.count });
    }
    return FRENCH_REGIONS.map((region) => {
        const found = byRegion.get(region);
        return { region, totalCents: found?.total ?? 0, count: found?.count ?? 0 };
    });
}
