import "dotenv/config";
import { Pool } from "pg";

// En test, on tape une base dédiée pour ne jamais toucher les données de dev.
const connectionString =
    process.env.NODE_ENV === "test"
        ? process.env.TEST_DATABASE_URL
        : process.env.DATABASE_URL;

export const db = new Pool({ connectionString });

// Sans ce handler, une connexion idle perdue (ex: DB indisponible) fait
// planter tout le process au lieu de laisser /health répondre 503.
db.on("error", (err) => {
    console.error("Postgres pool error:", err.message);
});
