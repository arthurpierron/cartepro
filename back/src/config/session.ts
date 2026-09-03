import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import { db } from "./database";

declare module "express-session" {
    interface SessionData {
        userId: string;
        role: "employee" | "partner" | "admin";
    }
}

const PgSession = connectPgSimple(session);

export const sessionMiddleware = session({
    store: new PgSession({ pool: db, tableName: "session", createTableIfMissing: false }),
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        // Piloté par env, pas par NODE_ENV : la recette tourne en HTTP simple,
        // où `secure: true` empêcherait le navigateur d'envoyer le cookie.
        // À passer `true` seulement derrière un terminateur HTTPS.
        secure: process.env.SESSION_COOKIE_SECURE === "true",
        maxAge: 1000 * 60 * 60 * 8,
    },
});
