import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { creditEmployee } from "../services/transaction.service";
import { closeDb, makeAdmin, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/employees/me";
const QR_CODE = "/api/v1/employees/me/qr-code";
const BALANCE = "/api/v1/employees/me/balance";
const TRANSACTIONS = "/api/v1/employees/me/transactions";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

test("PATCH /employees/me — sans session → 401", async () => {
    const res = await request(app).patch(ME).send({ email: "new@example.test" });
    assert.equal(res.status, 401);
});

test("PATCH /employees/me — met à jour l'email, journalise", async () => {
    const employee = await makeEmployee({
        email: "old@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.patch(ME).send({ email: "new@example.test" });

    assert.equal(res.status, 200);
    assert.equal(res.body.email, "new@example.test");

    const check = await agent.get("/api/v1/auth/me");
    assert.equal(check.body.email, "new@example.test");

    const { rows } = await db.query(
        "select actor_id, actor_role, action, payload from audit_log where actor_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_role, "employee");
    assert.equal(rows[0].action, "account.update");
    assert.equal(rows[0].payload.email, "new@example.test");
});

test("PATCH /employees/me — email invalide → 400", async () => {
    const employee = await makeEmployee({ password: "passphrase-employee", employeeStatus: "approved" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.patch(ME).send({ email: "pas-un-email" });
    assert.equal(res.status, 400);
});

test("PATCH /employees/me — tente de modifier firstName → 400", async () => {
    const employee = await makeEmployee({ password: "passphrase-employee", employeeStatus: "approved" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.patch(ME).send({ email: "ok@example.test", firstName: "Autre" });
    assert.equal(res.status, 400);
});

test("PATCH /employees/me — email déjà utilisé par un autre compte → 409", async () => {
    await makeEmployee({ email: "prise@example.test" });
    const employee = await makeEmployee({ password: "passphrase-employee", employeeStatus: "approved" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.patch(ME).send({ email: "prise@example.test" });
    assert.equal(res.status, 409);
});

test("PATCH /employees/me — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ email: "ok@example.test" });
    assert.equal(res.status, 403);
});

test("DELETE /employees/me — sans session → 401", async () => {
    const res = await request(app).delete(ME);
    assert.equal(res.status, 401);
});

test("DELETE /employees/me — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.delete(ME);
    assert.equal(res.status, 403);
});

test("DELETE /employees/me — supprime le compte, journalise et déconnecte", async () => {
    const employee = await makeEmployee({ password: "passphrase-employee", employeeStatus: "approved" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.delete(ME);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employee.id });

    const { rows: userRows } = await db.query("select 1 from users where id = $1", [employee.id]);
    assert.equal(userRows.length, 0);

    const { rows } = await db.query(
        "select actor_id, actor_role, action, target_type, payload from audit_log where target_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, null);
    assert.equal(rows[0].actor_role, "employee");
    assert.equal(rows[0].action, "account.delete");
    assert.equal(rows[0].payload.role, "employee");

    const me = await agent.get("/api/v1/auth/me");
    assert.equal(me.status, 401);
});

test("DELETE /employees/me — historique de transactions → 409", async () => {
    const employee = await makeEmployee({ password: "passphrase-employee", employeeStatus: "approved" });
    await creditEmployee(employee.id, 5000, (await makeAdmin()).id);
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.delete(ME);

    assert.equal(res.status, 409);
    const { rows } = await db.query("select 1 from users where id = $1", [employee.id]);
    assert.equal(rows.length, 1);
});

test("POST /me/qr-code — sans session → 401", async () => {
    const res = await request(app).post(QR_CODE);
    assert.equal(res.status, 401);
});

test("POST /me/qr-code — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email: partner.email, password: partner.password });

    const res = await agent.post(QR_CODE);
    assert.equal(res.status, 403);
});

test("POST /me/qr-code — salarié connecté → renvoie un QR signé", async () => {
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email: employee.email, password: employee.password });

    const res = await agent.post(QR_CODE);

    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, "string");
    assert.equal(typeof res.body.jti, "string");
    assert.equal(res.body.expiresIn, 5 * 60);
    assert.match(res.body.qrImage, /^data:image\/png;base64,/);
    assert.match(res.body.code, /^\d{8}$/);
});

test("GET /me/balance — sans session → 401", async () => {
    const res = await request(app).get(BALANCE);
    assert.equal(res.status, 401);
});

test("GET /me/balance — solde à 0 sans transaction", async () => {
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(BALANCE);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { balanceCents: 0 });
});

test("GET /me/balance — reflète crédits moins débits", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    await creditEmployee(employee.id, 5000, admin.id);
    await creditEmployee(employee.id, 2000, admin.id);

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.get(BALANCE);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { balanceCents: 7000 });
});

test("GET /:id/balance — sans session → 401", async () => {
    const employee = await makeEmployee({ email: "employee@example.test" });
    const res = await request(app).get(`/api/v1/employees/${employee.id}/balance`);
    assert.equal(res.status, 401);
});

test("GET /:id/balance — connecté en tant que salarié (même sur soi-même) → 403", async () => {
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(`/api/v1/employees/${employee.id}/balance`);
    assert.equal(res.status, 403);
});

test("GET /:id/balance — admin consulte le solde d'un salarié quelconque", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 4200, admin.id);

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`/api/v1/employees/${employee.id}/balance`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { balanceCents: 4200 });
});

test("GET /:id/balance — id inconnu → 404", async () => {
    const admin = await makeAdmin();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get("/api/v1/employees/00000000-0000-0000-0000-000000000000/balance");
    assert.equal(res.status, 404);
});

test("GET /me/transactions — sans session → 401", async () => {
    const res = await request(app).get(TRANSACTIONS);
    assert.equal(res.status, 401);
});

test("GET /me/transactions — liste triée du plus récent au plus ancien", async () => {
    const admin = await makeAdmin();
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    await creditEmployee(employee.id, 3000, admin.id, "premier abondement");
    await creditEmployee(employee.id, 1500, admin.id, "second abondement");

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.get(TRANSACTIONS);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 2);
    assert.equal(res.body.data.length, 2);
    assert.equal(res.body.data[0].amountCents, 1500);
    assert.equal(res.body.data[0].type, "credit");
    assert.equal(res.body.data[0].etat, "validated");
    assert.equal(res.body.data[1].amountCents, 3000);
});

test("GET /me/transactions — inclut les tentatives d'encaissement refusées", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        companyName: "Le Cadran",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    await creditEmployee(employee.id, 1000, admin.id);

    const employeeAgent = await loginAs(employee.email, employee.password);
    const qr = await employeeAgent.post(QR_CODE);
    const partnerAgent = await loginAs(partner.email, partner.password);
    const refused = await partnerAgent
        .post("/api/v1/partner/cashout")
        .send({ qrToken: qr.body.token, amountCents: 999999 });
    assert.equal(refused.status, 422);

    const res = await employeeAgent.get(TRANSACTIONS);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 2);
    const refusedEntry = res.body.data.find((t: { etat: string }) => t.etat === "refused");
    assert.ok(refusedEntry);
    assert.equal(refusedEntry.type, "debit");
    assert.equal(refusedEntry.amountCents, 999999);
    assert.equal(refusedEntry.partnerName, "Le Cadran");
});

test("POST /me/qr-code — une suspension en cours de session coupe l'accès", async () => {
    const employee = await makeEmployee({
        email: "suspendu@example.test",
        password: "passphrase-suspendu",
        employeeStatus: "approved",
    });
    const agent = request.agent(app);
    const login = await agent.post(LOGIN).send({ email: employee.email, password: employee.password });
    assert.equal(login.status, 200);

    await db.query("update users set user_status = 'suspended' where email = $1", [employee.email]);

    const res = await agent.post(QR_CODE);
    assert.equal(res.status, 403);
});
