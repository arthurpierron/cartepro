import { Router } from "express";
import { getCatalog } from "../controllers/catalog.controller";
import { authenticated } from "../middleware/auth.middleware";

export const catalogRouter = Router();

catalogRouter.get("/", ...authenticated(), getCatalog);
