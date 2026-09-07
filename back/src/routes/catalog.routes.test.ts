import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { closeDb, makeCategory, makePartner, makeUser, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const CATALOG = "/api/v1/catalog";
const LOGIN = "/api/v1/auth/login";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

test("GET /catalog — sans session → 401", async () => {
    const res = await request(app).get(CATALOG);
    assert.equal(res.status, 401);
});

test("GET /catalog — ne renvoie que les partenaires approuvés par défaut", async () => {
    const employee = await makeUser({ email: "employee@example.test", password: "passphrase-employee" });
    await makePartner({ email: "approved@example.test", companyName: "Le Cadran", partnerStatus: "approved" });
    await makePartner({ email: "pending@example.test", companyName: "Chez Nous", partnerStatus: "pending" });
    await makePartner({
        email: "suspended-account@example.test",
        companyName: "Suspendu",
        partnerStatus: "approved",
        status: "suspended",
    });

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.get(CATALOG);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.deepEqual(res.body.data, [
        { nom: "Le Cadran", secteur: null, commune: "Lille", etat: "approved" },
    ]);
    assert.equal(res.body.page, 1);
    assert.equal(res.body.limit, 25);
});

test("GET /catalog?secteur= — filtre par nom de catégorie", async () => {
    const employee = await makeUser({ email: "employee@example.test", password: "passphrase-employee" });
    const restauration = await makeCategory("Restauration");
    await makeCategory("Presse");
    await makePartner({
        email: "resto@example.test",
        companyName: "Le Cadran",
        partnerStatus: "approved",
        categoryId: restauration.id,
    });
    await makePartner({ email: "presse@example.test", companyName: "Le Kiosque", partnerStatus: "approved" });

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.get(`${CATALOG}?secteur=Restauration`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].nom, "Le Cadran");
    assert.equal(res.body.data[0].secteur, "Restauration");
});

test("GET /catalog?q= — filtre par nom (insensible à la casse)", async () => {
    const employee = await makeUser({ email: "employee@example.test", password: "passphrase-employee" });
    await makePartner({ email: "resto@example.test", companyName: "Le Cadran", partnerStatus: "approved" });
    await makePartner({ email: "kiosque@example.test", companyName: "Le Kiosque", partnerStatus: "approved" });

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.get(`${CATALOG}?q=cadran`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].nom, "Le Cadran");
});

test("GET /catalog?includeInactive=true — ignoré pour un rôle non admin", async () => {
    const employee = await makeUser({ email: "employee@example.test", password: "passphrase-employee" });
    await makePartner({ email: "pending@example.test", companyName: "Chez Nous", partnerStatus: "pending" });

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.get(`${CATALOG}?includeInactive=true`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 0);
});

test("GET /catalog?includeInactive=true — montre aussi les pending pour un admin", async () => {
    const admin = await makeUser({ email: "admin@example.test", password: "passphrase-admin", role: "admin" });
    await makePartner({ email: "pending@example.test", companyName: "Chez Nous", partnerStatus: "pending" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${CATALOG}?includeInactive=true`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data[0].etat, "pending");
});
