import type { Request, Response } from "express";
import { generateEmployeeQr } from "../services/qr.service";

export async function generateQrCode(req: Request, res: Response) {
    const employeeId = req.session.userId!;
    const qr = await generateEmployeeQr(employeeId);
    res.json(qr);
}
