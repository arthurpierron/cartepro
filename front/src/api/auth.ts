import { api } from "./client";
import type { LoginData, LoginResponse } from "../types/auth";

export async function login(data: LoginData): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>("/login", data);

  return response.data;
}
