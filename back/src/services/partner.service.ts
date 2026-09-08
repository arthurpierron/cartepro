// Profil du partenaire connecté (GET /partner/me). Pas de gestion des
// salariés ici — l'approbation du rattachement est désormais côté admin.

import { db } from "../config/database";

export type PartnerAgreementStatus = "pending" | "approved" | "rejected" | "archived";

export interface PartnerMeProfile {
    raisonSociale: string;
    nomCommercial: string | null;
    siren: string;
    region: string;
    secteur: string;
    courriel: string;
    etat: PartnerAgreementStatus;
}

export async function getPartnerProfile(userId: string): Promise<PartnerMeProfile | null> {
    const { rows } = await db.query(
        `select p.company_name, p.company_tag, p.siren, p.location, p.category, u.email, p.partners_status
         from partners p
         join users u on u.id = p.user_id
         where p.user_id = $1`,
        [userId],
    );
    const row = rows[0];
    if (!row) return null;

    return {
        raisonSociale: row.company_name,
        nomCommercial: row.company_tag,
        siren: row.siren,
        region: row.location,
        secteur: row.category,
        courriel: row.email,
        etat: row.partners_status,
    };
}
