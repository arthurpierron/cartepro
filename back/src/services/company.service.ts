// Fiches entreprise créées par un admin. companies n'a pas de compte
// associé (pas de login) — c'est juste la cible de employees.employer_id.

import { db } from "../config/database";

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

/**
 * Toutes les fiches entreprise : celles créées à la main par un admin, et
 * celles créées/réutilisées automatiquement quand un partenaire s'inscrit
 * (voir auth.service.registerPartner) — un partenaire est aussi un employeur
 * potentiel pour ses propres salariés.
 */
export async function listCompanies(): Promise<Company[]> {
    const { rows } = await db.query(
        `select company_id as id, siren, company_name as "companyName"
         from companies
         order by company_name`,
    );
    return rows;
}
