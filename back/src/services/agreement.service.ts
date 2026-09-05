import { db } from "../config/database";
import type { PageParams } from "../lib/pagination";
import { recordAuditLog } from "../lib/audit-log";

export type PartnerRequestStatus = "pending" | "approved" | "rejected";
export type DocumentType = "kbis" | "rib" | "urssaf";
export type DocumentStatus = "complet" | "incomplet";
export type PiecesEtat = "complet" | "incomplet";

const REQUIRED_DOCUMENT_TYPES: DocumentType[] = ["kbis", "rib", "urssaf"];

export interface PartnerRequestDTO {
    id: string;
    raisonSociale: string;
    siren: string;
    objetSocial: string;
    courriel: string;
    demandeLe: string;
    etat: PartnerRequestStatus;
    pieces: PiecesEtat;
}

export interface PartnerRequestDetailDTO extends PartnerRequestDTO {
    adresse: string;
    documents: { type: DocumentType; status: DocumentStatus; uploadedAt: string }[];
}

export interface PartnerRequestCounts {
    pending: number;
    approved: number;
    rejected: number;
}

function toIsoDate(value: unknown): string {
    const date = value instanceof Date ? value : new Date(value as string);
    return date.toISOString().slice(0, 10);
}

const PIECES_SQL = `
    case
        when (
            select count(*) from partner_documents pd
            where pd.partner_id = p.user_id and pd.status = 'complet'
        ) = ${REQUIRED_DOCUMENT_TYPES.length}
        then 'complet'
        else 'incomplet'
    end
`;

export async function listPartnerRequests(
    filters: { status?: PartnerRequestStatus },
    { limit, offset }: PageParams,
): Promise<{ data: PartnerRequestDTO[]; total: number; counts: PartnerRequestCounts }> {
    const { rows: countRows } = await db.query(
        `select
            (count(*) filter (where partners_status = 'pending'))::int as pending,
            (count(*) filter (where partners_status = 'approved'))::int as approved,
            (count(*) filter (where partners_status = 'rejected'))::int as rejected
         from partners`,
    );
    const counts: PartnerRequestCounts = countRows[0];
    const total = filters.status ? counts[filters.status] : counts.pending + counts.approved + counts.rejected;

    const params: unknown[] = [];
    let where = "";
    if (filters.status) {
        params.push(filters.status);
        where = `where p.partners_status = $${params.length}`;
    }
    params.push(limit, offset);

    const { rows } = await db.query(
        `select p.user_id as id, p.company_name, p.siren, p.objet_social, u.email, u.created_at,
                p.partners_status, ${PIECES_SQL} as pieces
         from partners p
         join users u on u.id = p.user_id
         ${where}
         order by u.created_at desc
         limit $${params.length - 1} offset $${params.length}`,
        params,
    );

    const data: PartnerRequestDTO[] = rows.map((r) => ({
        id: r.id,
        raisonSociale: r.company_name,
        siren: r.siren,
        objetSocial: r.objet_social,
        courriel: r.email,
        demandeLe: toIsoDate(r.created_at),
        etat: r.partners_status,
        pieces: r.pieces,
    }));

    return { data, total, counts };
}

export async function getPartnerRequest(id: string): Promise<PartnerRequestDetailDTO | null> {
    const { rows } = await db.query(
        `select p.user_id as id, p.company_name, p.siren, p.objet_social, p.company_location,
                u.email, u.created_at, p.partners_status, ${PIECES_SQL} as pieces
         from partners p
         join users u on u.id = p.user_id
         where p.user_id = $1`,
        [id],
    );
    const row = rows[0];
    if (!row) return null;

    const { rows: documents } = await db.query(
        "select type, status, uploaded_at from partner_documents where partner_id = $1 order by type",
        [id],
    );

    return {
        id: row.id,
        raisonSociale: row.company_name,
        siren: row.siren,
        objetSocial: row.objet_social,
        adresse: row.company_location,
        courriel: row.email,
        demandeLe: toIsoDate(row.created_at),
        etat: row.partners_status,
        pieces: row.pieces,
        documents: documents.map((d) => ({
            type: d.type,
            status: d.status,
            uploadedAt: toIsoDate(d.uploaded_at),
        })),
    };
}

export class PartnerRequestNotFoundError extends Error {}
export class AlreadyDecidedError extends Error {}

/** Approuve/refuse un dossier partenaire : §3.x + décision Florine (agent individuel). */
export async function decidePartnerRequest(
    partnerId: string,
    decision: "approved" | "rejected",
    agentId: string,
    motif = "",
): Promise<{ id: string; etat: PartnerRequestStatus }> {
    const client = await db.connect();
    try {
        await client.query("begin");
        const { rows } = await client.query(
            "select partners_status from partners where user_id = $1 for update",
            [partnerId],
        );
        if (!rows[0]) {
            throw new PartnerRequestNotFoundError();
        }
        if (rows[0].partners_status !== "pending") {
            throw new AlreadyDecidedError();
        }

        await client.query("update partners set partners_status = $1 where user_id = $2", [
            decision,
            partnerId,
        ]);
        if (decision === "approved") {
            await client.query("update users set user_status = 'active' where id = $1", [partnerId]);
        }
        await client.query(
            "insert into partner_validations (partner_id, agent_id, decision, motif) values ($1, $2, $3, $4)",
            [partnerId, agentId, decision, motif],
        );
        await client.query("commit");
    } catch (err) {
        await client.query("rollback");
        throw err;
    } finally {
        client.release();
    }

    await recordAuditLog({
        agentUserId: agentId,
        action: decision === "approved" ? "partner.approve" : "partner.reject",
        targetType: "partner",
        targetId: partnerId,
        motif: motif || undefined,
    });

    return { id: partnerId, etat: decision };
}
