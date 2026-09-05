import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { closeDb, makeEmployee, makePartner, makeUser, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const REQUESTS = "/api/v1/admin/partner-requests";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

async function makeAdmin() {
    return makeUser({ email: "admin@example.test", password: "passphrase-admin", role: "admin" });
}

async function markDocument(partnerId: string, type: "kbis" | "rib" | "urssaf", status: "complet" | "incomplet") {
    await db.query(
        "insert into partner_documents (partner_id, type, status) values ($1, $2, $3)",
        [partnerId, type, status],
    );
}

test("GET /admin/partner-requests — sans session → 401", async () => {
    const res = await request(app).get(REQUESTS);
    assert.equal(res.status, 401);
});

test("GET /admin/partner-requests — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(REQUESTS);
    assert.equal(res.status, 403);
});

test("GET /admin/partner-requests — liste tous les dossiers, compteurs par état", async () => {
    const admin = await makeAdmin();
    await makePartner({ email: "pending@example.test", partnerStatus: "pending" });
    await makePartner({ email: "approved@example.test", partnerStatus: "approved" });
    await makePartner({ email: "rejected@example.test", partnerStatus: "rejected" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(REQUESTS);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 3);
    assert.deepEqual(res.body.counts, { pending: 1, approved: 1, rejected: 1 });
});

test("GET /admin/partner-requests?status=pending — filtre par état", async () => {
    const admin = await makeAdmin();
    await makePartner({ email: "pending@example.test", companyName: "Chez Nous", partnerStatus: "pending" });
    await makePartner({ email: "approved@example.test", partnerStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${REQUESTS}?status=pending`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data[0].raisonSociale, "Chez Nous");
    assert.equal(res.body.data[0].etat, "pending");
});

test("GET /admin/partner-requests — pieces à 'complet' seulement si KBIS+RIB+URSSAF sont complets", async () => {
    const admin = await makeAdmin();
    const complete = await makePartner({ email: "complet@example.test" });
    const incomplete = await makePartner({ email: "incomplet@example.test" });

    await markDocument(complete.id, "kbis", "complet");
    await markDocument(complete.id, "rib", "complet");
    await markDocument(complete.id, "urssaf", "complet");
    await markDocument(incomplete.id, "kbis", "complet");
    await markDocument(incomplete.id, "rib", "incomplet");

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(REQUESTS);

    const byId = (id: string) => res.body.data.find((r: { id: string }) => r.id === id);
    assert.equal(byId(complete.id).pieces, "complet");
    assert.equal(byId(incomplete.id).pieces, "incomplet");
});

test("GET /admin/partner-requests/:id — détail avec la liste des pièces", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test", companyName: "Chez Nous" });
    await markDocument(partner.id, "kbis", "complet");

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${REQUESTS}/${partner.id}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.raisonSociale, "Chez Nous");
    assert.equal(res.body.documents.length, 1);
    assert.equal(res.body.documents[0].type, "kbis");
    assert.equal(res.body.documents[0].status, "complet");
});

test("GET /admin/partner-requests/:id — id inconnu → 404", async () => {
    const admin = await makeAdmin();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${REQUESTS}/00000000-0000-0000-0000-000000000000`);
    assert.equal(res.status, 404);
});

test("POST /admin/partner-requests/:id/approve — approuve, journalise, réactive le compte", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${REQUESTS}/${partner.id}/approve`).send({});

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: partner.id, etat: "approved" });

    const { rows: validations } = await db.query(
        "select agent_id, decision from partner_validations where partner_id = $1",
        [partner.id],
    );
    assert.equal(validations.length, 1);
    assert.equal(validations[0].agent_id, admin.id);
    assert.equal(validations[0].decision, "approved");

    const { rows: auditRows } = await db.query(
        "select action from audit_log where target_id = $1 and target_type = 'partner'",
        [partner.id],
    );
    assert.equal(auditRows[0].action, "partner.approve");
});

test("POST /admin/partner-requests/:id/reject — motif manquant → 422", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${REQUESTS}/${partner.id}/reject`).send({});

    assert.equal(res.status, 422);
});

test("POST /admin/partner-requests/:id/reject — rejette et journalise le motif", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${REQUESTS}/${partner.id}/reject`).send({ motif: "KBIS illisible" });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: partner.id, etat: "rejected" });

    const { rows } = await db.query(
        "select decision, motif from partner_validations where partner_id = $1",
        [partner.id],
    );
    assert.equal(rows[0].decision, "rejected");
    assert.equal(rows[0].motif, "KBIS illisible");
});

test("POST /admin/partner-requests/:id/approve — dossier déjà traité → 409", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test", partnerStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${REQUESTS}/${partner.id}/approve`).send({});

    assert.equal(res.status, 409);
});
