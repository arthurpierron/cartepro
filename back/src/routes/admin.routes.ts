import { Router } from "express";
import { getUsers, reactivateUser, suspendUser } from "../controllers/admin.controller";
import {
    approvePartnerRequest,
    getPartnerRequestDetail,
    getPartnerRequests,
    rejectPartnerRequest,
} from "../controllers/agreement.controller";
import { authenticated } from "../middleware/auth.middleware";

export const adminRouter = Router();

adminRouter.get("/users", ...authenticated("admin"), getUsers);
adminRouter.post("/users/:id/suspend", ...authenticated("admin"), suspendUser);
adminRouter.post("/users/:id/reactivate", ...authenticated("admin"), reactivateUser);

adminRouter.get("/partner-requests", ...authenticated("admin"), getPartnerRequests);
adminRouter.get("/partner-requests/:id", ...authenticated("admin"), getPartnerRequestDetail);
adminRouter.post("/partner-requests/:id/approve", ...authenticated("admin"), approvePartnerRequest);
adminRouter.post("/partner-requests/:id/reject", ...authenticated("admin"), rejectPartnerRequest);
