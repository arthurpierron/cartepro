// Profil du partenaire connecté (GET/PATCH /partner/me). Pas de gestion des
// salariés ici — l'approbation du rattachement est désormais côté admin.

import { db } from "../config/database";
import { recordAuditLog } from "../lib/audit-log";

export type PartnerAgreementStatus = "pending" | "approved" | "rejected" | "archived";

/** Forme consommée par front/src/api/partner.ts (PartnerMeApiResponse) — à
 * mettre à jour côté front en même temps (clés anglaises camelCase, plus de
 * raisonSociale/nomCommercial/region/secteur/courriel/etat). */
export interface PartnerMeProfile {
    companyName: string;
    socialPurpose: string;
    siren: string;
    location: string;
    category: string;
    email: string;
    status: PartnerAgreementStatus;
}

export async function getPartnerProfile(userId: string): Promise<PartnerMeProfile | null> {
    const { rows } = await db.query(
        `select p.company_name, p.social_purpose, p.siren, p.location, p.category,
                u.email, p.partners_status
         from partners p
         join users u on u.id = p.user_id
         where p.user_id = $1`,
        [userId],
    );
    const row = rows[0];
    if (!row) return null;

    return {
        companyName: row.company_name,
        socialPurpose: row.social_purpose,
        siren: row.siren,
        location: row.location,
        category: row.category,
        email: row.email,
        status: row.partners_status,
    };
}

export class PartnerNotFoundError extends Error {}

/**
 * Champs mutables d'une fiche partenaire. siren/socialPurpose sont figés
 * pour le partenaire lui-même (cf. PATCH /partner/me, qui les bloque avant
 * d'appeler cette fonction) mais restent modifiables ici pour l'admin
 * (PATCH /admin/partners/:id) — correction d'un dossier mal saisi,
 * changement de raison sociale suite à un rachat, etc. partners_status
 * n'est délibérément PAS ici : ce n'est pas un champ de fiche, c'est une
 * décision du circuit d'agrément (setPartnerApproval, motif obligatoire,
 * tracée dans partner_validations) — l'admin ne doit pas pouvoir la
 * contourner via une simple modification de champ.
 */
export interface UpdatePartnerProfileInput {
    email?: string;
    companyName?: string;
    companyTag?: string;
    companyDescription?: string;
    location?: string;
    category?: string;
    siren?: string;
    socialPurpose?: string;
}

const PARTNER_COLUMN_BY_FIELD: Record<string, string> = {
    companyName: "company_name",
    companyTag: "company_tag",
    companyDescription: "company_description",
    location: "location",
    category: "category",
    siren: "siren",
    socialPurpose: "social_purpose",
};

export interface ProfileUpdateActor {
    actorId: string;
    actorRole: "partner" | "admin";
}

export async function updatePartnerProfile(
    userId: string,
    input: UpdatePartnerProfileInput,
    actor: ProfileUpdateActor,
    ip?: string,
): Promise<PartnerMeProfile> {
    const client = await db.connect();
    try {
        await client.query("begin");

        const { rowCount } = await client.query("select 1 from partners where user_id = $1 for update", [userId]);
        if (rowCount === 0) {
            throw new PartnerNotFoundError("Aucun partenaire trouvé");
        }

        if (input.email !== undefined) {
            await client.query("update users set email = $1 where id = $2", [input.email, userId]);
        }

        const sets: string[] = [];
        const params: unknown[] = [];
        for (const [field, column] of Object.entries(PARTNER_COLUMN_BY_FIELD)) {
            const value = (input as Record<string, unknown>)[field];
            if (value !== undefined) {
                params.push(value);
                sets.push(`${column} = $${params.length}`);
            }
        }
        if (sets.length > 0) {
            params.push(userId);
            await client.query(`update partners set ${sets.join(", ")} where user_id = $${params.length}`, params);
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

    const profile = await getPartnerProfile(userId);
    if (!profile) {
        throw new PartnerNotFoundError("Aucun partenaire trouvé");
    }
    return profile;
}
