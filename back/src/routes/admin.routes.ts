// Toutes les routes ici exigent le rôle admin (cf. authenticated("admin")).

import { Router } from "express";
import {
    approveEmployee,
    creditEmployeeBalance,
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
adminRouter.post("/employees/:id/credit", ...authenticated("admin"), creditEmployeeBalance);
adminRouter.get("/users", ...authenticated("admin"), getUsers);
adminRouter.post("/users/:id/suspend", ...authenticated("admin"), suspendUser);
adminRouter.post("/users/:id/reactivate", ...authenticated("admin"), reactivateUser);
