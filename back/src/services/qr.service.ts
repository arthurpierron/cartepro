import { randomInt, randomUUID } from "node:crypto";
import "dotenv/config";
import jwt from "jsonwebtoken";
import QRCode from "qrcode";
import { db } from "../config/database";

export const QR_TTL_SECONDS = 5 * 60;
const CODE_LENGTH = 8;

export interface QrPayload {
    employeeId: string;
    jti: string;
}

export interface GeneratedQr {
    token: string;
    jti: string;
    expiresIn: number;
    qrImage: string;
    code: string;
}

function randomCode(): string {
    return String(randomInt(0, 10 ** CODE_LENGTH)).padStart(CODE_LENGTH, "0");
}

/** Mode dégradé : un code à 8 chiffres saisissable à la main, lié au même
 * jti que le QR — même fenêtre de validité, même usage unique. */
async function persistCode(jti: string, employeeId: string): Promise<string> {
    const expiresAt = new Date(Date.now() + QR_TTL_SECONDS * 1000);
    // Collision quasi impossible (1/10^8) mais on retente proprement si ça arrive.
    for (let attempt = 0; attempt < 5; attempt++) {
        const code = randomCode();
        try {
            await db.query("insert into qr_codes (jti, employee_id, code, expires_at) values ($1, $2, $3, $4)", [
                jti,
                employeeId,
                code,
                expiresAt,
            ]);
            return code;
        } catch (err) {
            const isUniqueViolation =
                typeof err === "object" && err !== null && "code" in err && (err as { code: string }).code === "23505";
            if (!isUniqueViolation || attempt === 4) throw err;
        }
    }
    throw new Error("persistCode: impossible de générer un code unique");
}

export async function generateEmployeeQr(employeeId: string): Promise<GeneratedQr> {
    const jti = randomUUID();
    const token = jwt.sign({ employeeId }, process.env.QR_SECRET!, {
        algorithm: "HS256",
        expiresIn: QR_TTL_SECONDS,
        jwtid: jti,
    });
    const qrImage = await QRCode.toDataURL(token);
    const code = await persistCode(jti, employeeId);
    return { token, jti, expiresIn: QR_TTL_SECONDS, qrImage, code };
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

/** Résout un code à 8 chiffres (mode dégradé) vers le même {employeeId, jti}
 * qu'aurait donné le QR correspondant. Ne consomme rien — l'usage unique
 * reste appliqué à la charge (qr_jti unique sur transactions), pas ici. */
export async function verifyEmployeeCode(code: string): Promise<QrPayload> {
    const { rows } = await db.query(
        "select jti, employee_id from qr_codes where code = $1 and expires_at > now()",
        [code],
    );
    if (!rows[0]) {
        throw new InvalidQrError("Code invalide ou expiré");
    }
    return { employeeId: rows[0].employee_id, jti: rows[0].jti };
}
