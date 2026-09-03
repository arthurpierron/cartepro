import { Router } from "express";
import { generateQrCode } from "../controllers/employee.controller";
import { authenticated } from "../middleware/auth.middleware";

export const employeeRouter = Router();

employeeRouter.post("/me/qr-code", ...authenticated("employee"), generateQrCode);
