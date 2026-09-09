// Documentation OpenAPI de partner.routes.ts — externalisée ici pour garder
// les fichiers de routes lisibles (cf. src/config/swagger.ts). Aucun code :
// juste des annotations @openapi. Le schéma PartnerMeProfile est déclaré ici
// mais aussi référencé depuis admin.docs.ts (PATCH /admin/partners/:id).

/**
 * @openapi
 * components:
 *   schemas:
 *     PartnerMeProfile:
 *       type: object
 *       properties:
 *         companyName: { type: string }
 *         socialPurpose: { type: string, description: "Objet social — figé après création du dossier." }
 *         siren: { type: string, description: "Figé après création du dossier." }
 *         location: { type: string, description: "Région française." }
 *         category: { type: string }
 *         email: { type: string, format: email }
 *         status: { type: string, enum: [pending, approved, rejected, archived] }
 */

/**
 * @openapi
 * /partner/me:
 *   get:
 *     tags: [Partenaire]
 *     summary: Consulter sa fiche établissement
 *     security: [{ sessionCookie: [] }]
 *     responses:
 *       200:
 *         description: Fiche établissement.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/PartnerMeProfile' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   patch:
 *     tags: [Partenaire]
 *     summary: Modifier sa fiche établissement
 *     description: Tout est modifiable sauf siren et socialPurpose (figés une fois le dossier créé).
 *     security: [{ sessionCookie: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               companyName: { type: string }
 *               companyTag: { type: string }
 *               companyDescription: { type: string }
 *               location: { type: string, description: "Région française." }
 *               category: { type: string }
 *     responses:
 *       200:
 *         description: Fiche mise à jour.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/PartnerMeProfile' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       409:
 *         description: Un compte existe déjà avec cet email.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *   delete:
 *     tags: [Partenaire]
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
 * /partner/stats:
 *   get:
 *     tags: [Partenaire]
 *     summary: Chiffres clés de la période en cours
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - name: period
 *         in: query
 *         required: true
 *         schema: { type: string, enum: [month, quarter, year] }
 *     responses:
 *       200: { description: "Montant encaissé + nombre d'encaissements sur la période." }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /partner/cashout:
 *   post:
 *     tags: [Partenaire]
 *     summary: Encaisser auprès d'un salarié (QR ou code manuel)
 *     description: Fournir soit qrToken (scan), soit code (saisie manuelle à 8 chiffres) — jamais les deux.
 *     security: [{ sessionCookie: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amountCents]
 *             properties:
 *               qrToken: { type: string }
 *               code: { type: string, pattern: '^\\d{8}$' }
 *               amountCents: { type: integer, minimum: 1 }
 *     responses:
 *       201: { description: Encaissement validé. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404:
 *         description: Salarié introuvable.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *       409:
 *         description: QR ou code déjà utilisé.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *       422:
 *         description: Rattachement/agrément pas encore approuvé, ou solde insuffisant.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /partner/transactions:
 *   get:
 *     tags: [Partenaire]
 *     summary: Historique de ses encaissements
 *     description: >
 *       Inclut les encaissements réussis et refusés (etat) — contrairement à
 *       transactions.csv (comptable) qui ne garde que les encaissements réussis.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: page, in: query, schema: { type: integer, default: 1 } }
 *     responses:
 *       200:
 *         description: Page d'historique.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Page' } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /partner/transactions.csv:
 *   get:
 *     tags: [Partenaire]
 *     summary: Export comptable des encaissements réussis (CSV)
 *     security: [{ sessionCookie: [] }]
 *     responses:
 *       200:
 *         description: Fichier CSV.
 *         content: { text/csv: { schema: { type: string } } }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */
