// Doc OpenAPI générée depuis les commentaires @openapi des fichiers
// src/routes/*.docs.ts (un par resource, à côté du fichier de routes qu'il
// documente, mais sans code) — swagger-jsdoc les lit, swagger-ui-express
// sert l'UI sur /api-docs (cf. app.ts). Garder les annotations à jour quand
// une route change : c'est la seule source de vérité de cette doc.

import swaggerJSDoc from "swagger-jsdoc";

const definition = {
    openapi: "3.0.3",
    info: {
        title: "Ticket Tout — API",
        version: "1.0.0",
        description:
            "API du dispositif de carte de bénéfices dématérialisée. Trois espaces : salarié, partenaire, admin (agent ministère). " +
            "Authentification par session (cookie `connect.sid`) — pas de JWT côté auth, le JWT du QR de paiement est un mécanisme interne distinct.",
    },
    servers: [{ url: "/api/v1", description: "Préfixe commun à toutes les routes ci-dessous" }],
    components: {
        securitySchemes: {
            sessionCookie: {
                type: "apiKey",
                in: "cookie",
                name: "connect.sid",
                description: "Session ouverte via POST /auth/login. Sans elle : 401 sur toute route protégée.",
            },
        },
        schemas: {
            Error: {
                type: "object",
                properties: {
                    error: { type: "string", example: "Message d'erreur lisible" },
                },
            },
            Page: {
                type: "object",
                properties: {
                    data: { type: "array", items: {} },
                    total: { type: "integer", example: 42 },
                    page: { type: "integer", example: 1 },
                    limit: { type: "integer", example: 10 },
                },
            },
        },
        responses: {
            Unauthorized: {
                description: "Pas de session valide.",
                content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
            },
            Forbidden: {
                description: "Session valide, mais mauvais rôle pour cette route.",
                content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
            },
            NotFound: {
                description: "Ressource introuvable.",
                content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
            },
            BadRequest: {
                description: "Corps ou paramètres invalides.",
                content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
            },
        },
    },
    security: [{ sessionCookie: [] }],
    tags: [
        { name: "Auth", description: "Inscription, connexion, session" },
        { name: "Salarié", description: "Espace salarié — solde, historique, QR de paiement" },
        { name: "Partenaire", description: "Espace partenaire — fiche établissement, encaissement" },
        { name: "Admin", description: "Espace admin (agent ministère) — comptes, agréments, pilotage" },
        { name: "Catalogue", description: "Annuaire des partenaires agréés" },
    ],
};

export const swaggerSpec = swaggerJSDoc({
    definition,
    apis: ["./src/routes/*.docs.ts"],
});
