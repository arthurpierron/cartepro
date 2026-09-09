// Documentation OpenAPI de catalog.routes.ts et categories.routes.ts —
// externalisée ici pour garder les fichiers de routes lisibles (cf.
// src/config/swagger.ts). Aucun code : juste des annotations @openapi.

/**
 * @openapi
 * /catalog:
 *   get:
 *     tags: [Catalogue]
 *     summary: Annuaire des partenaires agréés
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: secteur, in: query, schema: { type: string } }
 *       - { name: q, in: query, schema: { type: string }, description: "Recherche libre." }
 *       - name: includeInactive
 *         in: query
 *         schema: { type: boolean, default: false }
 *         description: Ignoré si le compte connecté n'est pas admin.
 *       - { name: page, in: query, schema: { type: integer, default: 1 } }
 *     responses:
 *       200:
 *         description: Page de partenaires.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Page' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */

/**
 * @openapi
 * /categories:
 *   get:
 *     tags: [Catalogue]
 *     summary: Lister les catégories de partenaires
 *     description: Public — pas de session requise (consommé par le formulaire d'inscription partenaire).
 *     security: []
 *     responses:
 *       200:
 *         description: Liste des catégories.
 *         content:
 *           application/json:
 *             schema: { type: array, items: { type: string } }
 */
