// Pagination uniforme : ?page=&limit= -> { data, total, page, limit }.

export interface PageParams {
    page: number;
    limit: number;
    offset: number;
}

export interface Page<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

function positiveInt(value: unknown, fallback: number): number {
    const n = Number(value);
    return Number.isInteger(n) && n > 0 ? n : fallback;
}

/** Lit page/limit d'une query Express ; borne limit à [1, 100], page >= 1. */
export function pageParams(query: unknown): PageParams {
    const q = (query ?? {}) as Record<string, unknown>;
    const page = positiveInt(q.page, 1);
    const limit = Math.min(positiveInt(q.limit, DEFAULT_LIMIT), MAX_LIMIT);
    return { page, limit, offset: (page - 1) * limit };
}

/** Emballe une tranche de résultats + le total dans la forme attendue par le front. */
export function paginate<T>(data: T[], total: number, params: PageParams): Page<T> {
    return { data, total, page: params.page, limit: params.limit };
}
