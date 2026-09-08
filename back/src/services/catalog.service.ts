import { db } from "../config/database";
import type { PageParams } from "../lib/pagination";

export interface CategoryDTO {
    id: string;
    nom: string;
}

/** Toutes les catégories, triées par nom. Liste courte, pas de pagination. */
export async function listCategories(): Promise<CategoryDTO[]> {
    const { rows } = await db.query("select id, name from categories order by name");
    return rows.map((r) => ({ id: r.id, nom: r.name }));
}

export type CatalogEtat = "approved" | "pending" | "suspended" | "archived";

export interface CatalogItemDTO {
    nom: string;
    secteur: string | null;
    commune: string;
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
        conditions.push(`(c.id::text = $${params.length} or c.name = $${params.length})`);
    }
    if (filters.q) {
        params.push(`%${filters.q}%`);
        conditions.push(`p.company_name ilike $${params.length}`);
    }
    const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";
    const fromClause = `
        from partners p
        join users u on u.id = p.user_id
        left join categories c on c.id = p.category_id
        ${where}
    `;

    const { rows: countRows } = await db.query(`select count(*)::int as total ${fromClause}`, params);

    const listParams = [...params, limit, offset];
    const { rows } = await db.query(
        `select p.company_name as nom, c.name as secteur, p.company_location as commune,
                ${ETAT_SQL} as etat
         ${fromClause}
         order by p.company_name
         limit $${listParams.length - 1} offset $${listParams.length}`,
        listParams,
    );

    return {
        data: rows.map((r) => ({ nom: r.nom, secteur: r.secteur, commune: r.commune, etat: r.etat })),
        total: countRows[0].total,
    };
}
