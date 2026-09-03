import { randomUUID } from "node:crypto";
import "dotenv/config";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";

export const QR_TTL_SECONDS = 5 * 60;

export interface QrPayload {
    employeeId: string;
    jti: string;
}

export interface GeneratedQr {
    token: string;
    jti: string;
    expiresIn: number;
    qrImage: string;
}

export async function generateEmployeeQr(employeeId: string): Promise<GeneratedQr> {
    const jti = randomUUID();
    const token = jwt.sign({ employeeId }, process.env.QR_SECRET!, {
        algorithm: "HS256",
        expiresIn: QR_TTL_SECONDS,
        jwtid: jti,
    });
    const qrImage = await QRCode.toDataURL(token);
    return { token, jti, expiresIn: QR_TTL_SECONDS, qrImage };
}

export class InvalidQrError extends Error {}

export function verifyEmployeeQr(token: string): QrPayload {
    let decoded: jwt.JwtPayload;
    try {
        decoded = jwt.verify(token, process.env.QR_SECRET!, { algorithms: ["HS256"] }) as jwt.JwtPayload;
    } catch {
        throw new InvalidQrError("QR invalide ou expiré");
    }
    if (typeof decoded.employeeId !== "string" || typeof decoded.jti !== "string") {
        throw new InvalidQrError("QR invalide ou expiré");
    }
    return { employeeId: decoded.employeeId, jti: decoded.jti };
}
