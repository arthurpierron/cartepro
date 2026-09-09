// Documentation OpenAPI de auth.routes.ts — externalisée ici pour garder les
// fichiers de routes lisibles (cf. src/config/swagger.ts, qui lit ce fichier
// via son glob `apis`). Aucun code : juste des annotations @openapi.

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Créer un compte salarié ou partenaire
 *     description: >
 *       Le compte partenaire créé est en attente d'agrément (partners_status =
 *       pending) — il ne peut pas se connecter avant validation par un admin.
 *       Le salarié doit être rattaché à une entreprise existante (companySiren)
 *       et son rattachement doit être approuvé avant de pouvoir se connecter.
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password, role]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 8 }
 *               role: { type: string, enum: [employee, partner] }
 *               firstName: { type: string, description: "requis si role=employee" }
 *               lastName: { type: string, description: "requis si role=employee" }
 *               companySiren: { type: string, pattern: '^\\d{9}$', description: "requis si role=employee" }
 *               companyName: { type: string, description: "requis si role=partner" }
 *               companyTag: { type: string, description: "optionnel, role=partner" }
 *               companyDescription: { type: string, description: "requis si role=partner" }
 *               location: { type: string, description: "région française, requis si role=partner" }
 *               category: { type: string, description: "requis si role=partner" }
 *               siren: { type: string, pattern: '^\\d{9}$', description: "requis si role=partner" }
 *               socialPurpose: { type: string, description: "requis si role=partner" }
 *     responses:
 *       201:
 *         description: Compte créé.
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       409:
 *         description: Email ou SIREN déjà utilisé.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Connexion (ouvre une session)
 *     description: >
 *       Refusée si le compte est suspendu, ou si un salarié n'est pas encore
 *       approuvé sur son rattachement à l'entreprise. Chaque échec est journalisé
 *       dans l'audit log (action login.failed).
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Session ouverte, cookie connect.sid posé.
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401:
 *         description: Email ou mot de passe invalide.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *       403:
 *         description: Compte suspendu, ou rattachement salarié pas encore approuvé.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     tags: [Auth]
 *     summary: Déconnexion (détruit la session)
 *     security: []
 *     responses:
 *       204: { description: Session détruite. }
 */

/**
 * @openapi
 * /auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Profil du compte connecté
 *     responses:
 *       200: { description: Profil du compte (forme dépend du rôle). }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
