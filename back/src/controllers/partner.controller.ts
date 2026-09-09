// Espace partenaire : fiche établissement (getMe) et encaissement (cashout,
// consomme un QR salarié à usage unique — ou son code à 8 chiffres en mode
// dégradé, cf. qr.service.ts).

import type { NextFunction, Request, Response } from "express";
import { badRequest, conflict, notFound, unprocessable } from "../lib/http-error";
import { toCsv } from "../lib/csv";
import { pageParams, paginate, type PageParams } from "../lib/pagination";
import { getPartnerProfile, updatePartnerProfile } from "../services/partner.service";
import { deleteUserAccount, UserHasTransactionsError } from "../services/admin.service";
import { InvalidQrError } from "../services/qr.service";
import { PARTNER_CATEGORIES } from "../services/catalog.service";
import {
    chargeEmployeeByCode,
    chargeEmployeeByQr,
    EmployeeNotApprovedError,
    EmployeeNotFoundError,
    getTransactionStats,
    InsufficientBalanceError,
    listPartnerTransactionHistory,
    listPartnerTransactions,
    PartnerNotApprovedError,
    PARTNER_TRANSACTIONS_PAGE_SIZE,
    QrAlreadyUsedError,
    type StatsPeriod,
} from "../services/transaction.service";

const CODE_RE = /^\d{8}$/;
const VALID_PERIODS = ["month", "quarter", "year"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Doit rester synchronisé avec le type french_region (init.sql) — même
// liste que auth.controller.ts (dupliquée volontairement, cf. ce fichier-là).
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

export async function getMe(req: Request, res: Response) {
    const profile = await getPartnerProfile(req.session.userId!);
    if (!profile) {
        return res.status(404).json({ error: "Fiche partenaire introuvable" });
    }
    res.json(profile);
}

/** Tout est modifiable sauf siren et objet social (fixés une fois le
 * dossier créé) — cf. updatePartnerProfile. */
export async function updateMe(req: Request, res: Response, next: NextFunction) {
    const body = req.body ?? {};
    if ("siren" in body || "socialPurpose" in body) {
        return next(badRequest("siren et socialPurpose ne sont pas modifiables"));
    }

    const updates: {
        email?: string;
        companyName?: string;
        companyTag?: string;
        companyDescription?: string;
        location?: string;
        category?: string;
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

    if (Object.keys(updates).length === 0) {
        return next(badRequest("au moins un champ à modifier est requis"));
    }

    try {
        const profile = await updatePartnerProfile(
            req.session.userId!,
            updates,
            { actorId: req.session.userId!, actorRole: "partner" },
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

/** Auto-suppression : mêmes garde-fous que la suppression admin
 * (deleteUserAccount, admin.service.ts), suivie de la destruction de la
 * session (même geste que logout, auth.controller.ts) puisque le compte
 * connecté vient de disparaître. */
export async function deleteMe(req: Request, res: Response, next: NextFunction) {
    const id = req.session.userId!;
    try {
        const result = await deleteUserAccount(id, id, "partner", req.ip);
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

/** Date fixe DD/MM/YYYY (UTC) — jamais dépendante du fuseau du serveur qui exporte. */
function formatDate(value: string): string {
    const d = new Date(value);
    const day = String(d.getUTCDate()).padStart(2, "0");
    const month = String(d.getUTCMonth() + 1).padStart(2, "0");
    return `${day}/${month}/${d.getUTCFullYear()}`;
}

function formatEuros(amountCents: number): string {
    return (amountCents / 100).toFixed(2).replace(".", ",");
}

/** Historique consulté depuis l'espace partenaire : encaissements réussis
 * et refusés (etat), là où transactions.csv (comptable) ne garde que les
 * encaissements réussis — cf. listPartnerTransactionHistory. */
export async function getTransactionHistory(req: Request, res: Response, next: NextFunction) {
    try {
        const { page } = pageParams(req.query);
        const params: PageParams = {
            page,
            limit: PARTNER_TRANSACTIONS_PAGE_SIZE,
            offset: (page - 1) * PARTNER_TRANSACTIONS_PAGE_SIZE,
        };
        const { data, total } = await listPartnerTransactionHistory(req.session.userId!, params);
        res.json(paginate(data, total, params));
    } catch (err) {
        next(err);
    }
}

/** Chiffres clés pour ce partenaire uniquement (montant encaissé + nombre
 * d'encaissements sur la période calendaire en cours) — cf. getTransactionStats. */
export async function getStats(req: Request, res: Response, next: NextFunction) {
    const period = req.query.period;
    if (typeof period !== "string" || !VALID_PERIODS.includes(period)) {
        return next(badRequest("period doit être month, quarter ou year"));
    }
    try {
        res.json(await getTransactionStats(req.session.userId!, period as StatsPeriod));
    } catch (err) {
        next(err);
    }
}

export async function exportTransactionsCsv(req: Request, res: Response, next: NextFunction) {
    try {
        const transactions = await listPartnerTransactions(req.session.userId!);
        const csv = toCsv(
            ["Reference", "Date", "Employee", "Amount (€)"],
            transactions.map((t) => [t.id, formatDate(t.createdAt), t.employeeName, formatEuros(t.amountCents)]),
        );
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", 'attachment; filename="transactions.csv"');
        res.send(csv);
    } catch (err) {
        next(err);
    }
}

export async function cashout(req: Request, res: Response, next: NextFunction) {
    const qrToken = req.body?.qrToken;
    const code = req.body?.code;
    const amountCents = req.body?.amountCents;

    const hasToken = typeof qrToken === "string" && qrToken.trim() !== "";
    const hasCode = typeof code === "string" && code.trim() !== "";
    if (hasToken === hasCode) {
        return next(badRequest("fournir soit qrToken (scan), soit code (saisie manuelle) — pas les deux"));
    }
    if (hasCode && !CODE_RE.test(code)) {
        return next(badRequest("code doit contenir exactement 8 chiffres"));
    }
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
        return next(badRequest("amountCents doit être un entier positif"));
    }

    try {
        const result = hasToken
            ? await chargeEmployeeByQr(req.session.userId!, qrToken, amountCents, req.ip)
            : await chargeEmployeeByCode(req.session.userId!, code, amountCents, req.ip);
        res.status(201).json(result);
    } catch (err) {
        if (err instanceof InvalidQrError) return next(badRequest(err.message));
        if (err instanceof QrAlreadyUsedError) {
            return next(conflict(hasToken ? "Ce QR a déjà été utilisé" : "Ce code a déjà été utilisé"));
        }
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
