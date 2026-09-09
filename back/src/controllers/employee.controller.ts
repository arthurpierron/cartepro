// Espace salarié : QR de paiement, solde et historique (sur soi-même).
// getBalanceById est le seul accès par id, réservé à l'admin (contrat V1.0).

import type { NextFunction, Request, Response } from "express";
import { generateEmployeeQr } from "../services/qr.service";
import { updateEmployeeEmail } from "../services/auth.service";
import { deleteUserAccount, UserHasTransactionsError } from "../services/admin.service";
import {
    EmployeeNotFoundError,
    getEmployeeBalance,
    getEmployeeBalanceById,
    listEmployeeTransactions,
} from "../services/transaction.service";
import { pageParams, paginate } from "../lib/pagination";
import { badRequest, conflict, notFound } from "../lib/http-error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function pgErrorCode(err: unknown): string | undefined {
    return typeof err === "object" && err !== null && "code" in err ? (err as { code: string }).code : undefined;
}

export async function generateQrCode(req: Request, res: Response) {
    const employeeId = req.session.userId!;
    const qr = await generateEmployeeQr(employeeId);
    res.json(qr);
}

/** Seul l'email est modifiable par le salarié lui-même — cf.
 * updateEmployeeEmail (nom/prénom/entreprise restent côté admin). */
export async function updateMe(req: Request, res: Response, next: NextFunction) {
    const body = req.body ?? {};
    if ("firstName" in body || "lastName" in body || "employerId" in body) {
        return next(badRequest("seul l'email est modifiable"));
    }
    if (typeof body.email !== "string" || !EMAIL_RE.test(body.email)) {
        return next(badRequest("email invalide"));
    }
    try {
        const user = await updateEmployeeEmail(req.session.userId!, body.email, req.ip);
        res.json(user);
    } catch (err) {
        if (pgErrorCode(err) === "23505") {
            return next(conflict("Un compte existe déjà avec cet email"));
        }
        next(err);
    }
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

/** Auto-suppression : mêmes garde-fous que la suppression admin
 * (deleteUserAccount, admin.service.ts), suivie de la destruction de la
 * session (même geste que logout, auth.controller.ts) puisque le compte
 * connecté vient de disparaître. */
export async function deleteMe(req: Request, res: Response, next: NextFunction) {
    const id = req.session.userId!;
    try {
        const result = await deleteUserAccount(id, id, "employee", req.ip);
        req.session.destroy((err) => {
            if (err) return next(err);
            res.clearCookie("connect.sid");
            res.json(result);
        });
    } catch (err) {
        if (err instanceof UserHasTransactionsError) {
            return next(conflict("Votre compte a un historique de transactions et ne peut pas être supprimé : contactez l'administration"));
        }
        next(err);
    }
}

