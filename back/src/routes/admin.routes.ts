import { Router } from "express";
import {
    approveEmployee,
    listEmployees,
    postCompany,
    rejectEmployee,
} from "../controllers/admin.controller";
import { authenticated } from "../middleware/auth.middleware";

export const adminRouter = Router();

adminRouter.post("/companies", ...authenticated("admin"), postCompany);
adminRouter.get("/employees", ...authenticated("admin"), listEmployees);
adminRouter.post("/employees/:id/approve", ...authenticated("admin"), approveEmployee);
adminRouter.post("/employees/:id/reject", ...authenticated("admin"), rejectEmployee);
