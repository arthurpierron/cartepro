// Documentation OpenAPI de employee.routes.ts — externalisée ici pour garder
// les fichiers de routes lisibles (cf. src/config/swagger.ts). Aucun code :
// juste des annotations @openapi.

/**
 * @openapi
 * /employees/me:
 *   patch:
 *     tags: [Salarié]
 *     summary: Modifier son propre profil (email uniquement)
 *     description: Seul l'email est modifiable par le salarié — nom/prénom/entreprise restent réservés à l'admin.
 *     security: [{ sessionCookie: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200: { description: Profil mis à jour. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       409:
 *         description: Un compte existe déjà avec cet email.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *   delete:
 *     tags: [Salarié]
 *     summary: Supprimer son propre compte
 *     description: Refusé si le compte a un historique de transactions (suspendez-le plutôt).
 *     security: [{ sessionCookie: [] }]
 *     responses:
 *       200: { description: Compte supprimé, session détruite. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       409:
 *         description: Le compte a un historique de transactions.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /employees/me/qr-code:
 *   post:
 *     tags: [Salarié]
 *     summary: Générer un QR de paiement à usage unique
 *     security: [{ sessionCookie: [] }]
 *     responses:
 *       200: { description: "QR généré (token + expiration)." }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /employees/me/balance:
 *   get:
 *     tags: [Salarié]
 *     summary: Consulter son solde
 *     security: [{ sessionCookie: [] }]
 *     responses:
 *       200:
 *         description: Solde en centimes.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties: { balanceCents: { type: integer, example: 5000 } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /employees/me/transactions:
 *   get:
 *     tags: [Salarié]
 *     summary: Historique de ses transactions
 *     description: >
 *       Inclut les mouvements réussis (crédit/débit) et les tentatives
 *       d'encaissement refusées (etat=refused), reconstituées depuis
 *       l'audit log — un refus ne crée jamais de ligne dans transactions.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: page, in: query, schema: { type: integer, default: 1 } }
 *       - { name: limit, in: query, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Page d'historique.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Page' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /employees/{id}/balance:
 *   get:
 *     tags: [Salarié]
 *     summary: Consulter le solde d'un salarié (admin)
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200:
 *         description: Solde en centimes.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties: { balanceCents: { type: integer, example: 5000 } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
