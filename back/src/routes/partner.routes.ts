// Espace partenaire : fiche établissement + encaissement par QR salarié.

import { Router } from "express";
import { cashout, exportTransactionsCsv, getMe, getTransactionHistory } from "../controllers/partner.controller";
import { authenticated } from "../middleware/auth.middleware";

export const partnerRouter = Router();

partnerRouter.get("/me", ...authenticated("partner"), getMe);
partnerRouter.post("/cashout", ...authenticated("partner"), cashout);
partnerRouter.get("/transactions", ...authenticated("partner"), getTransactionHistory);
partnerRouter.get("/transactions.csv", ...authenticated("partner"), exportTransactionsCsv);
