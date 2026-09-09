// Documentation OpenAPI de admin.routes.ts — externalisée ici pour garder
// les fichiers de routes lisibles (cf. src/config/swagger.ts). Aucun code :
// juste des annotations @openapi.

/**
 * @openapi
 * /admin/stats:
 *   get:
 *     tags: [Admin]
 *     summary: Dashboard admin — crédits, effectifs, répartition régionale
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - name: period
 *         in: query
 *         required: true
 *         schema: { type: string, enum: [month, quarter, year] }
 *     responses:
 *       200: { description: "Statistiques transactions (période) + effectifs réseau (non filtrés) + répartition régionale." }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /admin/companies:
 *   post:
 *     tags: [Admin]
 *     summary: Créer un employeur (table companies, pas de compte/login)
 *     security: [{ sessionCookie: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [siren, companyName]
 *             properties:
 *               siren: { type: string, pattern: '^\\d{9}$' }
 *               companyName: { type: string }
 *     responses:
 *       201: { description: Employeur créé. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       409:
 *         description: Un employeur existe déjà avec ce SIREN.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *   get:
 *     tags: [Admin]
 *     summary: Lister les employeurs
 *     security: [{ sessionCookie: [] }]
 *     responses:
 *       200: { description: Liste des employeurs. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /admin/companies/{id}/employees:
 *   get:
 *     tags: [Admin]
 *     summary: Lister les salariés rattachés à un employeur
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *       - { name: page, in: query, schema: { type: integer, default: 1 } }
 *     responses:
 *       200:
 *         description: Page de salariés.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Page' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /admin/companies/{id}/suspend:
 *   post:
 *     tags: [Admin]
 *     summary: Suspendre un employeur
 *     description: >
 *       Bloque les nouveaux rattachements de salariés à cet employeur ; les
 *       salariés déjà affiliés ne sont pas affectés. Motif requis.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [motif], properties: { motif: { type: string } } }
 *     responses:
 *       200: { description: Employeur suspendu. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Employeur déjà suspendu.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *       422:
 *         description: motif est requis.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/companies/{id}/reactivate:
 *   post:
 *     tags: [Admin]
 *     summary: Réactiver un employeur suspendu
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Employeur réactivé. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Employeur déjà actif.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/companies/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Supprimer un employeur
 *     description: Refusé si des salariés ou partenaires y sont encore rattachés — détachez-les d'abord, ou suspendez l'employeur.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Employeur supprimé. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Employeur a des comptes rattachés, ou des données liées.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/employees:
 *   get:
 *     tags: [Admin]
 *     summary: Lister les salariés (circuit d'approbation du rattachement)
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: status, in: query, schema: { type: string, enum: [pending, approved, rejected] } }
 *       - { name: companyId, in: query, schema: { type: string, format: uuid } }
 *       - { name: page, in: query, schema: { type: integer, default: 1 } }
 *     responses:
 *       200:
 *         description: Page de salariés.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Page' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /admin/employees/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Détail d'un salarié
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Fiche salarié détaillée. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   patch:
 *     tags: [Admin]
 *     summary: Modifier la fiche d'un salarié
 *     description: >
 *       employee_status (approbation du rattachement) reste sur le circuit
 *       dédié (approve/reject) — pas modifiable ici.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email: { type: string, format: email }
 *               firstName: { type: string }
 *               lastName: { type: string }
 *               employerId: { type: string, format: uuid }
 *     responses:
 *       200: { description: Fiche mise à jour. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Un compte existe déjà avec cet email.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/employees/{id}/approve:
 *   post:
 *     tags: [Admin]
 *     summary: Approuver le rattachement d'un salarié
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       204: { description: Rattachement approuvé. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 * /admin/employees/{id}/reject:
 *   post:
 *     tags: [Admin]
 *     summary: Rejeter le rattachement d'un salarié
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema: { type: object, properties: { motif: { type: string } } }
 *     responses:
 *       204: { description: Rattachement rejeté. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */

/**
 * @openapi
 * /admin/employees/{id}/credit:
 *   post:
 *     tags: [Admin]
 *     summary: Créditer le solde d'un salarié (abondement)
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amountCents]
 *             properties:
 *               amountCents: { type: integer, minimum: 1 }
 *               motif: { type: string }
 *     responses:
 *       201: { description: Crédit effectué. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: Le rattachement de ce salarié n'est pas encore approuvé.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/partners:
 *   get:
 *     tags: [Admin]
 *     summary: Lister les partenaires (circuit d'agrément)
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: status, in: query, schema: { type: string, enum: [pending, approved, rejected] } }
 *     responses:
 *       200: { description: Liste des partenaires. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /admin/partners/{id}:
 *   get:
 *     tags: [Admin]
 *     summary: Détail d'un partenaire
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Fiche partenaire détaillée. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *   patch:
 *     tags: [Admin]
 *     summary: Modifier la fiche d'un partenaire (tous champs, y compris siren/socialPurpose)
 *     description: >
 *       Seule route où siren et socialPurpose restent modifiables (figés
 *       pour le partenaire lui-même sur PATCH /partner/me) — correction d'un
 *       dossier mal saisi, changement de raison sociale, etc. partners_status
 *       reste sur le circuit d'agrément dédié (approve/reject), pas ici.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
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
 *               siren: { type: string, pattern: '^\\d{9}$' }
 *               socialPurpose: { type: string }
 *     responses:
 *       200:
 *         description: Fiche mise à jour.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/PartnerMeProfile' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: SIREN ou email déjà utilisé.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/partners/{id}/approve:
 *   post:
 *     tags: [Admin]
 *     summary: Approuver l'agrément d'un partenaire
 *     description: Motif requis — pas de validation en un clic.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [motif], properties: { motif: { type: string } } }
 *     responses:
 *       204: { description: Agrément approuvé. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: motif est requis.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 * /admin/partners/{id}/reject:
 *   post:
 *     tags: [Admin]
 *     summary: Rejeter l'agrément d'un partenaire
 *     description: Motif requis — pas de validation en un clic.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [motif], properties: { motif: { type: string } } }
 *     responses:
 *       204: { description: Agrément rejeté. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       422:
 *         description: motif est requis.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: Lister tous les comptes (salariés, partenaires, employeurs)
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: q, in: query, schema: { type: string }, description: "Recherche libre (nom/email)." }
 *       - { name: role, in: query, schema: { type: string, enum: [employee, partner, employer] } }
 *       - { name: status, in: query, schema: { type: string, enum: [active, suspended] } }
 *       - { name: page, in: query, schema: { type: integer, default: 1 } }
 *     responses:
 *       200:
 *         description: Page de comptes, avec compteurs par statut.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Page' } } }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 */

/**
 * @openapi
 * /admin/users/{id}/suspend:
 *   post:
 *     tags: [Admin]
 *     summary: Suspendre un compte
 *     description: Motif requis.
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { type: object, required: [motif], properties: { motif: { type: string } } }
 *     responses:
 *       200: { description: Compte suspendu. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Compte déjà suspendu.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 *       422:
 *         description: motif est requis.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 * /admin/users/{id}/reactivate:
 *   post:
 *     tags: [Admin]
 *     summary: Réactiver un compte suspendu
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Compte réactivé. }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Compte déjà actif.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */

/**
 * @openapi
 * /admin/users/{id}:
 *   delete:
 *     tags: [Admin]
 *     summary: Supprimer un compte (salarié ou partenaire)
 *     description: Refusé pour un compte admin, ou un compte avec un historique de transactions (suspendez-le plutôt).
 *     security: [{ sessionCookie: [] }]
 *     parameters:
 *       - { name: id, in: path, required: true, schema: { type: string, format: uuid } }
 *     responses:
 *       200: { description: Compte supprimé. }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 *       403: { $ref: '#/components/responses/Forbidden' }
 *       404: { $ref: '#/components/responses/NotFound' }
 *       409:
 *         description: Compte admin, historique de transactions, ou données liées.
 *         content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } }
 */
