// Entreprises, rattachement salarié↔entreprise (approbation) et comptes
// (suspension/réactivation). Le circuit d'agrément partenaire vit à part.

import type { NextFunction, Request, Response } from "express";
import { pageParams, paginate, type PageParams } from "../lib/pagination";
import { badRequest, conflict, notFound, unprocessable } from "../lib/http-error";
import {
    AlreadyInStatusError,
    CannotDeleteAdminError,
    COMPANY_EMPLOYEES_PAGE_SIZE,
    deleteUserAccount,
    EMPLOYEES_PAGE_SIZE,
    EmployeeNotFoundError,
    getEmployeeDetail,
    getNetworkCounts,
    getPartnerDetail,
    listCompanyEmployees,
    listEmployees as listEmployeesForReview,
    listPartners as listPartnersForReview,
    listUsers,
    PartnerNotFoundError,
    setEmployeeApproval,
    setPartnerApproval,
    setUserStatus,
    updateEmployeeProfile,
    UserHasTransactionsError,
    UserNotFoundError,
    USERS_PAGE_SIZE,
    type AdminAccountStatus,
} from "../services/admin.service";
import { PARTNER_CATEGORIES } from "../services/catalog.service";
import {
    CompanyAlreadyInStatusError,
    CompanyHasAccountsError,
    CompanyNotFoundError,
    createCompany,
    deleteCompanyAccount,
    listCompanies,
    setCompanyStatus,
} from "../services/company.service";
import {
    PartnerNotFoundError as PartnerProfileNotFoundError,
    updatePartnerProfile,
} from "../services/partner.service";
import {
    creditEmployee,
    EmployeeNotApprovedError,
    EmployeeNotFoundError as TransactionEmployeeNotFoundError,
    getAdminTransactionStats,
    getRegionBreakdown,
    type StatsPeriod,
} from "../services/transaction.service";

const SIREN_RE = /^\d{9}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = ["pending", "approved", "rejected"];
const VALID_PERIODS = ["month", "quarter", "year"];
// Doit rester synchronisé avec le type french_region (init.sql) — même
// liste que auth.controller.ts / partner.controller.ts (dupliquée
// volontairement, cf. ces fichiers-là).
const FRENCH_REGIONS = [
    "Auvergne-Rhône-Alpes",
    "Bourgogne-Franche-Comté",
    "Bretagne",
    "Centre-Val de Loire",
    "Corse",
    "Grand Est",
    "Hauts-de-France",
    "Île-de-France",
    "Normandie",
    "Nouvelle-Aquitaine",
    "Occitanie",
    "Pays de la Loire",
    "Provence-Alpes-Côte d'Azur",
    "Guadeloupe",
    "Guyane",
    "Martinique",
    "La Réunion",
    "Mayotte",
];

function pgErrorCode(err: unknown): string | undefined {
    return typeof err === "object" && err !== null && "code" in err ? (err as { code: string }).code : undefined;
}

function pgConstraint(err: unknown): string | undefined {
    return typeof err === "object" && err !== null && "constraint" in err
        ? (err as { constraint: string }).constraint
        : undefined;
}

export async function postCompany(req: Request, res: Response, next: NextFunction) {
    const body = req.body ?? {};
    if (typeof body.siren !== "string" || !SIREN_RE.test(body.siren)) {
        return next(badRequest("siren doit contenir exactement 9 chiffres"));
    }
    if (typeof body.companyName !== "string" || body.companyName.trim() === "") {
        return next(badRequest("companyName est requis"));
    }
    try {
        const company = await createCompany(body.siren, body.companyName);
        res.status(201).json(company);
    } catch (err) {
        if (pgErrorCode(err) === "23505") {
            return next(conflict("Une entreprise existe déjà avec ce SIREN"));
        }
        next(err);
    }
}

/** Dashboard admin : crédits donnés/consommés sur la période + effectifs
 * réseau (partenaires agréés, salariés créés — jamais filtrés par période). */
export async function getStats(req: Request, res: Response, next: NextFunction) {
    const period = req.query.period;
    if (typeof period !== "string" || !VALID_PERIODS.includes(period)) {
        return next(badRequest("period doit être month, quarter ou year"));
    }
    try {
        const [txStats, counts, regionBreakdown] = await Promise.all([
            getAdminTransactionStats(period as StatsPeriod),
            getNetworkCounts(),
            getRegionBreakdown(period as StatsPeriod),
        ]);
        res.json({ ...txStats, ...counts, regionBreakdown });
    } catch (err) {
        next(err);
    }
}

export async function getCompanies(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await listCompanies());
    } catch (err) {
        next(err);
    }
}

/** Suspendre bloque les nouveaux rattachements de salariés à cet employeur
 * (cf. registerEmployee, auth.service.ts) — les salariés déjà affiliés ne
 * sont pas affectés. Même contrat que changeStatus (comptes users) : motif
 * requis pour suspendre, pas pour réactiver. */
async function changeCompanyStatus(
    req: Request,
    res: Response,
    next: NextFunction,
    status: "active" | "suspended",
) {
    const companyId = req.params.id as string;
    if (!UUID_RE.test(companyId)) {
        return next(badRequest("companyId doit être un identifiant valide"));
    }
    try {
        const motif = typeof req.body?.motif === "string" ? req.body.motif : undefined;
        if (status === "suspended" && (!motif || motif.trim() === "")) {
            throw unprocessable("motif est requis");
        }

        const result = await setCompanyStatus(companyId, status, req.session.userId!, motif, req.ip);
        res.json(result);
    } catch (err) {
        if (err instanceof CompanyNotFoundError) return next(notFound("Entreprise introuvable"));
        if (err instanceof CompanyAlreadyInStatusError) {
            return next(conflict(status === "suspended" ? "Employeur déjà suspendu" : "Employeur déjà actif"));
        }
        next(err);
    }
}

export function suspendCompany(req: Request, res: Response, next: NextFunction) {
    return changeCompanyStatus(req, res, next, "suspended");
}

export function reactivateCompany(req: Request, res: Response, next: NextFunction) {
    return changeCompanyStatus(req, res, next, "active");
}

export async function deleteCompany(req: Request, res: Response, next: NextFunction) {
    const companyId = req.params.id as string;
    if (!UUID_RE.test(companyId)) {
        return next(badRequest("companyId doit être un identifiant valide"));
    }
    try {
        res.json(await deleteCompanyAccount(companyId, req.session.userId!, req.ip));
    } catch (err) {
        if (err instanceof CompanyNotFoundError) return next(notFound("Entreprise introuvable"));
        if (err instanceof CompanyHasAccountsError) {
            return next(
                conflict("Cet employeur a des salariés ou partenaires rattachés : détachez-les d'abord, ou suspendez l'employeur"),
            );
        }
        if (pgErrorCode(err) === "23503") {
            return next(conflict("Cet employeur a des données liées et ne peut pas être supprimé"));
        }
        next(err);
    }
}

export async function getCompanyEmployees(req: Request, res: Response, next: NextFunction) {
    const companyId = req.params.id as string;
    if (!UUID_RE.test(companyId)) {
        return next(badRequest("companyId doit être un identifiant valide"));
    }
    try {
        const { page } = pageParams(req.query);
        const params: PageParams = {
            page,
            limit: COMPANY_EMPLOYEES_PAGE_SIZE,
            offset: (page - 1) * COMPANY_EMPLOYEES_PAGE_SIZE,
        };
        const { data, total } = await listCompanyEmployees(companyId, page);
        res.json(paginate(data, total, params));
    } catch (err) {
        next(err);
    }
}

export async function listEmployees(req: Request, res: Response, next: NextFunction) {
    const status = req.query.status;
    if (status !== undefined && !VALID_STATUSES.includes(status as string)) {
        return next(badRequest("status doit être pending, approved ou rejected"));
    }
    const companyId = req.query.companyId;
    if (companyId !== undefined && (typeof companyId !== "string" || !UUID_RE.test(companyId))) {
        return next(badRequest("companyId doit être un identifiant valide"));
    }
    const { page } = pageParams(req.query);
    try {
        const filter: { status?: "pending" | "approved" | "rejected"; companyId?: string } = {};
        if (status !== undefined) filter.status = status as "pending" | "approved" | "rejected";
        if (companyId !== undefined) filter.companyId = companyId as string;
        const { data, total } = await listEmployeesForReview(filter, page);
        res.json({ data, total, page, limit: EMPLOYEES_PAGE_SIZE });
    } catch (err) {
        next(err);
    }
}

export async function getEmployee(req: Request, res: Response, next: NextFunction) {
    const id = req.params.id as string;
    if (!UUID_RE.test(id)) {
        return next(badRequest("id doit être un identifiant valide"));
    }
    try {
        res.json(await getEmployeeDetail(id));
    } catch (err) {
        if (err instanceof EmployeeNotFoundError) {
            return next(notFound("Aucun salarié trouvé"));
        }
        next(err);
    }
}

/** Admin uniquement : tous les champs de la fiche salarié, y compris la
 * réaffectation d'entreprise (employerId) — employee_status reste sur le
 * circuit d'approbation dédié (approve/reject), pas ici. */
export async function updateEmployee(req: Request, res: Response, next: NextFunction) {
    const id = req.params.id as string;
    if (!UUID_RE.test(id)) {
        return next(badRequest("id doit être un identifiant valide"));
    }

    const body = req.body ?? {};
    const updates: { email?: string; firstName?: string; lastName?: string; employerId?: string } = {};

    if (body.email !== undefined) {
        if (typeof body.email !== "string" || !EMAIL_RE.test(body.email)) {
            return next(badRequest("email invalide"));
        }
        updates.email = body.email;
    }
    if (body.firstName !== undefined) {
        if (typeof body.firstName !== "string" || body.firstName.trim() === "") {
            return next(badRequest("firstName ne peut pas être vide"));
        }
        updates.firstName = body.firstName;
    }
    if (body.lastName !== undefined) {
        if (typeof body.lastName !== "string" || body.lastName.trim() === "") {
            return next(badRequest("lastName ne peut pas être vide"));
        }
        updates.lastName = body.lastName;
    }
    if (body.employerId !== undefined) {
        if (typeof body.employerId !== "string" || !UUID_RE.test(body.employerId)) {
            return next(badRequest("employerId doit être un identifiant valide"));
        }
        updates.employerId = body.employerId;
    }

    if (Object.keys(updates).length === 0) {
        return next(badRequest("au moins un champ à modifier est requis"));
    }

    try {
        res.json(await updateEmployeeProfile(id, updates, { actorId: req.session.userId!, actorRole: "admin" }, req.ip));
    } catch (err) {
        if (err instanceof EmployeeNotFoundError) {
            return next(notFound("Aucun salarié trouvé"));
        }
        if (pgErrorCode(err) === "23505") {
            return next(conflict("Un compte existe déjà avec cet email"));
        }
        if (pgErrorCode(err) === "23503") {
            return next(badRequest("Aucune entreprise trouvée pour ce employerId"));
        }
        next(err);
    }
}

async function decideEmployee(
    req: Request,
    res: Response,
    next: NextFunction,
    decision: "approved" | "rejected",
) {
    try {
        const motif = typeof req.body?.motif === "string" ? req.body.motif : undefined;
        await setEmployeeApproval(req.params.id as string, decision, req.session.userId!, motif, req.ip);
        res.status(204).end();
    } catch (err) {
        if (err instanceof EmployeeNotFoundError) {
            return next(notFound("Aucun salarié trouvé"));
        }
        next(err);
    }
}

export function approveEmployee(req: Request, res: Response, next: NextFunction) {
    return decideEmployee(req, res, next, "approved");
}

export function rejectEmployee(req: Request, res: Response, next: NextFunction) {
    return decideEmployee(req, res, next, "rejected");
}

export async function listPartners(req: Request, res: Response, next: NextFunction) {
    const status = req.query.status;
    if (status !== undefined && !VALID_STATUSES.includes(status as string)) {
        return next(badRequest("status doit être pending, approved ou rejected"));
    }
    try {
        const filter: { status?: "pending" | "approved" | "rejected" } = {};
        if (status !== undefined) filter.status = status as "pending" | "approved" | "rejected";
        const partners = await listPartnersForReview(filter);
        res.json(partners);
    } catch (err) {
        next(err);
    }
}

export async function getPartner(req: Request, res: Response, next: NextFunction) {
    const id = req.params.id as string;
    if (!UUID_RE.test(id)) {
        return next(badRequest("id doit être un identifiant valide"));
    }
    try {
        res.json(await getPartnerDetail(id));
    } catch (err) {
        if (err instanceof PartnerNotFoundError) {
            return next(notFound("Aucun partenaire trouvé"));
        }
        next(err);
    }
}

/** Admin uniquement : absolument tous les champs de la fiche partenaire, y
 * compris siren et socialPurpose (figés pour le partenaire lui-même, cf.
 * PATCH /partner/me) — correction d'un dossier mal saisi, changement de
 * raison sociale, etc. partners_status reste sur le circuit d'agrément
 * dédié (approve/reject, motif obligatoire), pas ici. */
export async function updatePartner(req: Request, res: Response, next: NextFunction) {
    const id = req.params.id as string;
    if (!UUID_RE.test(id)) {
        return next(badRequest("id doit être un identifiant valide"));
    }

    const body = req.body ?? {};
    const updates: {
        email?: string;
        companyName?: string;
        companyTag?: string;
        companyDescription?: string;
        location?: string;
        category?: string;
        siren?: string;
        socialPurpose?: string;
    } = {};

    if (body.email !== undefined) {
        if (typeof body.email !== "string" || !EMAIL_RE.test(body.email)) {
            return next(badRequest("email invalide"));
        }
        updates.email = body.email;
    }
    if (body.companyName !== undefined) {
        if (typeof body.companyName !== "string" || body.companyName.trim() === "") {
            return next(badRequest("companyName ne peut pas être vide"));
        }
        updates.companyName = body.companyName;
    }
    if (body.companyTag !== undefined) {
        if (typeof body.companyTag !== "string") {
            return next(badRequest("companyTag doit être une chaîne"));
        }
        updates.companyTag = body.companyTag;
    }
    if (body.companyDescription !== undefined) {
        if (typeof body.companyDescription !== "string" || body.companyDescription.trim() === "") {
            return next(badRequest("companyDescription ne peut pas être vide"));
        }
        updates.companyDescription = body.companyDescription;
    }
    if (body.location !== undefined) {
        if (!FRENCH_REGIONS.includes(body.location)) {
            return next(badRequest("location doit être une région française valide"));
        }
        updates.location = body.location;
    }
    if (body.category !== undefined) {
        if (!PARTNER_CATEGORIES.includes(body.category)) {
            return next(badRequest("category doit être une catégorie valide"));
        }
        updates.category = body.category;
    }
    if (body.siren !== undefined) {
        if (typeof body.siren !== "string" || !SIREN_RE.test(body.siren)) {
            return next(badRequest("siren doit contenir exactement 9 chiffres"));
        }
        updates.siren = body.siren;
    }
    if (body.socialPurpose !== undefined) {
        if (typeof body.socialPurpose !== "string" || body.socialPurpose.trim() === "") {
            return next(badRequest("socialPurpose ne peut pas être vide"));
        }
        updates.socialPurpose = body.socialPurpose;
    }

    if (Object.keys(updates).length === 0) {
        return next(badRequest("au moins un champ à modifier est requis"));
    }

    try {
        const profile = await updatePartnerProfile(
            id,
            updates,
            { actorId: req.session.userId!, actorRole: "admin" },
            req.ip,
        );
        res.json(profile);
    } catch (err) {
        if (err instanceof PartnerProfileNotFoundError) {
            return next(notFound("Aucun partenaire trouvé"));
        }
        if (pgErrorCode(err) === "23505") {
            if (pgConstraint(err) === "partners_siren_key") {
                return next(conflict("Un partenaire existe déjà avec ce SIREN"));
            }
            return next(conflict("Un compte existe déjà avec cet email"));
        }
        next(err);
    }
}

async function decidePartner(
    req: Request,
    res: Response,
    next: NextFunction,
    decision: "approved" | "rejected",
) {
    const motif = typeof req.body?.motif === "string" ? req.body.motif.trim() : "";
    if (motif === "") {
        return next(unprocessable("motif est requis — pas de validation en un clic"));
    }
    try {
        await setPartnerApproval(req.params.id as string, decision, req.session.userId!, motif, req.ip);
        res.status(204).end();
    } catch (err) {
        if (err instanceof PartnerNotFoundError) {
            return next(notFound("Aucun partenaire trouvé"));
        }
        next(err);
    }
}

export function approvePartner(req: Request, res: Response, next: NextFunction) {
    return decidePartner(req, res, next, "approved");
}

export function rejectPartner(req: Request, res: Response, next: NextFunction) {
    return decidePartner(req, res, next, "rejected");
}

export async function creditEmployeeBalance(req: Request, res: Response, next: NextFunction) {
    const amountCents = req.body?.amountCents;
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
        return next(badRequest("amountCents doit être un entier positif"));
    }
    const motif = typeof req.body?.motif === "string" ? req.body.motif : undefined;
    try {
        const result = await creditEmployee(
            req.params.id as string,
            amountCents,
            req.session.userId!,
            motif,
            req.ip,
        );
        res.status(201).json(result);
    } catch (err) {
        if (err instanceof TransactionEmployeeNotFoundError) {
            return next(notFound("Aucun salarié trouvé"));
        }
        if (err instanceof EmployeeNotApprovedError) {
            return next(unprocessable("Le rattachement de ce salarié n'est pas encore approuvé"));
        }
        next(err);
    }
}

export async function getUsers(req: Request, res: Response, next: NextFunction) {
    try {
        const role = req.query.role;
        if (role !== undefined && role !== "employee" && role !== "partner" && role !== "employer") {
            throw badRequest("role doit être employee, partner ou employer");
        }
        const status = req.query.status;
        if (status !== undefined && status !== "active" && status !== "suspended") {
            throw badRequest("status doit être active ou suspended");
        }

        const { page } = pageParams(req.query);
        const params: PageParams = { page, limit: USERS_PAGE_SIZE, offset: (page - 1) * USERS_PAGE_SIZE };
        const { data, total, counts } = await listUsers(
            {
                ...(typeof req.query.q === "string" ? { q: req.query.q } : {}),
                ...(role !== undefined ? { role } : {}),
                ...(status !== undefined ? { status } : {}),
            },
            params,
        );
        res.json({ ...paginate(data, total, params), counts });
    } catch (err) {
        next(err);
    }
}

async function changeStatus(
    req: Request,
    res: Response,
    next: NextFunction,
    status: AdminAccountStatus,
) {
    try {
        const motif = typeof req.body?.motif === "string" ? req.body.motif : undefined;
        if (status === "suspended" && (!motif || motif.trim() === "")) {
            throw unprocessable("motif est requis");
        }

        const result = await setUserStatus(req.params.id as string, status, req.session.userId!, motif, req.ip);
        res.json(result);
    } catch (err) {
        if (err instanceof UserNotFoundError) return next(notFound("Utilisateur introuvable"));
        if (err instanceof AlreadyInStatusError) {
            return next(conflict(status === "suspended" ? "Compte déjà suspendu" : "Compte déjà actif"));
        }
        next(err);
    }
}

export function suspendUser(req: Request, res: Response, next: NextFunction) {
    return changeStatus(req, res, next, "suspended");
}

export function reactivateUser(req: Request, res: Response, next: NextFunction) {
    return changeStatus(req, res, next, "active");
}

export async function deleteUser(req: Request, res: Response, next: NextFunction) {
    const id = req.params.id as string;
    if (!UUID_RE.test(id)) {
        return next(badRequest("id doit être un identifiant valide"));
    }
    try {
        res.json(await deleteUserAccount(id, req.session.userId!, "admin", req.ip));
    } catch (err) {
        if (err instanceof UserNotFoundError) return next(notFound("Utilisateur introuvable"));
        if (err instanceof CannotDeleteAdminError) {
            return next(conflict("Impossible de supprimer un compte administrateur depuis cet écran"));
        }
        if (err instanceof UserHasTransactionsError) {
            return next(conflict("Ce compte a un historique de transactions : suspendez-le plutôt que de le supprimer"));
        }
        if (pgErrorCode(err) === "23503") {
            return next(conflict("Ce compte a des données liées et ne peut pas être supprimé"));
        }
        next(err);
    }
}
