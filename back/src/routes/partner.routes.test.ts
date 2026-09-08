import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { creditEmployee } from "../services/transaction.service";
import { generateEmployeeQr } from "../services/qr.service";
import { closeDb, makeAdmin, makeCategory, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/partner/me";
const CASHOUT = "/api/v1/partner/cashout";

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
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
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

test("POST /partner/cashout — sans session → 401", async () => {
    const res = await request(app).post(CASHOUT).send({ qrToken: "x", amountCents: 100 });
    assert.equal(res.status, 401);
});

test("POST /partner/cashout — partenaire non approuvé → 422", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 5000, admin.id);
    const qr = await generateEmployeeQr(employee.id);

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 1000 });
    assert.equal(res.status, 422);
});

test("POST /partner/cashout — débite le salarié, crédite la transaction, renvoie le nouveau solde", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 5000, admin.id);
    const qr = await generateEmployeeQr(employee.id);

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 1500 });

    assert.equal(res.status, 201);
    assert.equal(res.body.employeeId, employee.id);
    assert.equal(res.body.balanceCents, 3500);
});

test("POST /partner/cashout — QR déjà utilisé → 409", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 5000, admin.id);
    const qr = await generateEmployeeQr(employee.id);

    const agent = await loginAs(partner.email, partner.password);
    await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 1000 });
    const res = await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 1000 });

    assert.equal(res.status, 409);
});

test("POST /partner/cashout — solde insuffisant → 422", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 1000, admin.id);
    const qr = await generateEmployeeQr(employee.id);

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 5000 });

    assert.equal(res.status, 422);
});
