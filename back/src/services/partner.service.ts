import { db } from "../config/database";
import type { ApprovalStatus } from "./auth.service";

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

// pg parse les colonnes `date` en composants locaux (new Date(y, m, d)), pas en UTC :
// passer par toISOString() décale d'un jour dès que le fuseau local est positif (CEST...).
function toIsoDate(value: unknown): string | null {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value as string);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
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
