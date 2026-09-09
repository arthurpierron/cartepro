// /me/* = le salarié consulte ses propres données ; /:id/balance = accès
// admin uniquement. /me/* doit rester déclaré avant /:id/balance, sinon
// "me" serait capturé comme un id.

import { Router } from "express";
import {
    deleteMe,
    generateQrCode,
    getBalance,
    getBalanceById,
    getTransactions,
    updateMe,
} from "../controllers/employee.controller";
import { authenticated } from "../middleware/auth.middleware";

export const employeeRouter = Router();

employeeRouter.patch("/me", ...authenticated("employee"), updateMe);
employeeRouter.delete("/me", ...authenticated("employee"), deleteMe);
employeeRouter.post("/me/qr-code", ...authenticated("employee"), generateQrCode);
employeeRouter.get("/me/balance", ...authenticated("employee"), getBalance);
employeeRouter.get("/me/transactions", ...authenticated("employee"), getTransactions);
employeeRouter.get("/:id/balance", ...authenticated("admin"), getBalanceById);
