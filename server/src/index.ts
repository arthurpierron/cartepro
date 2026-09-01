import "dotenv/config";
import cors from "cors";
import express from "express";
import { pool } from "./db.js";

const app = express();
const port = process.env.PORT ?? 3000;

app.use(cors());
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  const { rows } = await pool.query("select now()");
  res.json({ status: "ok", dbTime: rows[0].now });
});

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
