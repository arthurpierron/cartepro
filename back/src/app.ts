import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { db } from "./config/database";
import { sessionMiddleware } from "./config/session";
import { swaggerSpec } from "./config/swagger";
import { sendError } from "./lib/http-error";
import { adminRouter } from "./routes/admin.routes";
import { authRouter } from "./routes/auth.routes";
import { catalogRouter } from "./routes/catalog.routes";
import { categoriesRouter } from "./routes/categories.routes";
import { employeeRouter } from "./routes/employee.routes";
import { partnerRouter } from "./routes/partner.routes";

const pkg = require("../package.json") as { version: string };

const app = express();

app.use(
    cors({
        origin: process.env.FRONTEND_URL ?? "http://localhost:5173",
        credentials: true,
    }),
);
app.use(express.json());
app.use(sessionMiddleware);

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get("/api-docs.json", (_req, res) => res.json(swaggerSpec));

app.get("/health", async (_req, res) => {
    try {
        await db.query("select 1");
        res.json({ status: "ok", version: pkg.version, db: "ok" });
    } catch {
        res.status(503).json({ status: "degraded", version: pkg.version, db: "unreachable" });
    }
});

app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/employees", employeeRouter);
app.use("/api/v1/categories", categoriesRouter);
app.use("/api/v1/catalog", catalogRouter);
app.use("/api/v1/partner", partnerRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    sendError(err, res);
});

export default app;
