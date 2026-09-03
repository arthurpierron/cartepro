import type { NextFunction, Request, Response } from "express";
import { findUserById, type UserRole } from "../services/auth.service";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
    if (!req.session.userId) {
        return res.status(401).json({ error: "Non authentifié" });
    }
    next();
}

export async function checkAccountActive(req: Request, res: Response, next: NextFunction) {
    const userId = req.session.userId;
    if (!userId) {
        return res.status(401).json({ error: "Non authentifié" });
    }

    try {
        const user = await findUserById(userId);
        if (!user) {
            req.session.destroy(() => {});
            return res.status(401).json({ error: "Non authentifié" });
        }
        if (user.status !== "active") {
            req.session.destroy(() => {});
            return res.status(403).json({ error: "Compte suspendu" });
        }
        req.session.role = user.role;
        next();
    } catch (err) {
        next(err);
    }
}

export function requireRole(...roles: UserRole[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.session.role || !roles.includes(req.session.role)) {
            return res.status(403).json({ error: "Accès refusé" });
        }
        next();
    };
}

export function authenticated(...roles: UserRole[]) {
    return roles.length > 0
        ? [requireAuth, checkAccountActive, requireRole(...roles)]
        : [requireAuth, checkAccountActive];
}
