// Fiches entreprise créées par un admin. companies n'a pas de compte
// associé (pas de login) — c'est juste la cible de employees.employer_id.

import { db } from "../config/database";
import { recordAuditLog } from "../lib/audit-log";

export interface Company {
    id: string;
    siren: string;
    companyName: string;
}

export async function createCompany(siren: string, companyName: string): Promise<Company> {
    const { rows } = await db.query(
        `insert into companies (siren, company_name)
         values ($1, $2)
         returning company_id as id, siren, company_name as "companyName"`,
        [siren, companyName],
    );
    return rows[0];
}

/** Pour l'écran d'abondement : le front regroupe les salariés par
 * entreprise, il lui faut d'abord la liste des entreprises (avec leur id,
 * pour ensuite appeler listCompanyEmployees ci-dessous). */
export async function listCompanies(): Promise<Company[]> {
    const { rows } = await db.query(
        `select company_id as id, siren, company_name as "companyName"
         from companies
         order by company_name`,
    );
    return rows;
}

export type CompanyStatus = "active" | "suspended";

export class CompanyNotFoundError extends Error {}
export class CompanyAlreadyInStatusError extends Error {}

/**
 * Suspendre un employeur créé à la main bloque uniquement les nouveaux
 * rattachements (cf. registerEmployee, auth.service.ts) — les salariés déjà
 * affiliés ne sont pas affectés, suspendables individuellement comme
 * n'importe quel compte salarié. Même style que setUserStatus
 * (admin.service.ts) : pas de transaction, cohérence légère acceptée ici
 * comme là-bas.
 */
export async function setCompanyStatus(
    companyId: string,
    status: CompanyStatus,
    agentUserId: string,
    motif?: string,
    ip?: string,
): Promise<{ id: string; etat: CompanyStatus }> {
    const { rows } = await db.query("select status from companies where company_id = $1", [companyId]);
    if (!rows[0]) {
        throw new CompanyNotFoundError();
    }
    if (rows[0].status === status) {
        throw new CompanyAlreadyInStatusError();
    }

    await db.query("update companies set status = $1 where company_id = $2", [status, companyId]);
    await recordAuditLog({
        actorId: agentUserId,
        actorRole: "admin",
        action: status === "suspended" ? "employer.suspend" : "employer.reactivate",
        targetType: "company",
        targetId: companyId,
        payload: { ...(motif !== undefined ? { motif } : {}) },
        ...(ip !== undefined ? { ip } : {}),
    });

    return { id: companyId, etat: status };
}

export class CompanyHasAccountsError extends Error {}

/**
 * Suppression définitive d'un employeur créé à la main. Bloquée si des
 * salariés ou partenaires y sont déjà rattachés : la cascade FK
 * (employees.employer_id, partners.company_id -> companies) supprimerait
 * leurs lignes employees/partners sans toucher leur compte users, ce qui
 * laisserait des comptes orphelins (role employee/partner sans profil). À
 * détacher ou supprimer individuellement d'abord.
 */
export async function deleteCompanyAccount(
    companyId: string,
    agentUserId: string,
    ip?: string,
): Promise<{ id: string }> {
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query(
            "select 1 from companies where company_id = $1 for update",
            [companyId],
        );
        if (!rows[0]) {
            throw new CompanyNotFoundError();
        }

        const { rows: attached } = await client.query(
            `select 1 from employees where employer_id = $1
             union all
             select 1 from partners where company_id = $1
             limit 1`,
            [companyId],
        );
        if (attached.length > 0) {
            throw new CompanyHasAccountsError();
        }

        await client.query("delete from companies where company_id = $1", [companyId]);
        await recordAuditLog(
            {
                actorId: agentUserId,
                actorRole: "admin",
                action: "employer.delete",
                targetType: "company",
                targetId: companyId,
                ...(ip !== undefined ? { ip } : {}),
            },
            client,
        );
        await client.query("commit");
        return { id: companyId };
    } catch (err) {
        await client.query("rollback");
        throw err;
    } finally {
        client.release();
    }
}
