// Espace partenaire : fiche établissement (getMe) et encaissement (cashout,
// consomme un QR salarié à usage unique).

import type { NextFunction, Request, Response } from "express";
import { badRequest, conflict, notFound, unprocessable } from "../lib/http-error";
import { getPartnerProfile } from "../services/partner.service";
import { InvalidQrError } from "../services/qr.service";
import {
    chargeEmployeeByQr,
    EmployeeNotApprovedError,
    EmployeeNotFoundError,
    InsufficientBalanceError,
    PartnerNotApprovedError,
    QrAlreadyUsedError,
} from "../services/transaction.service";

export async function getMe(req: Request, res: Response) {
    const profile = await getPartnerProfile(req.session.userId!);
    if (!profile) {
        return res.status(404).json({ error: "Fiche partenaire introuvable" });
    }
    res.json(profile);
}

export async function cashout(req: Request, res: Response, next: NextFunction) {
    const qrToken = req.body?.qrToken;
    const amountCents = req.body?.amountCents;
    if (typeof qrToken !== "string" || qrToken.trim() === "") {
        return next(badRequest("qrToken est requis"));
    }
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
        return next(badRequest("amountCents doit être un entier positif"));
    }

    try {
        const result = await chargeEmployeeByQr(req.session.userId!, qrToken, amountCents);
        res.status(201).json(result);
    } catch (err) {
        if (err instanceof InvalidQrError) return next(badRequest("QR invalide ou expiré"));
        if (err instanceof QrAlreadyUsedError) return next(conflict("Ce QR a déjà été utilisé"));
        if (err instanceof EmployeeNotFoundError) return next(notFound("Salarié introuvable"));
        if (err instanceof EmployeeNotApprovedError) {
            return next(unprocessable("Le rattachement de ce salarié n'est pas encore approuvé"));
        }
        if (err instanceof PartnerNotApprovedError) {
            return next(unprocessable("Votre agrément partenaire n'est pas encore approuvé"));
        }
        if (err instanceof InsufficientBalanceError) return next(unprocessable("Solde insuffisant"));
        next(err);
    }
}
