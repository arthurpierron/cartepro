export type UserRole = "employee" | "partner" | "admin";

export interface User {
    id: string;
    email: string;
    role: UserRole;
    status: "active" | "suspended";
}

/** Copie de `User` persistée dans localStorage pour le mode hors-ligne.
 * balanceCents n'est présent que pour un salarié, et seulement une fois
 * qu'un solde a été consulté au moins une fois en ligne (cf. updateCachedBalance,
 * AuthContext.tsx) — jamais bigint : localStorage passe par JSON.stringify,
 * qui ne sait pas sérialiser un bigint. */
export interface CachedUser extends User {
    balanceCents?: number
}