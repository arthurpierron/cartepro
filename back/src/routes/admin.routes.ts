// Toutes les routes ici exigent le rôle admin (cf. authenticated("admin")).

import { Router } from "express";
import {
    approveEmployee,
    approvePartner,
    creditEmployeeBalance,
    deleteCompany,
    deleteUser,
    getCompanies,
    getCompanyEmployees,
    getEmployee,
    getPartner,
    getStats,
    getUsers,
    listEmployees,
    listPartners,
    postCompany,
    reactivateCompany,
    reactivateUser,
    rejectEmployee,
    rejectPartner,
    suspendCompany,
    suspendUser,
    updateEmployee,
    updatePartner,
} from "../controllers/admin.controller";
import { authenticated } from "../middleware/auth.middleware";

export const adminRouter = Router();

adminRouter.get("/stats", ...authenticated("admin"), getStats);
adminRouter.post("/companies", ...authenticated("admin"), postCompany);
adminRouter.get("/companies", ...authenticated("admin"), getCompanies);
adminRouter.get("/companies/:id/employees", ...authenticated("admin"), getCompanyEmployees);
adminRouter.post("/companies/:id/suspend", ...authenticated("admin"), suspendCompany);
adminRouter.post("/companies/:id/reactivate", ...authenticated("admin"), reactivateCompany);
adminRouter.delete("/companies/:id", ...authenticated("admin"), deleteCompany);
adminRouter.get("/employees", ...authenticated("admin"), listEmployees);
adminRouter.get("/employees/:id", ...authenticated("admin"), getEmployee);
adminRouter.patch("/employees/:id", ...authenticated("admin"), updateEmployee);
adminRouter.post("/employees/:id/approve", ...authenticated("admin"), approveEmployee);
adminRouter.post("/employees/:id/reject", ...authenticated("admin"), rejectEmployee);
adminRouter.post("/employees/:id/credit", ...authenticated("admin"), creditEmployeeBalance);
adminRouter.get("/partners", ...authenticated("admin"), listPartners);
adminRouter.get("/partners/:id", ...authenticated("admin"), getPartner);
adminRouter.patch("/partners/:id", ...authenticated("admin"), updatePartner);
adminRouter.post("/partners/:id/approve", ...authenticated("admin"), approvePartner);
adminRouter.post("/partners/:id/reject", ...authenticated("admin"), rejectPartner);
adminRouter.get("/users", ...authenticated("admin"), getUsers);
adminRouter.post("/users/:id/suspend", ...authenticated("admin"), suspendUser);
adminRouter.post("/users/:id/reactivate", ...authenticated("admin"), reactivateUser);
adminRouter.delete("/users/:id", ...authenticated("admin"), deleteUser);
