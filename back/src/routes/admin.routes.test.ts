import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { closeDb, makeEmployee, makePartner, makeUser, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const USERS = "/api/v1/admin/users";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

async function makeAdmin() {
    return makeUser({ email: "admin@example.test", password: "passphrase-admin", role: "admin" });
}

test("GET /admin/users — sans session → 401", async () => {
    const res = await request(app).get(USERS);
    assert.equal(res.status, 401);
});

test("GET /admin/users — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(USERS);
    assert.equal(res.status, 403);
});

test("GET /admin/users — liste salariés + partenaires, pas les admins", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        companyName: "Boulangerie Vasseur",
        siren: "812456789",
    });
    await makeEmployee({ email: "employee@example.test", partnerId: partner.id });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(USERS);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 2);
    assert.equal(res.body.counts.total, 2);
    const partnerRow = res.body.data.find((u: { type: string }) => u.type === "partner");
    assert.deepEqual(partnerRow, {
        id: partnerRow.id,
        nom: "Boulangerie Vasseur",
        identifiant: "812456789",
        type: "partner",
        cree: partnerRow.cree,
        etat: "active",
    });
    const employeeRow = res.body.data.find((u: { type: string }) => u.type === "employee");
    assert.equal(employeeRow.nom, "employee@example.test");
    assert.equal(employeeRow.identifiant, "employee@example.test");
});

test("GET /admin/users?role=partner — filtre par type", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test" });
    await makeEmployee({ email: "employee@example.test", partnerId: partner.id });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${USERS}?role=partner`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].type, "partner");
});

test("GET /admin/users?status=suspended — filtre par statut, les compteurs restent globaux", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "employer@example.test" });
    await makeEmployee({ email: "active@example.test", status: "active", partnerId: partner.id });
    await makeEmployee({ email: "suspended@example.test", status: "suspended", partnerId: partner.id });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${USERS}?status=suspended`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data[0].etat, "suspended");
    assert.deepEqual(res.body.counts, { total: 3, active: 2, suspended: 1 });
});

test("GET /admin/users?q= — cherche sur l'email ou le SIREN, insensible à la casse", async () => {
    const admin = await makeAdmin();
    await makePartner({ email: "vasseur@example.test", companyName: "Boulangerie Vasseur", siren: "812456789" });
    await makePartner({ email: "autre@example.test", companyName: "Autre Commerce", siren: "999999999" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${USERS}?q=VASSEUR`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].nom, "Boulangerie Vasseur");
});

test("POST /admin/users/:id/suspend — motif manquant → 422", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/suspend`).send({});

    assert.equal(res.status, 422);
});

test("POST /admin/users/:id/suspend — suspend, journalise, coupe l'accès à la requête suivante", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    // Session ouverte AVANT la suspension : checkAccountActive doit la couper
    // à la requête suivante, pas seulement empêcher une future connexion.
    const employeeAgent = await loginAs(employee.email, employee.password);

    const adminAgent = await loginAs(admin.email, admin.password);
    const res = await adminAgent.post(`${USERS}/${employee.id}/suspend`).send({ motif: "fraude suspectée" });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employee.id, etat: "suspended" });

    const { rows } = await db.query(
        "select agent_user_id, action, target_type, target_id, motif from audit_log where target_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].agent_user_id, admin.id);
    assert.equal(rows[0].action, "account.suspend");
    assert.equal(rows[0].target_type, "user");
    assert.equal(rows[0].motif, "fraude suspectée");

    const me = await employeeAgent.get("/api/v1/auth/me");
    assert.equal(me.status, 403);
});

test("POST /admin/users/:id/suspend — déjà suspendu → 409", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({ email: "employee@example.test", status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/suspend`).send({ motif: "déjà fait" });

    assert.equal(res.status, 409);
});

test("POST /admin/users/:id/suspend — id inconnu → 404", async () => {
    const admin = await makeAdmin();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .post(`${USERS}/00000000-0000-0000-0000-000000000000/suspend`)
        .send({ motif: "test" });

    assert.equal(res.status, 404);
});

test("POST /admin/users/:id/reactivate — réactive et journalise sans motif obligatoire", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({ email: "employee@example.test", status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/reactivate`).send({});

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employee.id, etat: "active" });

    const { rows } = await db.query("select action from audit_log where target_id = $1", [employee.id]);
    assert.equal(rows[0].action, "account.reactivate");
});

test("POST /admin/users/:id/reactivate — déjà actif → 409", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({ email: "employee@example.test", status: "active" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/reactivate`).send({});

    assert.equal(res.status, 409);
});
