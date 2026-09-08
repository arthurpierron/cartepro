// Écriture dans audit_log (voir db/migrations/audit_log.sql pour le schéma,
// le rôle applicatif restreint et l'ordre exact des champs chaînés — cette
// fonction doit rester synchronisée avec ce commentaire).
//
// pg_advisory_xact_lock sérialise les écritures d'audit entre elles : sans
// ça, deux insertions concurrentes pourraient lire le même row_hash "dernière
// ligne" et produire deux lignes avec le même prev_hash (chaîne qui bifurque
// au lieu d'être linéaire). Le verrou est réentrant par session Postgres,
// donc appeler recordAuditLog avec un client déjà verrouillé (ou dans une
// transaction qui prend le verrou ailleurs) ne bloque pas.

import { createHash, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { db } from "../config/database";

export interface AuditLogEntry {
    actorId?: string;
    actorRole?: string;
    action: string;
    targetType: string;
    targetId?: string;
    payload?: Record<string, unknown>;
    ip?: string;
}

function canonicalJson(value: unknown): string {
    if (Array.isArray(value)) {
        return `[${value.map(canonicalJson).join(",")}]`;
    }
    if (value !== null && typeof value === "object") {
        const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
        return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
    }
    return JSON.stringify(value);
}

async function insertAuditRow(client: PoolClient, entry: AuditLogEntry): Promise<void> {
    await client.query("select pg_advisory_xact_lock(hashtext('audit_log_chain'))");

    const { rows } = await client.query<{ row_hash: string }>(
        "select row_hash from audit_log order by occurred_at desc, id desc limit 1",
    );
    const prevHash = rows[0]?.row_hash ?? "";

    const id = randomUUID();
    const occurredAt = new Date();
    const payload = entry.payload ?? {};
    const payloadJson = canonicalJson(payload);

    const rowHash = createHash("sha256")
        .update(
            [
                id,
                occurredAt.toISOString(),
                entry.actorId ?? "",
                entry.actorRole ?? "",
                entry.action,
                entry.targetType,
                entry.targetId ?? "",
                payloadJson,
                entry.ip ?? "",
                prevHash,
            ].join("|"),
        )
        .digest("hex");

    await client.query(
        `insert into audit_log
           (id, occurred_at, actor_id, actor_role, action, target_type, target_id, payload, ip, prev_hash, row_hash)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
            id,
            occurredAt,
            entry.actorId ?? null,
            entry.actorRole ?? null,
            entry.action,
            entry.targetType,
            entry.targetId ?? null,
            payloadJson,
            entry.ip ?? null,
            prevHash || null,
            rowHash,
        ],
    );
}

/**
 * Passer `client` quand l'appelant a déjà une transaction ouverte (ex.
 * setPartnerApproval, chargeEmployeeByJti) pour que l'écriture d'audit soit
 * atomique avec l'opération métier. Sans `client`, ouvre sa propre
 * transaction courte.
 */
export async function recordAuditLog(entry: AuditLogEntry, client?: PoolClient): Promise<void> {
    if (client) {
        await insertAuditRow(client, entry);
        return;
    }
    const owned = await db.connect();
    try {
        await owned.query("begin");
        await insertAuditRow(owned, entry);
        await owned.query("commit");
    } catch (err) {
        await owned.query("rollback");
        throw err;
    } finally {
        owned.release();
    }
}
