import { Router } from "express";
import { getCategories } from "../controllers/catalog.controller";

// Public : consommé par l'inscription partenaire (pas encore de session) et les filtres.
export const categoriesRouter = Router();

categoriesRouter.get("/", getCategories);
