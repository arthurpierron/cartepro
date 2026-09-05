import type { NextFunction, Request, Response } from "express";
import { pageParams, paginate } from "../lib/pagination";
import { badRequest, conflict, notFound, unprocessable } from "../lib/http-error";
import {
    AlreadyInStatusError,
    listUsers,
    setUserStatus,
    UserNotFoundError,
    type AdminAccountStatus,
} from "../services/admin.service";

export async function getUsers(req: Request, res: Response, next: NextFunction) {
    try {
        const role = req.query.role;
        if (role !== undefined && role !== "employee" && role !== "partner") {
            throw badRequest("role doit être employee ou partner");
        }
        const status = req.query.status;
        if (status !== undefined && status !== "active" && status !== "suspended") {
            throw badRequest("status doit être active ou suspended");
        }

        const params = pageParams(req.query);
        const { data, total, counts } = await listUsers(
            { q: typeof req.query.q === "string" ? req.query.q : undefined, role, status },
            params,
        );
        res.json({ ...paginate(data, total, params), counts });
    } catch (err) {
        next(err);
    }
}

async function changeStatus(
    req: Request,
    res: Response,
    next: NextFunction,
    status: AdminAccountStatus,
) {
    try {
        const motif = typeof req.body?.motif === "string" ? req.body.motif : undefined;
        if (status === "suspended" && (!motif || motif.trim() === "")) {
            throw unprocessable("motif est requis");
        }

        const result = await setUserStatus(req.params.id as string, status, req.session.userId!, motif);
        res.json(result);
    } catch (err) {
        if (err instanceof UserNotFoundError) return next(notFound("Utilisateur introuvable"));
        if (err instanceof AlreadyInStatusError) {
            return next(conflict(status === "suspended" ? "Compte déjà suspendu" : "Compte déjà actif"));
        }
        next(err);
    }
}

export function suspendUser(req: Request, res: Response, next: NextFunction) {
    return changeStatus(req, res, next, "suspended");
}

export function reactivateUser(req: Request, res: Response, next: NextFunction) {
    return changeStatus(req, res, next, "active");
}
