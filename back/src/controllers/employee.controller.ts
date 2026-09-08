// Espace salarié : QR de paiement, solde et historique (sur soi-même).
// getBalanceById est le seul accès par id, réservé à l'admin (contrat V1.0).

import type { NextFunction, Request, Response } from "express";
import { generateEmployeeQr } from "../services/qr.service";
import {
    EmployeeNotFoundError,
    getEmployeeBalance,
    getEmployeeBalanceById,
    listEmployeeTransactions,
} from "../services/transaction.service";
import { updateEmployeeProfile } from "../services/admin.service";
import { pageParams, paginate } from "../lib/pagination";
import { badRequest, conflict, notFound } from "../lib/http-error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function generateQrCode(req: Request, res: Response) {
    const employeeId = req.session.userId!;
    const qr = await generateEmployeeQr(employeeId);
    res.json(qr);
}

export async function getBalance(req: Request, res: Response, next: NextFunction) {
    try {
        const balanceCents = await getEmployeeBalance(req.session.userId!);
        res.json({ balanceCents });
    } catch (err) {
        next(err);
    }
}

export async function getBalanceById(req: Request, res: Response, next: NextFunction) {
    try {
        const balanceCents = await getEmployeeBalanceById(req.params.id as string);
        res.json({ balanceCents });
    } catch (err) {
        if (err instanceof EmployeeNotFoundError) {
            return next(notFound("Salarié introuvable"));
        }
        next(err);
    }
}

export async function getTransactions(req: Request, res: Response, next: NextFunction) {
    try {
        const params = pageParams(req.query);
        const { data, total } = await listEmployeeTransactions(req.session.userId!, params);
        res.json(paginate(data, total, params));
    } catch (err) {
        next(err);
    }
}

/** Auto-édition salarié : seul l'email (identifiant de connexion) est
 * modifiable ici — prénom/nom/employeur restent du ressort de l'admin, cf.
 * updateEmployeeProfile / PATCH /admin/employees/:id. */
export async function updateMe(req: Request, res: Response, next: NextFunction) {
    const body = req.body ?? {};
    if (typeof body.email !== "string" || !EMAIL_RE.test(body.email)) {
        return next(badRequest("email invalide"));
    }

    try {
        const profile = await updateEmployeeProfile(
            req.session.userId!,
            { email: body.email },
            { actorId: req.session.userId!, actorRole: "employee" },
            req.ip,
        );
        res.json(profile);
    } catch (err) {
        if (typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "23505") {
            return next(conflict("Un compte existe déjà avec cet email"));
        }
        next(err);
    }
}
