import type { NextFunction, Request, Response } from "express";
import { listCategories } from "../services/catalog.service";

export async function getCategories(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await listCategories());
    } catch (err) {
        next(err);
    }
}
