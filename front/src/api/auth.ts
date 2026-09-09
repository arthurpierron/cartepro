import { api } from "./client";
import type { LoginData } from "../types/auth";
import type { User } from "../types/user"
import type { Employee } from "../types/employee";
import type { Partner } from "../types/partner"

export async function login(data: LoginData): Promise<User> {
  const response = await api.post<User>("/auth/login", data);

  return response.data;
}

export async function me(): Promise<User> {
  const response = await api.get<User>("/me");

  return response.data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

export async function registerEmployee(data: Employee): Promise<User> {
  const response = await api.post<User>("/auth/register", {...data, role: 'employee'});

  return response.data;
}

export async function registerPartner(data: Partner): Promise<User> {
  const response = await api.post<User>("/auth/register", {...data, role: 'partner'});

  return response.data;
}
