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
import { pageParams, paginate } from "../lib/pagination";
import { notFound } from "../lib/http-error";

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
