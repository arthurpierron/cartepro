import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { closeDb, makeCategory, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/partner/me";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

test("GET /partner/me — sans session → 401", async () => {
    const res = await request(app).get(ME);
    assert.equal(res.status, 401);
});

test("GET /partner/me — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(ME);
    assert.equal(res.status, 403);
});

test("GET /partner/me — profil complet, secteur et dates au format ISO", async () => {
    const restauration = await makeCategory("Restauration");
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        companyName: "Boulangerie Vasseur",
        companyLocation: "24 rue Paul Bert, 69003 Lyon",
        siren: "812456789",
        partnerStatus: "approved",
        categoryId: restauration.id,
        iban: "FR7630004008280001234567890",
        agreedAt: "2025-03-14",
        renewalAt: "2027-03-14",
        dossierRef: "PA-2025-04412",
    });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.get(ME);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        raisonSociale: "Boulangerie Vasseur",
        siren: "812456789",
        adresse: "24 rue Paul Bert, 69003 Lyon",
        secteur: "Restauration",
        iban: "FR7630004008280001234567890",
        courriel: "partner@example.test",
        agrement: {
            etat: "approved",
            delivreLe: "2025-03-14",
            renouvellementLe: "2027-03-14",
            referenceDossier: "PA-2025-04412",
        },
    });
});

test("GET /partner/me — champs optionnels à null pour un partenaire pré-existant incomplet", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.get(ME);

    assert.equal(res.status, 200);
    assert.equal(res.body.secteur, null);
    assert.equal(res.body.iban, null);
    assert.deepEqual(res.body.agrement, {
        etat: "pending",
        delivreLe: null,
        renouvellementLe: null,
        referenceDossier: null,
    });
});
