import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { closeDb, makeAdmin, makeCompany, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const COMPANIES = "/api/v1/admin/companies";
const EMPLOYEES = "/api/v1/admin/employees";
const PARTNERS = "/api/v1/admin/partners";
const USERS = "/api/v1/admin/users";
const STATS = "/api/v1/admin/stats";

async function loginAs(email: string, password: string) {
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email, password });
    return agent;
}

test("GET /admin/stats — sans session → 401", async () => {
    const res = await request(app).get(`${STATS}?period=month`);
    assert.equal(res.status, 401);
});

test("GET /admin/stats — period invalide → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${STATS}?period=week`);
    assert.equal(res.status, 400);
});

test("GET /admin/stats?period=month — crédits donnés/consommés du mois, ignore le hors-période", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    const partner = await makePartner({ email: "partner@example.test", partnerStatus: "approved" });

    // abondement ce mois-ci (credit)
    await db.query(
        `insert into transactions (employee_id, amount_cents, type, created_at)
         values ($1, 5000, 'credit', now())`,
        [employee.id],
    );
    // encaissement ce mois-ci (debit)
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 1200, 'debit', now())`,
        [employee.id, partner.id],
    );
    // les deux, mais hors période (mois dernier) — ne doivent pas compter
    await db.query(
        `insert into transactions (employee_id, amount_cents, type, created_at)
         values ($1, 99999, 'credit', now() - interval '2 months')`,
        [employee.id],
    );
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 88888, 'debit', now() - interval '2 months')`,
        [employee.id, partner.id],
    );

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${STATS}?period=month`);

    assert.equal(res.status, 200);
    assert.equal(res.body.period, "month");
    assert.equal(res.body.creditsGivenCents, 5000);
    assert.equal(res.body.creditsConsumedCents, 1200);
});

test("GET /admin/stats — partnersTotal ne compte que les partenaires agréés, employeesTotal les compte tous, sans filtre de période", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makePartner({ email: "approved1@example.test", partnerStatus: "approved" });
    await makePartner({ email: "approved2@example.test", partnerStatus: "approved" });
    await makePartner({ email: "pending@example.test", partnerStatus: "pending" });
    await makeEmployee({ email: "pending-emp@example.test", employeeStatus: "pending" });
    await makeEmployee({ email: "approved-emp@example.test", employeeStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${STATS}?period=year`);

    assert.equal(res.status, 200);
    assert.equal(res.body.partnersTotal, 2);
    assert.equal(res.body.employeesTotal, 2);
});

test("GET /admin/stats?period=quarter — 200, réponse bien formée", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${STATS}?period=quarter`);
    assert.equal(res.status, 200);
    assert.equal(res.body.period, "quarter");
    assert.equal(res.body.creditsGivenCents, 0);
    assert.equal(res.body.creditsConsumedCents, 0);
    assert.equal(res.body.partnersTotal, 0);
    assert.equal(res.body.employeesTotal, 0);
    assert.equal(res.body.breakdown.length, 3);
    assert.ok(res.body.breakdown.every((b: { totalCents: number; count: number }) => b.totalCents === 0 && b.count === 0));
    assert.equal(res.body.regionBreakdown.length, 18);
    assert.ok(
        res.body.regionBreakdown.every((b: { totalCents: number; count: number }) => b.totalCents === 0 && b.count === 0),
    );
});

test("GET /admin/stats?period=month — regionBreakdown agrège les encaissements par région du partenaire", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    const partnerBretagne = await makePartner({
        email: "partner-bretagne@example.test",
        partnerStatus: "approved",
        location: "Bretagne",
    });
    const partnerCorse = await makePartner({
        email: "partner-corse@example.test",
        partnerStatus: "approved",
        location: "Corse",
    });

    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 1000, 'debit', now())`,
        [employee.id, partnerBretagne.id],
    );
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 2500, 'debit', now())`,
        [employee.id, partnerBretagne.id],
    );
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 700, 'debit', now())`,
        [employee.id, partnerCorse.id],
    );

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${STATS}?period=month`);

    assert.equal(res.status, 200);
    const regions: { region: string; totalCents: number; count: number }[] = res.body.regionBreakdown;
    assert.equal(regions.length, 18);
    const bretagne = regions.find((r) => r.region === "Bretagne");
    assert.deepEqual(bretagne, { region: "Bretagne", totalCents: 3500, count: 2 });
    const corse = regions.find((r) => r.region === "Corse");
    assert.deepEqual(corse, { region: "Corse", totalCents: 700, count: 1 });
    const untouched = regions.find((r) => r.region === "Guyane");
    assert.deepEqual(untouched, { region: "Guyane", totalCents: 0, count: 0 });
});

test("GET /admin/stats?period=month — breakdown agrège les encaissements de tous les partenaires", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    const partnerA = await makePartner({ email: "partner-a@example.test", partnerStatus: "approved" });
    const partnerB = await makePartner({ email: "partner-b@example.test", partnerStatus: "approved" });

    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 1000, 'debit', now())`,
        [employee.id, partnerA.id],
    );
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 2500, 'debit', now())`,
        [employee.id, partnerB.id],
    );

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${STATS}?period=month`);

    assert.equal(res.status, 200);
    const sumCents = res.body.breakdown.reduce((acc: number, b: { totalCents: number }) => acc + b.totalCents, 0);
    assert.equal(sumCents, 3500);
});

test("POST /admin/companies — sans session → 401", async () => {
    const res = await request(app).post(COMPANIES).send({ siren: "812456789", companyName: "ACME" });
    assert.equal(res.status, 401);
});

test("POST /admin/companies — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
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

test("GET /admin/companies — sans session → 401", async () => {
    const res = await request(app).get(COMPANIES);
    assert.equal(res.status, 401);
});

test("GET /admin/companies — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.get(COMPANIES);
    assert.equal(res.status, 403);
});

test("GET /admin/companies — liste toutes les entreprises, y compris celles créées par l'inscription d'un partenaire", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makeCompany({ companyName: "Créée par un admin", siren: "111111111" });
    await makePartner({ email: "partner@example.test", companyName: "Boulangerie Vasseur", siren: "812456789" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(COMPANIES);

    assert.equal(res.status, 200);
    const names = res.body.map((c: { companyName: string }) => c.companyName).sort();
    assert.deepEqual(names, ["Boulangerie Vasseur", "Créée par un admin"]);
});

test("GET /admin/companies — liste triée par nom, pour le regroupement par entreprise à l'abondement", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makeCompany({ siren: "812456789", companyName: "Zoo Corp" });
    await makeCompany({ siren: "812456790", companyName: "ACME Corp" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(COMPANIES);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 2);
    assert.deepEqual(
        res.body.map((c: { companyName: string }) => c.companyName),
        ["ACME Corp", "Zoo Corp"],
    );
    assert.equal(res.body[0].siren, "812456790");
    assert.ok(res.body[0].id);
});

test("POST /admin/companies/:id/suspend — motif manquant → 422", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany();

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${COMPANIES}/${employer.id}/suspend`).send({});

    assert.equal(res.status, 422);
});

test("POST /admin/companies/:id/suspend — suspend et journalise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany();

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${COMPANIES}/${employer.id}/suspend`).send({ motif: "convention arrivée à terme" });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employer.id, etat: "suspended" });

    const { rows } = await db.query(
        "select actor_id, action, target_type, target_id, payload from audit_log where target_id = $1",
        [employer.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].action, "employer.suspend");
    assert.equal(rows[0].target_type, "company");
    assert.equal(rows[0].payload.motif, "convention arrivée à terme");
});

test("POST /admin/companies/:id/suspend — déjà suspendu → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany({ status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${COMPANIES}/${employer.id}/suspend`).send({ motif: "déjà fait" });

    assert.equal(res.status, 409);
});

test("POST /admin/companies/:id/suspend — id inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .post(`${COMPANIES}/00000000-0000-0000-0000-000000000000/suspend`)
        .send({ motif: "test" });

    assert.equal(res.status, 404);
});

test("POST /admin/companies/:id/reactivate — réactive et journalise sans motif obligatoire", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany({ status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${COMPANIES}/${employer.id}/reactivate`).send({});

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employer.id, etat: "active" });

    const { rows } = await db.query("select action from audit_log where target_id = $1", [employer.id]);
    assert.equal(rows[0].action, "employer.reactivate");
});

test("POST /admin/companies/:id/reactivate — déjà actif → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany();

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${COMPANIES}/${employer.id}/reactivate`).send({});

    assert.equal(res.status, 409);
});

test("DELETE /admin/companies/:id — sans session → 401", async () => {
    const employer = await makeCompany();
    const res = await request(app).delete(`${COMPANIES}/${employer.id}`);
    assert.equal(res.status, 401);
});

test("DELETE /admin/companies/:id — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const employer = await makeCompany();
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.delete(`${COMPANIES}/${employer.id}`);
    assert.equal(res.status, 403);
});

test("DELETE /admin/companies/:id — supprime et journalise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany();

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.delete(`${COMPANIES}/${employer.id}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employer.id });

    const { rows: companyRows } = await db.query("select 1 from companies where company_id = $1", [employer.id]);
    assert.equal(companyRows.length, 0);

    const { rows } = await db.query(
        "select actor_id, action, target_type, target_id from audit_log where target_id = $1",
        [employer.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].action, "employer.delete");
    assert.equal(rows[0].target_type, "company");
});

test("DELETE /admin/companies/:id — id inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.delete(`${COMPANIES}/00000000-0000-0000-0000-000000000000`);
    assert.equal(res.status, 404);
});

test("DELETE /admin/companies/:id — des salariés y sont rattachés → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany();
    await makeEmployee({ email: "employee@example.test", employerId: employer.id });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.delete(`${COMPANIES}/${employer.id}`);

    assert.equal(res.status, 409);
    const { rows } = await db.query("select 1 from companies where company_id = $1", [employer.id]);
    assert.equal(rows.length, 1);
});

test("GET /admin/companies/:id/employees — sans session → 401", async () => {
    const company = await makeCompany();
    const res = await request(app).get(`${COMPANIES}/${company.id}/employees`);
    assert.equal(res.status, 401);
});

test("GET /admin/companies/:id/employees — nom, prénom, email, tout statut confondu", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const companyA = await makeCompany({ companyName: "Entreprise A" });
    const companyB = await makeCompany({ companyName: "Entreprise B" });
    await makeEmployee({
        email: "pending@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        employerId: companyA.id,
        employeeStatus: "pending",
    });
    await makeEmployee({
        email: "approved@example.test",
        firstName: "Marie",
        lastName: "Curie",
        employerId: companyA.id,
        employeeStatus: "approved",
    });
    await makeEmployee({ email: "other-company@example.test", employerId: companyB.id });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${COMPANIES}/${companyA.id}/employees`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 2);
    assert.equal(res.body.page, 1);
    assert.equal(res.body.limit, 5);
    assert.equal(res.body.data.length, 2);
    const names = res.body.data
        .map((e: { firstName: string; lastName: string }) => `${e.firstName} ${e.lastName}`)
        .sort();
    assert.deepEqual(names, ["Jean Dupont", "Marie Curie"]);
    assert.ok(res.body.data.every((e: { email: string }) => typeof e.email === "string" && e.email.includes("@")));
});

test("GET /admin/companies/:id/employees — pagination : 5 par page, page 2 renvoie le reste", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const company = await makeCompany();
    for (let i = 0; i < 7; i++) {
        await makeEmployee({ email: `employee-${i}@example.test`, employerId: company.id });
    }

    const agent = await loginAs(admin.email, admin.password);

    const page1 = await agent.get(`${COMPANIES}/${company.id}/employees?page=1`);
    assert.equal(page1.status, 200);
    assert.equal(page1.body.total, 7);
    assert.equal(page1.body.limit, 5);
    assert.equal(page1.body.data.length, 5);

    const page2 = await agent.get(`${COMPANIES}/${company.id}/employees?page=2`);
    assert.equal(page2.status, 200);
    assert.equal(page2.body.total, 7);
    assert.equal(page2.body.data.length, 2);
});

test("GET /admin/companies/:id/employees — id malformé → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${COMPANIES}/not-a-uuid/employees`);
    assert.equal(res.status, 400);
});

test("GET /admin/companies/:id/employees — entreprise sans salarié → liste vide", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const company = await makeCompany();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${COMPANIES}/${company.id}/employees`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
    assert.equal(res.body.total, 0);
});

test("GET /admin/employees/:id — sans session → 401", async () => {
    const employee = await makeEmployee();
    const res = await request(app).get(`${EMPLOYEES}/${employee.id}`);
    assert.equal(res.status, 401);
});

test("GET /admin/employees/:id — fiche complète du salarié", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const company = await makeCompany({ siren: "812456789", companyName: "ACME Corp" });
    const employee = await makeEmployee({
        email: "employee@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        employerId: company.id,
        employeeStatus: "approved",
    });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${EMPLOYEES}/${employee.id}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        id: employee.id,
        email: "employee@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        status: "approved",
        companyId: company.id,
        companyName: "ACME Corp",
        companySiren: "812456789",
        createdAt: res.body.createdAt,
    });
    assert.ok(res.body.createdAt);
});

test("GET /admin/employees/:id — id malformé → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${EMPLOYEES}/not-a-uuid`);
    assert.equal(res.status, 400);
});

test("GET /admin/employees/:id — inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${EMPLOYEES}/00000000-0000-0000-0000-000000000000`);
    assert.equal(res.status, 404);
});

test("PATCH /admin/employees/:id — sans session → 401", async () => {
    const employee = await makeEmployee();
    const res = await request(app).patch(`${EMPLOYEES}/${employee.id}`).send({ firstName: "Paul" });
    assert.equal(res.status, 401);
});

test("PATCH /admin/employees/:id — met à jour nom, prénom, email et entreprise, journalise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const companyA = await makeCompany({ siren: "111111111", companyName: "Entreprise A" });
    const companyB = await makeCompany({ siren: "222222222", companyName: "Entreprise B" });
    const employee = await makeEmployee({
        email: "old@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        employerId: companyA.id,
        employeeStatus: "approved",
    });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.patch(`${EMPLOYEES}/${employee.id}`).send({
        email: "new@example.test",
        firstName: "Paul",
        lastName: "Martin",
        employerId: companyB.id,
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.email, "new@example.test");
    assert.equal(res.body.firstName, "Paul");
    assert.equal(res.body.lastName, "Martin");
    assert.equal(res.body.companyId, companyB.id);
    assert.equal(res.body.status, "approved"); // employee_status inchangé par ce endpoint

    const { rows } = await db.query(
        "select actor_id, actor_role, action, payload from audit_log where target_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].actor_role, "admin");
    assert.equal(rows[0].action, "account.update");
    assert.equal(rows[0].payload.firstName, "Paul");
});

test("PATCH /admin/employees/:id — inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .patch(`${EMPLOYEES}/00000000-0000-0000-0000-000000000000`)
        .send({ firstName: "Paul" });
    assert.equal(res.status, 404);
});

test("PATCH /admin/employees/:id — employerId inconnu → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .patch(`${EMPLOYEES}/${employee.id}`)
        .send({ employerId: "00000000-0000-0000-0000-000000000000" });
    assert.equal(res.status, 400);
});

test("PATCH /admin/employees/:id — aucun champ → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.patch(`${EMPLOYEES}/${employee.id}`).send({});
    assert.equal(res.status, 400);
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
    assert.equal(res.body.total, 2);
    assert.equal(res.body.data.length, 2);
    const emails = res.body.data.map((e: { email: string }) => e.email).sort();
    assert.deepEqual(emails, ["pending-a@example.test", "pending-b@example.test"]);
});

test("GET /admin/employees — sans status, renvoie tous les salariés quel que soit leur statut", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makeEmployee({ email: "pending@example.test", employeeStatus: "pending" });
    await makeEmployee({ email: "approved@example.test", employeeStatus: "approved" });
    await makeEmployee({ email: "rejected@example.test", employeeStatus: "rejected" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(EMPLOYEES);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 3);
    assert.equal(res.body.data.length, 3);
});

test("GET /admin/employees — pagination : 10 par page, page 2 renvoie le reste", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    for (let i = 0; i < 12; i++) {
        await makeEmployee({ email: `salarie-${i}@example.test`, employeeStatus: "pending" });
    }

    const agent = await loginAs(admin.email, admin.password);

    const page1 = await agent.get(`${EMPLOYEES}?status=pending&page=1`);
    assert.equal(page1.status, 200);
    assert.equal(page1.body.total, 12);
    assert.equal(page1.body.page, 1);
    assert.equal(page1.body.limit, 10);
    assert.equal(page1.body.data.length, 10);

    const page2 = await agent.get(`${EMPLOYEES}?status=pending&page=2`);
    assert.equal(page2.status, 200);
    assert.equal(page2.body.total, 12);
    assert.equal(page2.body.page, 2);
    assert.equal(page2.body.data.length, 2);

    const idsPage1 = page1.body.data.map((e: { id: string }) => e.id);
    const idsPage2 = page2.body.data.map((e: { id: string }) => e.id);
    assert.equal(idsPage1.filter((id: string) => idsPage2.includes(id)).length, 0);
});

test("GET /admin/employees — page absente → page 1 par défaut", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makeEmployee({ email: "salarie@example.test", employeeStatus: "pending" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${EMPLOYEES}?status=pending`);

    assert.equal(res.status, 200);
    assert.equal(res.body.page, 1);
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

    const { rows } = await db.query("select employee_status from employees where user_id = $1", [
        employee.id,
    ]);
    assert.equal(rows[0].employee_status, "rejected");
});

test("POST /admin/employees/:id/approve — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/approve`);
    assert.equal(res.status, 403);
});

test("POST /admin/employees/:id/credit — salarié non approuvé → 422", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/credit`).send({ amountCents: 5000 });
    assert.equal(res.status, 422);
});

test("POST /admin/employees/:id/credit — crédite le salarié et journalise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent
        .post(`${EMPLOYEES}/${employee.id}/credit`)
        .send({ amountCents: 5000, motif: "abondement mensuel" });

    assert.equal(res.status, 201);
    assert.equal(res.body.balanceCents, 5000);

    const { rows } = await db.query(
        "select actor_id, action, target_id, payload from audit_log where target_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].action, "employee.credit");
    assert.equal(rows[0].payload.motif, "abondement mensuel");
});

test("POST /admin/employees/:id/credit — montant invalide → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${EMPLOYEES}/${employee.id}/credit`).send({ amountCents: -100 });
    assert.equal(res.status, 400);
});

test("GET /admin/partners — sans session → 401", async () => {
    const res = await request(app).get(PARTNERS);
    assert.equal(res.status, 401);
});

test("GET /admin/partners/:id — sans session → 401", async () => {
    const partner = await makePartner();
    const res = await request(app).get(`${PARTNERS}/${partner.id}`);
    assert.equal(res.status, 401);
});

test("GET /admin/partners/:id — fiche complète du partenaire", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({
        email: "partner@example.test",
        companyName: "Boulangerie Vasseur",
        companyDescription: "Pains et viennoiseries artisanales.",
        location: "Auvergne-Rhône-Alpes",
        siren: "812456789",
        socialPurpose: "Boulangerie-pâtisserie.",
        category: "Alimentation",
        partnerStatus: "approved",
    });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${PARTNERS}/${partner.id}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        id: partner.id,
        email: "partner@example.test",
        companyName: "Boulangerie Vasseur",
        companyTag: null,
        companyDescription: "Pains et viennoiseries artisanales.",
        location: "Auvergne-Rhône-Alpes",
        siren: "812456789",
        socialPurpose: "Boulangerie-pâtisserie.",
        category: "Alimentation",
        status: "approved",
        createdAt: res.body.createdAt,
    });
    assert.ok(res.body.createdAt);
});

test("GET /admin/partners/:id — id malformé → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${PARTNERS}/not-a-uuid`);
    assert.equal(res.status, 400);
});

test("GET /admin/partners/:id — inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.get(`${PARTNERS}/00000000-0000-0000-0000-000000000000`);
    assert.equal(res.status, 404);
});

test("PATCH /admin/partners/:id — sans session → 401", async () => {
    const partner = await makePartner();
    const res = await request(app).patch(`${PARTNERS}/${partner.id}`).send({ siren: "999999999" });
    assert.equal(res.status, 401);
});

test("PATCH /admin/partners/:id — modifie même siren et socialPurpose (interdits en self-service), journalise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({
        email: "old@example.test",
        companyName: "Ancien Nom",
        siren: "111111111",
        socialPurpose: "Ancien objet",
        partnerStatus: "approved",
    });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.patch(`${PARTNERS}/${partner.id}`).send({
        siren: "222222222",
        socialPurpose: "Nouvel objet social",
        companyName: "Nouveau Nom",
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.siren, "222222222");
    assert.equal(res.body.companyName, "Nouveau Nom");
    assert.equal(res.body.socialPurpose, "Nouvel objet social");
    assert.equal(res.body.status, "approved"); // partners_status inchangé par ce endpoint

    const { rows } = await db.query(
        "select actor_id, actor_role, action, payload from audit_log where target_id = $1",
        [partner.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].actor_role, "admin");
    assert.equal(rows[0].payload.siren, "222222222");
    assert.equal(rows[0].payload.socialPurpose, "Nouvel objet social");
});

test("PATCH /admin/partners/:id — SIREN en doublon → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makePartner({ siren: "333333333" });
    const partner = await makePartner({ siren: "444444444" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.patch(`${PARTNERS}/${partner.id}`).send({ siren: "333333333" });
    assert.equal(res.status, 409);
});

test("PATCH /admin/partners/:id — siren mal formé → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner();

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.patch(`${PARTNERS}/${partner.id}`).send({ siren: "abc" });
    assert.equal(res.status, 400);
});

test("PATCH /admin/partners/:id — inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .patch(`${PARTNERS}/00000000-0000-0000-0000-000000000000`)
        .send({ companyName: "Nouveau Nom" });
    assert.equal(res.status, 404);
});

test("PATCH /admin/partners/:id — aucun champ → 400", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner();
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.patch(`${PARTNERS}/${partner.id}`).send({});
    assert.equal(res.status, 400);
});

test("GET /admin/partners?status=pending — liste les demandes en attente avec SIREN et objet social", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makePartner({
        email: "pending@example.test",
        companyName: "Nouvelle Enseigne",
        siren: "812456789",
        socialPurpose: "Commerce de détail.",
        partnerStatus: "pending",
    });
    await makePartner({ email: "approved@example.test", partnerStatus: "approved" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${PARTNERS}?status=pending`);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].companyName, "Nouvelle Enseigne");
    assert.equal(res.body[0].siren, "812456789");
    assert.equal(res.body[0].socialPurpose, "Commerce de détail.");
});

test("POST /admin/partners/:id/approve — sans motif → 422 (pas de validation en un clic)", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${PARTNERS}/${partner.id}/approve`).send({});
    assert.equal(res.status, 422);
});

test("POST /admin/partners/:id/approve — approuve et journalise la décision", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({ email: "partner@example.test", siren: "812456789" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent
        .post(`${PARTNERS}/${partner.id}/approve`)
        .send({ motif: "Dossier complet, SIREN vérifié." });
    assert.equal(res.status, 204);

    const { rows } = await db.query(
        "select partners_status from partners where user_id = $1",
        [partner.id],
    );
    assert.equal(rows[0].partners_status, "approved");

    const { rows: validations } = await db.query(
        "select agent_id, decision, motif from partner_validations where partner_id = $1",
        [partner.id],
    );
    assert.equal(validations.length, 1);
    assert.equal(validations[0].agent_id, admin.id);
    assert.equal(validations[0].decision, "approved");
    assert.equal(validations[0].motif, "Dossier complet, SIREN vérifié.");
});

test("POST /admin/partners/:id/reject — rejette et journalise la décision", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent
        .post(`${PARTNERS}/${partner.id}/reject`)
        .send({ motif: "SIREN introuvable au registre." });
    assert.equal(res.status, 204);

    const { rows } = await db.query(
        "select partners_status from partners where user_id = $1",
        [partner.id],
    );
    assert.equal(rows[0].partners_status, "rejected");
});

test("GET /admin/partners?status=rejected — expose le motif du refus", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    await agent.post(`${PARTNERS}/${partner.id}/reject`).send({ motif: "SIREN introuvable au registre." });

    const res = await agent.get(`${PARTNERS}?status=rejected`);
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(res.body[0].rejectionReason, "SIREN introuvable au registre.");
});

test("POST /admin/partners/:id/approve — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee", employeeStatus: "approved" });
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(employee.email, employee.password);
    const res = await agent.post(`${PARTNERS}/${partner.id}/approve`).send({ motif: "peu importe" });
    assert.equal(res.status, 403);
});

test("POST /admin/partners/:id/approve — id inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .post(`${PARTNERS}/00000000-0000-0000-0000-000000000000/approve`)
        .send({ motif: "peu importe" });
    assert.equal(res.status, 404);
});

test("GET /admin/users — sans session → 401", async () => {
    const res = await request(app).get(USERS);
    assert.equal(res.status, 401);
});

test("GET /admin/users — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.get(USERS);
    assert.equal(res.status, 403);
});

test("GET /admin/users — liste salariés + partenaires + employeurs créés à la main, pas les admins", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({
        email: "partner@example.test",
        companyName: "Boulangerie Vasseur",
        siren: "812456789",
    });
    const employer = await makeCompany({ companyName: "Entreprise Dupont", siren: "111111111" });
    await makeEmployee({
        email: "employee@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        employerId: employer.id,
    });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(USERS);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 3);
    assert.equal(res.body.limit, 10);
    assert.equal(res.body.counts.total, 3);
    const partnerRow = res.body.data.find((u: { type: string }) => u.type === "partner");
    assert.deepEqual(partnerRow, {
        id: partner.id,
        type: "partner",
        cree: partnerRow.cree,
        etat: "active",
        companyName: "Boulangerie Vasseur",
        siren: "812456789",
    });
    const employeeRow = res.body.data.find((u: { type: string }) => u.type === "employee");
    assert.deepEqual(employeeRow, {
        id: employeeRow.id,
        type: "employee",
        cree: employeeRow.cree,
        etat: "active",
        firstName: "Jean",
        lastName: "Dupont",
        email: "employee@example.test",
    });
    const employerRow = res.body.data.find((u: { type: string }) => u.type === "employer");
    assert.deepEqual(employerRow, {
        id: employer.id,
        type: "employer",
        cree: employerRow.cree,
        etat: "active",
        companyName: "Entreprise Dupont",
        siren: "111111111",
    });
});

test("GET /admin/users — un employeur suspendu apparaît avec etat suspended", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany({ companyName: "Entreprise Suspendue", status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(USERS);

    assert.equal(res.status, 200);
    const employerRow = res.body.data.find((u: { type: string }) => u.type === "employer");
    assert.equal(employerRow.etat, "suspended");
});

test("GET /admin/users?role=partner — filtre par type", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makePartner({ email: "partner@example.test" });
    await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${USERS}?role=partner`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].type, "partner");
});

test("GET /admin/users — pagination : 10 par page, page 2 renvoie le reste", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    // Un seul employeur partagé : on veut ici tester la pagination des
    // salariés, pas faire naître 12 employeurs distincts.
    const employer = await makeCompany();
    for (let i = 0; i < 12; i++) {
        await makeEmployee({ email: `employee-${i}@example.test`, employerId: employer.id });
    }

    const agent = await loginAs(admin.email, admin.password);

    const page1 = await agent.get(`${USERS}?page=1`);
    assert.equal(page1.status, 200);
    assert.equal(page1.body.total, 13);
    assert.equal(page1.body.limit, 10);
    assert.equal(page1.body.data.length, 10);

    const page2 = await agent.get(`${USERS}?page=2`);
    assert.equal(page2.status, 200);
    assert.equal(page2.body.total, 13);
    assert.equal(page2.body.data.length, 3);
});

test("GET /admin/users?status=suspended — filtre par statut, les compteurs restent globaux", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employer = await makeCompany();
    await makeEmployee({ email: "active@example.test", status: "active", employerId: employer.id });
    await makeEmployee({ email: "suspended@example.test", status: "suspended", employerId: employer.id });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${USERS}?status=suspended`);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1);
    assert.equal(res.body.data[0].etat, "suspended");
    // L'employeur créé à la main compte toujours comme actif (pas de
    // compte/login associé, donc pas de statut suspendu possible).
    assert.deepEqual(res.body.counts, { total: 3, active: 2, suspended: 1 });
});

test("GET /admin/users?q= — cherche sur l'email ou le SIREN, insensible à la casse", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    await makePartner({ email: "vasseur@example.test", companyName: "Boulangerie Vasseur", siren: "812456789" });
    await makePartner({ email: "autre@example.test", companyName: "Autre Commerce", siren: "999999999" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.get(`${USERS}?q=VASSEUR`);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].companyName, "Boulangerie Vasseur");
});

test("POST /admin/users/:id/suspend — motif manquant → 422", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/suspend`).send({});

    assert.equal(res.status, 422);
});

test("POST /admin/users/:id/suspend — suspend, journalise, coupe l'accès à la requête suivante", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({
        email: "employee@example.test",
        password: "passphrase-employee",
        employeeStatus: "approved",
    });
    const employeeAgent = await loginAs(employee.email, employee.password);

    const adminAgent = await loginAs(admin.email, admin.password);
    const res = await adminAgent.post(`${USERS}/${employee.id}/suspend`).send({ motif: "fraude suspectée" });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employee.id, etat: "suspended" });

    const { rows } = await db.query(
        "select actor_id, action, target_type, target_id, payload from audit_log where target_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].action, "account.suspend");
    assert.equal(rows[0].target_type, "user");
    assert.equal(rows[0].payload.motif, "fraude suspectée");

    const me = await employeeAgent.get("/api/v1/auth/me");
    assert.equal(me.status, 403);
});

test("POST /admin/users/:id/suspend — déjà suspendu → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/suspend`).send({ motif: "déjà fait" });

    assert.equal(res.status, 409);
});

test("POST /admin/users/:id/suspend — id inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent
        .post(`${USERS}/00000000-0000-0000-0000-000000000000/suspend`)
        .send({ motif: "test" });

    assert.equal(res.status, 404);
});

test("POST /admin/users/:id/reactivate — réactive et journalise sans motif obligatoire", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", status: "suspended" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/reactivate`).send({});

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employee.id, etat: "active" });

    const { rows } = await db.query("select action from audit_log where target_id = $1", [employee.id]);
    assert.equal(rows[0].action, "account.reactivate");
});

test("POST /admin/users/:id/reactivate — déjà actif → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", status: "active" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.post(`${USERS}/${employee.id}/reactivate`).send({});

    assert.equal(res.status, 409);
});

test("DELETE /admin/users/:id — sans session → 401", async () => {
    const employee = await makeEmployee({ email: "employee@example.test" });
    const res = await request(app).delete(`${USERS}/${employee.id}`);
    assert.equal(res.status, 401);
});

test("DELETE /admin/users/:id — connecté en tant que partenaire → 403", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.delete(`${USERS}/${employee.id}`);
    assert.equal(res.status, 403);
});

test("DELETE /admin/users/:id — supprime un salarié sans historique et journalise", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.delete(`${USERS}/${employee.id}`);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: employee.id });

    const { rows: userRows } = await db.query("select 1 from users where id = $1", [employee.id]);
    assert.equal(userRows.length, 0);
    const { rows: employeeRows } = await db.query("select 1 from employees where user_id = $1", [employee.id]);
    assert.equal(employeeRows.length, 0);

    const { rows } = await db.query(
        "select actor_id, action, target_type, target_id, payload from audit_log where target_id = $1",
        [employee.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, admin.id);
    assert.equal(rows[0].action, "account.delete");
    assert.equal(rows[0].target_type, "user");
    assert.equal(rows[0].payload.role, "employee");
});

test("DELETE /admin/users/:id — supprime un partenaire sans historique", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const partner = await makePartner({ email: "partner@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.delete(`${USERS}/${partner.id}`);

    assert.equal(res.status, 200);
    const { rows } = await db.query("select 1 from partners where user_id = $1", [partner.id]);
    assert.equal(rows.length, 0);
});

test("DELETE /admin/users/:id — id inconnu → 404", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const agent = await loginAs(admin.email, admin.password);

    const res = await agent.delete(`${USERS}/00000000-0000-0000-0000-000000000000`);
    assert.equal(res.status, 404);
});

test("DELETE /admin/users/:id — compte avec historique de transactions → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await db.query(
        `insert into transactions (employee_id, amount_cents, type, created_at)
         values ($1, 5000, 'credit', now())`,
        [employee.id],
    );

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.delete(`${USERS}/${employee.id}`);

    assert.equal(res.status, 409);
    const { rows } = await db.query("select 1 from users where id = $1", [employee.id]);
    assert.equal(rows.length, 1);
});

test("DELETE /admin/users/:id — cible un compte admin → 409", async () => {
    const admin = await makeAdmin({ email: "admin@example.test", password: "passphrase-admin" });
    const otherAdmin = await makeAdmin({ email: "autre-admin@example.test" });

    const agent = await loginAs(admin.email, admin.password);
    const res = await agent.delete(`${USERS}/${otherAdmin.id}`);

    assert.equal(res.status, 409);
    const { rows } = await db.query("select 1 from users where id = $1", [otherAdmin.id]);
    assert.equal(rows.length, 1);
});
