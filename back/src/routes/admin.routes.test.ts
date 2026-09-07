import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { closeDb, makeAdmin, makeCompany, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const COMPANIES = "/api/v1/admin/companies";
const EMPLOYEES = "/api/v1/admin/employees";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

test("POST /admin/companies — sans session → 401", async () => {
    const res = await request(app).post(COMPANIES).send({ siren: "812456789", companyName: "ACME" });
    assert.equal(res.status, 401);
});

test("POST /admin/companies — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.post(COMPANIES).send({ siren: "812456789", companyName: "ACME" });
    assert.equal(res.status, 403);
});

test("POST /admin/companies — crée l'entreprise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.post(COMPANIES).send({ siren: "812456789", companyName: "Epitech" });

    assert.equal(res.status, 201);
    assert.equal(res.body.siren, "812456789");
    assert.equal(res.body.companyName, "Epitech");
});

test("POST /admin/companies — SIREN en doublon → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makeCompany({ siren: "812456789" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.post(COMPANIES).send({ siren: "812456789", companyName: "Autre nom" });
    assert.equal(res.status, 409);
});

test("GET /admin/employees?status=pending — liste les salariés en attente, toutes entreprises confondues", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const companyA = await makeCompany({ companyName: "Entreprise A" });
    const companyB = await makeCompany({ companyName: "Entreprise B" });
    await makeEmployee({ email: "pending-a@example.test", employerId: companyA.id, employeeStatus: "pending" });
    await makeEmployee({ email: "pending-b@example.test", employerId: companyB.id, employeeStatus: "pending" });
    await makeEmployee({ email: "approved@example.test", employerId: companyA.id, employeeStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${EMPLOYEES}?status=pending`);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
    const emails = res.body.map((e: { email: string }) => e.email).sort();
    assert.deepEqual(emails, ["pending-a@example.test", "pending-b@example.test"]);
});

test("POST /admin/employees/:id/approve — fait passer le salarié en approved", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/approve`);
    assert.equal(res.status, 204);

    const me = await loginAs(employee.email, employee.password);
    const meRes = await me.get("/api/v1/auth/me");
    assert.equal(meRes.body.employee.status, "approved");
});

test("POST /admin/employees/:id/reject — fait passer le salarié en rejected", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/reject`);
    assert.equal(res.status, 204);

    const me = await loginAs(employee.email, employee.password);
    const meRes = await me.get("/api/v1/auth/me");
    assert.equal(meRes.body.employee.status, "rejected");
});

test("POST /admin/employees/:id/approve — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/approve`);
    assert.equal(res.status, 403);
});
