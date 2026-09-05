import { db } from "../config/database";
import type { ApprovalStatus } from "./auth.service";

export interface PartnerEmployee {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    status: ApprovalStatus;
}

export class EmployeeNotFoundError extends Error {}

export async function listPartnerEmployees(
    partnerId: string,
    status?: ApprovalStatus,
): Promise<PartnerEmployee[]> {
    const conditions = ["e.partner_id = $1"];
    const params: unknown[] = [partnerId];
    if (status) {
        params.push(status);
        conditions.push(`e.employee_status = $${params.length}`);
    }

    const { rows } = await db.query(
        `select u.id, u.email, e.first_name, e.last_name, e.employee_status as status
         from employees e
         join users u on u.id = e.user_id
         where ${conditions.join(" and ")}
         order by u.email`,
        params,
    );
    return rows.map((row) => ({
        id: row.id,
        email: row.email,
        firstName: row.first_name,
        lastName: row.last_name,
        status: row.status,
    }));
}

export async function setEmployeeApproval(
    partnerId: string,
    employeeId: string,
    decision: "approved" | "rejected",
): Promise<void> {
    const { rowCount } = await db.query(
        "update employees set employee_status = $1 where user_id = $2 and partner_id = $3",
        [decision, employeeId, partnerId],
    );
    if (rowCount === 0) {
        throw new EmployeeNotFoundError(`Aucun salarié ${employeeId} trouvé pour ce partenaire`);
    }
}
