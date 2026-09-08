// Profil du partenaire connecté (GET/PATCH /partner/me). Pas de gestion des
// salariés ici — l'approbation du rattachement est désormais côté admin.

import { db } from "../config/database";
import { recordAuditLog } from "../lib/audit-log";

export type PartnerAgreementStatus = "pending" | "approved" | "rejected" | "archived";

export interface PartnerMeProfile {
    raisonSociale: string;
    siren: string;
    region: string;
    secteur: string;
    courriel: string;
    etat: PartnerAgreementStatus;
}

export async function getPartnerProfile(userId: string): Promise<PartnerMeProfile | null> {
    const { rows } = await db.query(
        `select p.company_name, p.siren, p.location, p.category, u.email, p.partners_status
         from partners p
         join users u on u.id = p.user_id
         where p.user_id = $1`,
        [userId],
    );
    const row = rows[0];
    if (!row) return null;

    return {
        raisonSociale: row.company_name,
        siren: row.siren,
        region: row.location,
        secteur: row.category,
        courriel: row.email,
        etat: row.partners_status,
    };
}

/** Tout sauf siren et social_purpose (objet social) — figés une fois le
 * dossier agréé, pas éditables par le partenaire lui-même. */
export interface UpdatePartnerProfileInput {
    email?: string;
    companyName?: string;
    companyTag?: string;
    companyDescription?: string;
    location?: string;
    category?: string;
}

const PARTNER_COLUMN_BY_FIELD: Record<string, string> = {
    companyName: "company_name",
    companyTag: "company_tag",
    companyDescription: "company_description",
    location: "location",
    category: "category",
};

export async function updatePartnerProfile(
    userId: string,
    input: UpdatePartnerProfileInput,
    ip?: string,
): Promise<PartnerMeProfile | null> {
    const client = await db.connect();
    try {
        await client.query("begin");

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
                actorId: userId,
                actorRole: "partner",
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

    return getPartnerProfile(userId);
}
