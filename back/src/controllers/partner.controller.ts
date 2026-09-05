import type { Request, Response } from "express";
import { findPartnerBySiren } from "../services/auth.service";
import {
    EmployeeNotFoundError,
    getPartnerProfile,
    listPartnerEmployees,
    setEmployeeApproval,
} from "../services/partner.service";

const VALID_STATUSES = ["pending", "approved", "rejected"];
const SIREN_RE = /^\d{9}$/;

/** Public — utilisé par le front pendant la saisie, avant l'inscription du salarié. */
export async function lookupBySiren(req: Request, res: Response) {
    const siren = req.query.siren;
    if (typeof siren !== "string" || !SIREN_RE.test(siren)) {
        return res.status(400).json({ error: "siren doit contenir exactement 9 chiffres" });
    }
    const partner = await findPartnerBySiren(siren);
    if (!partner) {
        return res.status(404).json({ error: "Aucun partenaire trouvé pour ce SIREN" });
    }
    res.json(partner);
}

export async function getMe(req: Request, res: Response) {
    const profile = await getPartnerProfile(req.session.userId!);
    if (!profile) {
        return res.status(404).json({ error: "Fiche partenaire introuvable" });
    }
    res.json(profile);
}

export async function listEmployees(req: Request, res: Response) {
    const status = req.query.status;
    if (status !== undefined && !VALID_STATUSES.includes(status as string)) {
        return res.status(400).json({ error: "status doit être pending, approved ou rejected" });
    }
    const employees = await listPartnerEmployees(
        req.session.userId!,
        status as "pending" | "approved" | "rejected" | undefined,
    );
    res.json(employees);
}

async function decide(req: Request, res: Response, decision: "approved" | "rejected") {
    try {
        await setEmployeeApproval(req.session.userId!, req.params.id as string, decision);
        res.status(204).end();
    } catch (err) {
        if (err instanceof EmployeeNotFoundError) {
            return res.status(404).json({ error: "Aucun salarié trouvé pour ce partenaire" });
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
