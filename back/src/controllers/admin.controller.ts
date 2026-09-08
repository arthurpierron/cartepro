// Entreprises, rattachement salarié↔entreprise (approbation) et comptes
// (suspension/réactivation). Le circuit d'agrément partenaire vit à part.

import type { NextFunction, Request, Response } from "express";
import { pageParams, paginate, type PageParams } from "../lib/pagination";
import { badRequest, conflict, notFound, unprocessable } from "../lib/http-error";
import {
    AlreadyInStatusError,
    COMPANY_EMPLOYEES_PAGE_SIZE,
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
    UserNotFoundError,
    USERS_PAGE_SIZE,
    type AdminAccountStatus,
} from "../services/admin.service";
import { createCompany, listCompanies } from "../services/company.service";
import {
    creditEmployee,
    EmployeeNotApprovedError,
    EmployeeNotFoundError as TransactionEmployeeNotFoundError,
    getAdminTransactionStats,
    type StatsPeriod,
} from "../services/transaction.service";

const SIREN_RE = /^\d{9}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_STATUSES = ["pending", "approved", "rejected"];
const VALID_PERIODS = ["mois", "trimestre", "annee"];

function pgErrorCode(err: unknown): string | undefined {
    return typeof err === "object" && err !== null && "code" in err ? (err as { code: string }).code : undefined;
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
    const periode = req.query.periode;
    if (typeof periode !== "string" || !VALID_PERIODS.includes(periode)) {
        return next(badRequest("periode doit être mois, trimestre ou annee"));
    }
    try {
        const [txStats, counts] = await Promise.all([
            getAdminTransactionStats(periode as StatsPeriod),
            getNetworkCounts(),
        ]);
        res.json({ ...txStats, ...counts });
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
        if (role !== undefined && role !== "employee" && role !== "partner") {
            throw badRequest("role doit être employee ou partner");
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
