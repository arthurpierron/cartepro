import { Router } from "express";
import { getMe } from "../controllers/partner.controller";
import { authenticated } from "../middleware/auth.middleware";

export const partnerRouter = Router();

partnerRouter.get("/me", ...authenticated("partner"), getMe);
