import type { NextFunction, Request, Response } from "express";
import { pageParams, paginate } from "../lib/pagination";
import { badRequest, conflict, notFound, unprocessable } from "../lib/http-error";
import {
    AlreadyDecidedError,
    decidePartnerRequest,
    getPartnerRequest,
    listPartnerRequests,
    PartnerRequestNotFoundError,
    type PartnerRequestStatus,
} from "../services/agreement.service";

export async function getPartnerRequests(req: Request, res: Response, next: NextFunction) {
    try {
        const status = req.query.status;
        if (status !== undefined && status !== "pending" && status !== "approved" && status !== "rejected") {
            throw badRequest("status doit être pending, approved ou rejected");
        }

        const params = pageParams(req.query);
        const { data, total, counts } = await listPartnerRequests({ status }, params);
        res.json({ ...paginate(data, total, params), counts });
    } catch (err) {
        next(err);
    }
}

export async function getPartnerRequestDetail(req: Request, res: Response, next: NextFunction) {
    try {
        const request = await getPartnerRequest(req.params.id as string);
        if (!request) {
            throw notFound("Dossier partenaire introuvable");
        }
        res.json(request);
    } catch (err) {
        next(err);
    }
}

async function decide(
    req: Request,
    res: Response,
    next: NextFunction,
    decision: Exclude<PartnerRequestStatus, "pending">,
) {
    try {
        const motif = typeof req.body?.motif === "string" ? req.body.motif : undefined;
        if (decision === "rejected" && (!motif || motif.trim() === "")) {
            throw unprocessable("motif est requis");
        }

        const result = await decidePartnerRequest(
            req.params.id as string,
            decision,
            req.session.userId!,
            motif,
        );
        res.json(result);
    } catch (err) {
        if (err instanceof PartnerRequestNotFoundError) return next(notFound("Dossier partenaire introuvable"));
        if (err instanceof AlreadyDecidedError) return next(conflict("Ce dossier a déjà été traité"));
        next(err);
    }
}

export function approvePartnerRequest(req: Request, res: Response, next: NextFunction) {
    return decide(req, res, next, "approved");
}

export function rejectPartnerRequest(req: Request, res: Response, next: NextFunction) {
    return decide(req, res, next, "rejected");
}
