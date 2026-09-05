import { Router } from "express";
import {
    approveEmployee,
    getMe,
    listEmployees,
    lookupBySiren,
    rejectEmployee,
} from "../controllers/partner.controller";
import { authenticated } from "../middleware/auth.middleware";

export const partnerRouter = Router();

partnerRouter.get("/lookup", lookupBySiren);

partnerRouter.get("/me", ...authenticated("partner"), getMe);
partnerRouter.get("/employees", ...authenticated("partner"), listEmployees);
partnerRouter.post("/employees/:id/approve", ...authenticated("partner"), approveEmployee);
partnerRouter.post("/employees/:id/reject", ...authenticated("partner"), rejectEmployee);
