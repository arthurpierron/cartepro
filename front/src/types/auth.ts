import type { User } from "./user";

export interface LoginData {
  email: string;
  password: string;
};

export type LoginResponse = User;