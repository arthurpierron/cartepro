import type { NextFunction, Request, Response } from "express";
import { CATALOG_PAGE_SIZE, listCatalog, listCategories } from "../services/catalog.service";
import { pageParams, paginate, type PageParams } from "../lib/pagination";

export async function getCategories(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await listCategories());
    } catch (err) {
        next(err);
    }
}

export async function getCatalog(req: Request, res: Response, next: NextFunction) {
    try {
        const { page } = pageParams(req.query);
        const params: PageParams = { page, limit: CATALOG_PAGE_SIZE, offset: (page - 1) * CATALOG_PAGE_SIZE };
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
