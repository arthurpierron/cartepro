// Contrepartie .mjs de src/lib/audit-log.ts (les scripts d'ops tournent hors
// build TS). Même schéma, même ordre de champs chaînés, même verrou
// consultatif — voir db/migrations/audit_log.sql pour le détail documenté.

import { createHash, randomUUID } from "node:crypto";

function canonicalJson(value) {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** `client` : un client pg déjà connecté, dans une transaction ouverte par l'appelant. */
export async function recordAuditLog(client, entry) {
  await client.query("select pg_advisory_xact_lock(hashtext('audit_log_chain'))");

  const { rows } = await client.query(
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
