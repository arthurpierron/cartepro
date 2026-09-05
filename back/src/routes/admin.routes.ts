import { Router } from "express";
import { getUsers, reactivateUser, suspendUser } from "../controllers/admin.controller";
import { authenticated } from "../middleware/auth.middleware";

export const adminRouter = Router();

adminRouter.get("/users", ...authenticated("admin"), getUsers);
adminRouter.post("/users/:id/suspend", ...authenticated("admin"), suspendUser);
adminRouter.post("/users/:id/reactivate", ...authenticated("admin"), reactivateUser);
