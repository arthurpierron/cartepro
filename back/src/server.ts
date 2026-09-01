import app from "./app";
import { db } from "./config/database";

const PORT = process.env.PORT || 3000;

db.query("SELECT NOW()")
    .then(() => {
        console.log("✅ PostgreSQL connecté");

        app.listen(PORT, () => {
            console.log(`🚀 Backend running on http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error("❌ Erreur PostgreSQL :", error);
    });