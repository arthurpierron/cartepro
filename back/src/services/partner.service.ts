import { db } from "../config/database";
import type { ApprovalStatus } from "./auth.service";

export interface PartnerEmployee {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: ApprovalStatus;
}

export class EmployeeNotFoundError extends Error {}

export async function listPartnerEmployees(
    partnerId: string,
    status?: ApprovalStatus,
): Promise<PartnerEmployee[]> {
    const conditions = ["e.partner_id = $1"];
    const params: unknown[] = [partnerId];
    if (status) {
        params.push(status);
        conditions.push(`e.employee_status = $${params.length}`);
    }

    const { rows } = await db.query(
        `select u.id, u.email, e.first_name, e.last_name, e.employee_status as status
         from employees e
         join users u on u.id = e.user_id
         where ${conditions.join(" and ")}
         order by u.email`,
        params,
    );
    return rows.map((row) => ({
        id: row.id,
        email: row.email,
        firstName: row.first_name,
        lastName: row.last_name,
        status: row.status,
    }));
}

export interface PartnerAgreement {
    etat: ApprovalStatus;
    delivreLe: string | null;
    renouvellementLe: string | null;
    referenceDossier: string | null;
}

export interface PartnerMeProfile {
    raisonSociale: string;
    siren: string;
    adresse: string;
    secteur: string | null;
    iban: string | null;
    courriel: string;
    agrement: PartnerAgreement;
}

function toIsoDate(value: unknown): string | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value as string);
    return date.toISOString().slice(0, 10);
}

/** Profil de l'établissement connecté (`GET /partner/me`, décision d). */
export async function getPartnerProfile(userId: string): Promise<PartnerMeProfile | null> {
    const { rows } = await db.query(
        `select p.company_name, p.siren, p.company_location, c.name as secteur,
                p.iban, u.email, p.partners_status, p.agreed_at, p.renewal_at, p.dossier_ref
         from partners p
         join users u on u.id = p.user_id
         left join categories c on c.id = p.category_id
         where p.user_id = $1`,
        [userId],
    );
    const row = rows[0];
    if (!row) return null;

    return {
        raisonSociale: row.company_name,
        siren: row.siren,
        adresse: row.company_location,
        secteur: row.secteur,
        iban: row.iban,
        courriel: row.email,
        agrement: {
            etat: row.partners_status,
            delivreLe: toIsoDate(row.agreed_at),
            renouvellementLe: toIsoDate(row.renewal_at),
            referenceDossier: row.dossier_ref,
        },
    };
}

export async function setEmployeeApproval(
    partnerId: string,
    employeeId: string,
    decision: "approved" | "rejected",
): Promise<void> {
    const { rowCount } = await db.query(
        "update employees set employee_status = $1 where user_id = $2 and partner_id = $3",
        [decision, employeeId, partnerId],
    );
    if (rowCount === 0) {
        throw new EmployeeNotFoundError(`Aucun salarié ${employeeId} trouvé pour ce partenaire`);
    }
}
