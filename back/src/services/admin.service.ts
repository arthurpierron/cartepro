import { db } from "../config/database";
import type { ApprovalStatus } from "./auth.service";

export interface EmployeeForReview {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: ApprovalStatus;
    companyId: string;
    companyName: string;
}

export interface ListEmployeesFilter {
    status?: ApprovalStatus;
    companyId?: string;
}

export async function listEmployees(filter: ListEmployeesFilter = {}): Promise<EmployeeForReview[]> {
    const conditions: string[] = [];
    const params: string[] = [];
    if (filter.status) {
        params.push(filter.status);
        conditions.push(`e.employee_status = $${params.length}`);
    }
    if (filter.companyId) {
        params.push(filter.companyId);
        conditions.push(`e.employer_id = $${params.length}`);
    }
    const where = conditions.length > 0 ? `where ${conditions.join(" and ")}` : "";

    const { rows } = await db.query(
        `select u.id, u.email, e.first_name, e.last_name, e.employee_status,
                c.company_id, c.company_name
         from employees e
         join users u on u.id = e.user_id
         join companies c on c.company_id = e.employer_id
         ${where}
         order by u.created_at`,
        params,
    );
    return rows.map((r) => ({
        id: r.id,
        email: r.email,
        firstName: r.first_name,
        lastName: r.last_name,
        status: r.employee_status,
        companyId: r.company_id,
        companyName: r.company_name,
    }));
}

export class EmployeeNotFoundError extends Error {}

export async function setEmployeeApproval(
    employeeUserId: string,
    decision: "approved" | "rejected",
): Promise<void> {
    const { rowCount } = await db.query(
        "update employees set employee_status = $1 where user_id = $2",
        [decision, employeeUserId],
    );
    if (rowCount === 0) {
        throw new EmployeeNotFoundError("Aucun salarié trouvé");
    }
}
