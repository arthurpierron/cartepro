import type { Request, Response } from "express";
import {
    EmployeeNotFoundError,
    listEmployees as listEmployeesForReview,
    setEmployeeApproval,
} from "../services/admin.service";
import { createCompany } from "../services/company.service";

const SIREN_RE = /^\d{9}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VALID_STATUSES = ["pending", "approved", "rejected"];

function pgErrorCode(err: unknown): string | undefined {
    return typeof err === "object" && err !== null && "code" in err ? (err as { code: string }).code : undefined;
}

export async function postCompany(req: Request, res: Response) {
    const body = req.body ?? {};
    if (typeof body.siren !== "string" || !SIREN_RE.test(body.siren)) {
        return res.status(400).json({ error: "siren doit contenir exactement 9 chiffres" });
    }
    if (typeof body.companyName !== "string" || body.companyName.trim() === "") {
        return res.status(400).json({ error: "companyName est requis" });
    }
    try {
        const company = await createCompany(body.siren, body.companyName);
        res.status(201).json(company);
    } catch (err) {
        if (pgErrorCode(err) === "23505") {
            return res.status(409).json({ error: "Une entreprise existe déjà avec ce SIREN" });
        }
        throw err;
    }
}

export async function listEmployees(req: Request, res: Response) {
    const status = req.query.status;
    if (status !== undefined && !VALID_STATUSES.includes(status as string)) {
        return res.status(400).json({ error: "status doit être pending, approved ou rejected" });
    }
    const companyId = req.query.companyId;
    if (companyId !== undefined && (typeof companyId !== "string" || !UUID_RE.test(companyId))) {
        return res.status(400).json({ error: "companyId doit être un identifiant valide" });
    }
    const filter: { status?: "pending" | "approved" | "rejected"; companyId?: string } = {};
    if (status !== undefined) filter.status = status as "pending" | "approved" | "rejected";
    if (companyId !== undefined) filter.companyId = companyId as string;
    const employees = await listEmployeesForReview(filter);
    res.json(employees);
}

async function decide(req: Request, res: Response, decision: "approved" | "rejected") {
    try {
        await setEmployeeApproval(req.params.id as string, decision);
        res.status(204).end();
    } catch (err) {
        if (err instanceof EmployeeNotFoundError) {
            return res.status(404).json({ error: "Aucun salarié trouvé" });
        }
        throw err;
    }
}

export function approveEmployee(req: Request, res: Response) {
    return decide(req, res, "approved");
}

export function rejectEmployee(req: Request, res: Response) {
    return decide(req, res, "rejected");
}
