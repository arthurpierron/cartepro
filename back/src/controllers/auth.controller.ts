// Inscription, connexion, session. Un salarié non approuvé par l'admin ne
// peut pas se connecter (cf. login) même si son compte est actif.

import type { NextFunction, Request, Response } from "express";
import { verifyPassword } from "../services/password";
import {
    CompanyNotFoundError,
    findUserByEmail,
    findUserById,
    registerEmployee,
    registerPartner,
} from "../services/auth.service";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIREN_RE = /^\d{9}$/;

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

export async function register(req: Request, res: Response) {
    const body = req.body ?? {};
    const { email, password, role } = body;

    if (typeof email !== "string" || !EMAIL_RE.test(email)) {
        return res.status(400).json({ error: "Email invalide" });
    }
    if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({ error: "Le mot de passe doit contenir au moins 8 caractères" });
    }

    try {
        if (role === "employee") {
            const required = ["firstName", "lastName"];
            for (const field of required) {
                if (typeof body[field] !== "string" || body[field].trim() === "") {
                    return res.status(400).json({ error: `${field} est requis` });
                }
            }
            if (typeof body.companySiren !== "string" || !SIREN_RE.test(body.companySiren)) {
                return res.status(400).json({ error: "companySiren doit contenir exactement 9 chiffres" });
            }
            const user = await registerEmployee({
                email,
                password,
                firstName: body.firstName,
                lastName: body.lastName,
                companySiren: body.companySiren,
            });
            return res.status(201).json(await findUserById(user.id));
        }

        if (role === "partner") {
            const required = ["companyName", "companyDescription", "companyLocation", "siren", "socialPurpose"];
            for (const field of required) {
                if (typeof body[field] !== "string" || body[field].trim() === "") {
                    return res.status(400).json({ error: `${field} est requis` });
                }
            }
            if (!SIREN_RE.test(body.siren)) {
                return res.status(400).json({ error: "siren doit contenir exactement 9 chiffres" });
            }
            const user = await registerPartner({
                email,
                password,
                companyName: body.companyName,
                companyTag: typeof body.companyTag === "string" ? body.companyTag : undefined,
                companyDescription: body.companyDescription,
                companyLocation: body.companyLocation,
                siren: body.siren,
                socialPurpose: body.socialPurpose,
            });
            return res.status(201).json(await findUserById(user.id));
        }

        return res.status(400).json({ error: "role doit être 'employee' ou 'partner'" });
    } catch (err) {
        if (isUniqueViolation(err)) {
            if (pgConstraint(err) === "partners_siren_key") {
                return res.status(409).json({ error: "Un partenaire existe déjà avec ce SIREN" });
            }
            return res.status(409).json({ error: "Un compte existe déjà avec cet email" });
        }
        if (err instanceof CompanyNotFoundError || isForeignKeyViolation(err)) {
            return res.status(400).json({ error: "Aucune entreprise trouvée pour ce SIREN" });
        }
        throw err;
    }
}

export async function login(req: Request, res: Response, next: NextFunction) {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string") {
        return res.status(400).json({ error: "email et password sont requis" });
    }

    const user = await findUserByEmail(email);
    if (!user || !(await verifyPassword(user.passwordHash, password))) {
        return res.status(401).json({ error: "Email ou mot de passe invalide" });
    }

    if (user.status !== "active") {
        return res.status(403).json({ error: "Compte suspendu" });
    }

    if (user.role === "employee") {
        const profile = await findUserById(user.id);
        if (profile?.employee && profile.employee.status !== "approved") {
            return res.status(403).json({
                error: "Votre rattachement à l'entreprise n'a pas encore été validé par un administrateur",
            });
        }
    }

    req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.userId = user.id;
        req.session.role = user.role;
        res.json({ id: user.id, email: user.email, role: user.role, status: user.status });
    });
}

export function logout(req: Request, res: Response, next: NextFunction) {
    req.session.destroy((err) => {
        if (err) return next(err);
        res.clearCookie("connect.sid");
        res.status(204).end();
    });
}

export async function me(req: Request, res: Response) {
    if (!req.session.userId) {
        return res.status(401).json({ error: "Non authentifié" });
    }
    const user = await findUserById(req.session.userId);
    if (!user) {
        return res.status(401).json({ error: "Non authentifié" });
    }
    res.json(user);
}
