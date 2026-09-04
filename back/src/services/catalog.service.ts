import { db } from "../config/database";

export interface CategoryDTO {
    id: string;
    nom: string;
}

/** Toutes les catégories, triées par nom. Liste courte, pas de pagination. */
export async function listCategories(): Promise<CategoryDTO[]> {
    const { rows } = await db.query("select id, name from categories order by name");
    return rows.map((r) => ({ id: r.id, nom: r.name }));
}
