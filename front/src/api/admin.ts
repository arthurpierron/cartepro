import type { Employer, EmployerData } from "../types/employer";
import { api } from "./client"

export async function addEmployer(data: EmployerData): Promise<Employer> {
    const response = await api.post<Employer>("/admin/companies", data);

    return response.data;
}