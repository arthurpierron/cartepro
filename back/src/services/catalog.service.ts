import { db } from "../config/database";
import type { PageParams } from "../lib/pagination";

// Catégorie fixe (enum partner_category en base) — liste arrêtée par le
// cahier des charges, pas une table éditable. Garder synchronisé avec
// init.sql si jamais elle change.
export const PARTNER_CATEGORIES = ["Restauration", "Alimentation", "Culture", "Santé", "Mobilité", "Sport"];

export interface CategoryDTO {
    nom: string;
}

export function listCategories(): CategoryDTO[] {
    return PARTNER_CATEGORIES.map((nom) => ({ nom }));
}

/** Une page = 10 partenaires (fixe, pas configurable par l'appelant). */
export const CATALOG_PAGE_SIZE = 10;

export type CatalogEtat = "approved" | "pending" | "suspended" | "archived";

export interface CatalogItemDTO {
    nom: string;
    enseigne: string | null;
    secteur: string;
    region: string;
    etat: CatalogEtat;
}

export interface CatalogFilters {
    secteur?: string;
    q?: string;
    includeInactive: boolean;
}

const ETAT_SQL = `
    case
        when u.user_status = 'suspended' then 'suspended'
        when p.partners_status = 'archived' then 'archived'
        when p.partners_status = 'approved' then 'approved'
        else 'pending'
    end
`;

/**
 * Partenaires pour le catalogue réseau. `approved` uniquement par défaut
 * (décision e) ; `includeInactive` lève ce filtre (réservé à l'admin, vérifié
 * par l'appelant).
 */
export async function listCatalog(
    filters: CatalogFilters,
    { limit, offset }: PageParams,
): Promise<{ data: CatalogItemDTO[]; total: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters.includeInactive) {
        conditions.push("p.partners_status = 'approved'", "u.user_status = 'active'");
    }
    if (filters.secteur) {
        params.push(filters.secteur);
        conditions.push(`p.category = $${params.length}`);
    }
    if (filters.q) {
        params.push(`%${filters.q}%`);
        conditions.push(`p.company_name ilike $${params.length}`);
    }
    const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
    const fromClause = `
        from partners p
        join users u on u.id = p.user_id
        ${where}
    `;

    const { rows: countRows } = await db.query(`select count(*)::int as total ${fromClause}`, params);

    const listParams = [...params, limit, offset];
    const { rows } = await db.query(
        `select p.company_name as nom, p.company_tag as enseigne, p.category as secteur, p.location as region,
                ${ETAT_SQL} as etat
         ${fromClause}
         order by p.company_name
         limit $${listParams.length - 1} offset $${listParams.length}`,
        listParams,
    );

    return {
        data: rows.map((r) => ({ nom: r.nom, enseigne: r.enseigne, secteur: r.secteur, region: r.region, etat: r.etat })),
        total: countRows[0].total,
    };
}
