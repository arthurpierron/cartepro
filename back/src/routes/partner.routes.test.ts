import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { closeDb, makeCategory, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/partner/me";
const EMPLOYEES = "/api/v1/partner/employees";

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

test("GET /partner/employees — sans session → 401", async () => {
    const res = await request(app).get(EMPLOYEES);
    assert.equal(res.status, 401);
});

test("GET /partner/employees — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(EMPLOYEES);
    assert.equal(res.status, 403);
});

test("GET /partner/employees — liste seulement les salariés de ce partenaire", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const otherPartner = await makePartner({ email: "other-partner@example.test", password: "passphrase-other" });
    await makeEmployee({ email: "mine@example.test", partnerId: partner.id });
    await makeEmployee({ email: "not-mine@example.test", partnerId: otherPartner.id });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.get(EMPLOYEES);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].email, "mine@example.test");
    assert.equal(res.body[0].status, "pending");
});

test("GET /partner/employees?status=approved — filtre par statut", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    await makeEmployee({ email: "pending@example.test", partnerId: partner.id, employeeStatus: "pending" });
    await makeEmployee({ email: "approved@example.test", partnerId: partner.id, employeeStatus: "approved" });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.get(`${EMPLOYEES}?status=approved`);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].email, "approved@example.test");
});

test("POST /partner/employees/:id/approve — fait passer le salarié en approved", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test", partnerId: partner.id });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/approve`);
    assert.equal(res.status, 204);

    const check = await agent.get(EMPLOYEES);
    assert.equal(check.body[0].status, "approved");
});

test("POST /partner/employees/:id/reject — fait passer le salarié en rejected", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test", partnerId: partner.id });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/reject`);
    assert.equal(res.status, 204);

    const check = await agent.get(EMPLOYEES);
    assert.equal(check.body[0].status, "rejected");
});

test("POST /partner/employees/:id/approve — refuse un salarié d'un autre partenaire", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const otherPartner = await makePartner({ email: "other-partner@example.test", password: "passphrase-other" });
    const employee = await makeEmployee({ email: "not-mine@example.test", partnerId: otherPartner.id });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/approve`);

    assert.equal(res.status, 404);
});

test("GET /auth/me — reflète le statut d'affiliation après approbation", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test", partnerId: partner.id });

    const partnerAgent = await loginAs(partner.email, partner.password);
    await partnerAgent.post(`${EMPLOYEES}/${employee.id}/approve`);

    const employeeAgent = await loginAs(employee.email, employee.password);
    const me = await employeeAgent.get("/api/v1/auth/me");

    assert.equal(me.body.employee.status, "approved");
});
