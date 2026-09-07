import { Router } from "express";
import {
    approveEmployee,
    getUsers,
    listEmployees,
    postCompany,
    reactivateUser,
    rejectEmployee,
    suspendUser,
} from "../controllers/admin.controller";
import { authenticated } from "../middleware/auth.middleware";

export const adminRouter = Router();

adminRouter.post("/companies", ...authenticated("admin"), postCompany);
adminRouter.get("/employees", ...authenticated("admin"), listEmployees);
adminRouter.post("/employees/:id/approve", ...authenticated("admin"), approveEmployee);
adminRouter.post("/employees/:id/reject", ...authenticated("admin"), rejectEmployee);
adminRouter.get("/users", ...authenticated("admin"), getUsers);
adminRouter.post("/users/:id/suspend", ...authenticated("admin"), suspendUser);
adminRouter.post("/users/:id/reactivate", ...authenticated("admin"), reactivateUser);
