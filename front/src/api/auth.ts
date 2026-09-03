import { api } from "./client";
import type { LoginData, LoginResponse } from "../types/auth";

export async function login(data: LoginData): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>("/auth/login", data);

  return response.data;
}

export async function me(): Promise<LoginResponse> {
  const response = await api.get<LoginResponse>("/me");

  return response.data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}
