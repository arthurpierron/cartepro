import { api } from "./client";
import type { LoginData, LoginResponse } from "../types/auth";
import type { User } from "../types/user"
import type { Employee } from "../types/employee";
import type { Partner } from "../types/partner"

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

export async function registerEmployee(data: Employee): Promise<User> {
  const response = await api.post<User>("/auth/register", data);

  return response.data;
}

export async function registerPartner(data: Partner): Promise<User> {
  const response = await api.post<User>("/auth/register", data);

  return response.data;
}
