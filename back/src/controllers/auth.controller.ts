// Inscription, connexion, session. Un salarié non approuvé par l'admin ne
// peut pas se connecter (cf. login) même si son compte est actif.

import type { NextFunction, Request, Response } from "express";
import { verifyPassword } from "../services/password";
import {
    CompanyNotFoundError,
    CompanySuspendedError,
    findUserByEmail,
    findUserById,
    registerEmployee,
    registerPartner,
} from "../services/auth.service";
import { PARTNER_CATEGORIES } from "../services/catalog.service";
import { badRequest, conflict, forbidden, unauthorized } from "../lib/http-error";
import { recordAuditLog } from "../lib/audit-log";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIREN_RE = /^\d{9}$/;
// Doit rester synchronisé avec le type french_region (init.sql).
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

function isUniqueViolation(err: unknown): boolean {
    return pgErrorCode(err) === "23505";
}

function isForeignKeyViolation(err: unknown): boolean {
    return pgErrorCode(err) === "23503";
}

export async function register(req: Request, res: Response, next: NextFunction) {
    const body = req.body ?? {};
    const { email, password, role } = body;

    if (typeof email !== "string" || !EMAIL_RE.test(email)) {
        return next(badRequest("Email invalide"));
    }
    if (typeof password !== "string" || password.length < 8) {
        return next(badRequest("Le mot de passe doit contenir au moins 8 caractères"));
    }

    try {
        if (role === "employee") {
            const required = ["firstName", "lastName"];
            for (const field of required) {
                if (typeof body[field] !== "string" || body[field].trim() === "") {
                    return next(badRequest(`${field} est requis`));
                }
            }
            if (typeof body.companySiren !== "string" || !SIREN_RE.test(body.companySiren)) {
                return next(badRequest("companySiren doit contenir exactement 9 chiffres"));
            }
            const user = await registerEmployee(
                {
                    email,
                    password,
                    firstName: body.firstName,
                    lastName: body.lastName,
                    companySiren: body.companySiren,
                },
                req.ip,
            );
            return res.status(201).json(await findUserById(user.id));
        }

        if (role === "partner") {
            const required = ["companyName", "companyDescription", "location", "siren", "socialPurpose"];
            for (const field of required) {
                if (typeof body[field] !== "string" || body[field].trim() === "") {
                    return next(badRequest(`${field} est requis`));
                }
            }
            if (!SIREN_RE.test(body.siren)) {
                return next(badRequest("siren doit contenir exactement 9 chiffres"));
            }
            if (!FRENCH_REGIONS.includes(body.location)) {
                return next(badRequest("location doit être une région française valide"));
            }
            if (!PARTNER_CATEGORIES.includes(body.category)) {
                return next(badRequest("category doit être une catégorie valide"));
            }
            const user = await registerPartner(
                {
                    email,
                    password,
                    companyName: body.companyName,
                    companyTag: typeof body.companyTag === "string" ? body.companyTag : undefined,
                    category: body.category,
                    companyDescription: body.companyDescription,
                    location: body.location,
                    siren: body.siren,
                    socialPurpose: body.socialPurpose,
                },
                req.ip,
            );
            return res.status(201).json(await findUserById(user.id));
        }

        return next(badRequest("role doit être 'employee' ou 'partner'"));
    } catch (err) {
        if (isUniqueViolation(err)) {
            if (pgConstraint(err) === "partners_siren_key") {
                return next(conflict("Un partenaire existe déjà avec ce SIREN"));
            }
            return next(conflict("Un compte existe déjà avec cet email"));
        }
        if (err instanceof CompanyNotFoundError || isForeignKeyViolation(err)) {
            return next(badRequest("Aucune entreprise trouvée pour ce SIREN"));
        }
        if (err instanceof CompanySuspendedError) {
            return next(conflict("Cet employeur est temporairement suspendu, contactez votre administrateur"));
        }
        next(err);
    }
}

export async function login(req: Request, res: Response, next: NextFunction) {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string") {
        return next(badRequest("email et password sont requis"));
    }

    try {
        const user = await findUserByEmail(email);
        if (!user || !(await verifyPassword(user.passwordHash, password))) {
            await recordAuditLog({
                ...(user ? { actorId: user.id, actorRole: user.role } : {}),
                action: "login.failed",
                targetType: "user",
                ...(user ? { targetId: user.id } : {}),
                payload: { email, reason: "invalid-credentials" },
                ...(req.ip !== undefined ? { ip: req.ip } : {}),
            });
            return next(unauthorized("Email ou mot de passe invalide"));
        }

        if (user.status !== "active") {
            await recordAuditLog({
                actorId: user.id,
                actorRole: user.role,
                action: "login.failed",
                targetType: "user",
                targetId: user.id,
                payload: { email, reason: "account-suspended" },
                ...(req.ip !== undefined ? { ip: req.ip } : {}),
            });
            return next(forbidden("Compte suspendu"));
        }

        if (user.role === "employee") {
            const profile = await findUserById(user.id);
            if (profile?.employee && profile.employee.status !== "approved") {
                await recordAuditLog({
                    actorId: user.id,
                    actorRole: user.role,
                    action: "login.failed",
                    targetType: "user",
                    targetId: user.id,
                    payload: { email, reason: "employee-not-approved" },
                    ...(req.ip !== undefined ? { ip: req.ip } : {}),
                });
                return next(
                    forbidden("Votre rattachement à l'entreprise n'a pas encore été validé par un administrateur"),
                );
            }
        }

        req.session.regenerate((err) => {
            if (err) return next(err);
            req.session.userId = user.id;
            req.session.role = user.role;
            res.json({ id: user.id, email: user.email, role: user.role, status: user.status });
        });
    } catch (err) {
        next(err);
    }
}

export function logout(req: Request, res: Response, next: NextFunction) {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie("connect.sid");
        res.status(204).end();
    });
}

export async function me(req: Request, res: Response, next: NextFunction) {
    if (!req.session.userId) {
        return next(unauthorized("Non authentifié"));
    }
    try {
        const user = await findUserById(req.session.userId);
        if (!user) {
            return next(unauthorized("Non authentifié"));
        }
        res.json(user);
    } catch (err) {
        next(err);
    }
}
