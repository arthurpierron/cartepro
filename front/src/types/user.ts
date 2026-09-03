export type UserRole = "employee" | "partner" | "admin";

export interface User {
    id: string;
    email: string;
    role: UserRole;
}

export interface CachedUser extends User {
    balance: bigint
}