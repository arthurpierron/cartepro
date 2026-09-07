import type { Request, Response } from "express";
import { getPartnerProfile } from "../services/partner.service";

export async function getMe(req: Request, res: Response) {
    const profile = await getPartnerProfile(req.session.userId!);
    if (!profile) {
        return res.status(404).json({ error: "Fiche partenaire introuvable" });
    }
    res.json(profile);
}
