import type { Response } from "express";

// Erreur HTTP métier : { error: message } + code. Sérialisée par le handler central.

export class HttpError extends Error {
    constructor(
        readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "HttpError";
    }
}

export const badRequest = (message: string) => new HttpError(400, message);
export const unauthorized = (message = "Non authentifié") => new HttpError(401, message);
export const forbidden = (message = "Accès refusé") => new HttpError(403, message);
export const notFound = (message = "Introuvable") => new HttpError(404, message);
export const conflict = (message: string) => new HttpError(409, message);
export const unprocessable = (message: string) => new HttpError(422, message);

/** À brancher dans le handler d'erreurs d'Express. */
export function sendError(err: unknown, res: Response): void {
    if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message });
        return;
    }
    console.error(err);
    res.status(500).json({ error: "Erreur interne" });
}
