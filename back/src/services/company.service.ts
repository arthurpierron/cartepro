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
