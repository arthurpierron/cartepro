import { db } from "../config/database";

// audit_log.agent_user_id est NOT NULL : toute action sensible doit être
// imputable à un admin individuel, jamais à un compte partagé (Florine).

export interface AuditLogEntry {
    agentUserId: string;
    action: string;
    targetType: string;
    targetId?: string;
    motif?: string;
    metadata?: Record<string, unknown>;
}

export async function recordAuditLog(entry: AuditLogEntry): Promise<void> {
    await db.query(
        `insert into audit_log (agent_user_id, action, target_type, target_id, motif, metadata)
         values ($1, $2, $3, $4, $5, $6)`,
        [
            entry.agentUserId,
            entry.action,
            entry.targetType,
            entry.targetId ?? null,
            entry.motif ?? null,
            JSON.stringify(entry.metadata ?? {}),
        ],
    );
}
