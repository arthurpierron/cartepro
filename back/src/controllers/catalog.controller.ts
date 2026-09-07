import type { NextFunction, Request, Response } from "express";
import { listCatalog, listCategories } from "../services/catalog.service";
import { pageParams, paginate } from "../lib/pagination";

export async function getCategories(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await listCategories());
    } catch (err) {
        next(err);
    }
}

export async function getCatalog(req: Request, res: Response, next: NextFunction) {
    try {
        const params = pageParams(req.query);
        const includeInactive = req.query.includeInactive === "true" && req.session.role === "admin";
        const { data, total } = await listCatalog(
            {
                ...(typeof req.query.secteur === "string" ? { secteur: req.query.secteur } : {}),
                ...(typeof req.query.q === "string" ? { q: req.query.q } : {}),
                includeInactive,
            },
            params,
        );
        res.json(paginate(data, total, params));
    } catch (err) {
        next(err);
    }
}
