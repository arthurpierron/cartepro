import "dotenv/config";
import { Pool } from "pg";

export const db = new Pool({
    connectionString: process.env.DATABASE_URL,
});

// Sans ce handler, une connexion idle perdue (ex: DB indisponible) fait
// planter tout le process au lieu de laisser /health répondre 503.
db.on("error", (err) => {
    console.error("Postgres pool error:", err.message);
});