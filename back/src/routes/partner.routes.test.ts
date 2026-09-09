import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { creditEmployee } from "../services/transaction.service";
import { generateEmployeeQr } from "../services/qr.service";
import { closeDb, makeAdmin, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/partner/me";
const CASHOUT = "/api/v1/partner/cashout";
const EXPORT_CSV = "/api/v1/partner/transactions.csv";
const HISTORY = "/api/v1/partner/transactions";
const STATS = "/api/v1/partner/stats";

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

test("GET /partner/me — profil complet", async () => {
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        companyName: "Boulangerie Vasseur",
        companyTag: "Chez Vasseur",
        location: "Auvergne-Rhône-Alpes",
        siren: "812456789",
        partnerStatus: "approved",
        category: "Restauration",
    });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.get(ME);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        companyName: "Boulangerie Vasseur",
        socialPurpose: "Commerce de détail divers.",
        siren: "812456789",
        location: "Auvergne-Rhône-Alpes",
        category: "Restauration",
        email: "partner@example.test",
        status: "approved",
    });
});

test("GET /partner/me — reflète le statut pending par défaut", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.get(ME);

    assert.equal(res.status, 200);
    assert.equal(res.body.status, "pending");
});

test("PATCH /partner/me — sans session → 401", async () => {
    const res = await request(app).patch(ME).send({ email: "new@example.test" });
    assert.equal(res.status, 401);
});

test("PATCH /partner/me — met à jour email, région, secteur et raison sociale, journalise", async () => {
    const partner = await makePartner({
        email: "old@example.test",
        password: "passphrase-partner",
        companyName: "Ancien Nom",
        location: "Hauts-de-France",
        category: "Restauration",
    });

    const agent = await loginAs(partner.email, partner.password);
    const res = await agent.patch(ME).send({
        email: "new@example.test",
        companyName: "Nouveau Nom",
        companyTag: "Nouveau tag",
        companyDescription: "Nouvelle description.",
        location: "Bretagne",
        category: "Culture",
    });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        companyName: "Nouveau Nom",
        socialPurpose: "Commerce de détail divers.",
        siren: res.body.siren,
        location: "Bretagne",
        category: "Culture",
        email: "new@example.test",
        status: "pending",
    });

    // le changement est bien persisté, pas juste renvoyé
    const check = await agent.get(ME);
    assert.equal(check.body.email, "new@example.test");
    assert.equal(check.body.location, "Bretagne");

    const { rows } = await db.query(
        "select actor_id, action, target_type, payload from audit_log where actor_id = $1",
        [partner.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].action, "account.update");
    assert.equal(rows[0].target_type, "user");
    assert.equal(rows[0].payload.companyName, "Nouveau Nom");
});

test("PATCH /partner/me — siren dans le body → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ siren: "999999999" });
    assert.equal(res.status, 400);
});

test("PATCH /partner/me — socialPurpose dans le body → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ socialPurpose: "Autre chose" });
    assert.equal(res.status, 400);
});

test("PATCH /partner/me — aucun champ → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({});
    assert.equal(res.status, 400);
});

test("PATCH /partner/me — location invalide → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ location: "Pas une région" });
    assert.equal(res.status, 400);
});

test("PATCH /partner/me — category invalide → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ category: "Pas une catégorie" });
    assert.equal(res.status, 400);
});

test("PATCH /partner/me — email invalide → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ email: "pas-un-email" });
    assert.equal(res.status, 400);
});

test("PATCH /partner/me — email déjà utilisé par un autre compte → 409", async () => {
    await makePartner({ email: "prise@example.test" });
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.patch(ME).send({ email: "prise@example.test" });
    assert.equal(res.status, 409);
});

test("DELETE /partner/me — sans session → 401", async () => {
    const res = await request(app).delete(ME);
    assert.equal(res.status, 401);
});

test("DELETE /partner/me — connecté en tant que salarié → 403", async () => {
    const employee = await makeEmployee({ password: "passphrase-employee", employeeStatus: "approved" });
    const agent = await loginAs(employee.email, employee.password);

    const res = await agent.delete(ME);
    assert.equal(res.status, 403);
});

test("DELETE /partner/me — supprime le compte, journalise et déconnecte", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.delete(ME);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: partner.id });

    const { rows: userRows } = await db.query("select 1 from users where id = $1", [partner.id]);
    assert.equal(userRows.length, 0);

    const { rows } = await db.query(
        "select actor_id, actor_role, action, target_type, payload from audit_log where target_id = $1",
        [partner.id],
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].actor_id, null);
    assert.equal(rows[0].actor_role, "partner");
    assert.equal(rows[0].action, "account.delete");
    assert.equal(rows[0].payload.role, "partner");

    const me = await agent.get("/api/v1/auth/me");
    assert.equal(me.status, 401);
});

test("DELETE /partner/me — historique de transactions → 409", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 5000, admin.id);
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 1200, 'debit', now())`,
        [employee.id, partner.id],
    );
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.delete(ME);

    assert.equal(res.status, 409);
    const { rows } = await db.query("select 1 from users where id = $1", [partner.id]);
    assert.equal(rows.length, 1);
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

test("POST /partner/cashout — ni qrToken ni code → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.post(CASHOUT).send({ amountCents: 1000 });
    assert.equal(res.status, 400);
});

test("POST /partner/cashout — qrToken ET code en même temps → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.post(CASHOUT).send({ qrToken: "x", code: "12345678", amountCents: 1000 });
    assert.equal(res.status, 400);
});

test("POST /partner/cashout — code mal formé → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.post(CASHOUT).send({ code: "abc", amountCents: 1000 });
    assert.equal(res.status, 400);
});

test("POST /partner/cashout — mode dégradé : encaisse avec le code à 8 chiffres au lieu du QR", async () => {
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
    const res = await agent.post(CASHOUT).send({ code: qr.code, amountCents: 1500 });

    assert.equal(res.status, 201);
    assert.equal(res.body.employeeId, employee.id);
    assert.equal(res.body.balanceCents, 3500);
});

test("POST /partner/cashout — code déjà utilisé → 409 (même jti que le QR, même garde d'usage unique)", async () => {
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
    await agent.post(CASHOUT).send({ code: qr.code, amountCents: 1000 });
    const res = await agent.post(CASHOUT).send({ code: qr.code, amountCents: 1000 });

    assert.equal(res.status, 409);
});

test("POST /partner/cashout — code inconnu → 400", async () => {
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.post(CASHOUT).send({ code: "00000000", amountCents: 1000 });
    assert.equal(res.status, 400);
});

test("GET /partner/transactions — sans session → 401", async () => {
    const res = await request(app).get(HISTORY);
    assert.equal(res.status, 401);
});

test("GET /partner/transactions — mélange encaissements validés et refusés, triés du plus récent", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({
        email: "employee@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        employeeStatus: "approved",
    });
    await creditEmployee(employee.id, 5000, admin.id);

    const agent = await loginAs(partner.email, partner.password);

    const qrOk = await generateEmployeeQr(employee.id);
    const validated = await agent.post(CASHOUT).send({ qrToken: qrOk.token, amountCents: 1500 });
    assert.equal(validated.status, 201);

    const qrTooMuch = await generateEmployeeQr(employee.id);
    const refused = await agent.post(CASHOUT).send({ qrToken: qrTooMuch.token, amountCents: 999999 });
    assert.equal(refused.status, 422);

    const res = await agent.get(HISTORY);

    assert.equal(res.status, 200);
    assert.equal(res.body.total, 2);
    assert.equal(res.body.data.length, 2);

    const [mostRecent, earlier] = res.body.data;
    assert.equal(mostRecent.etat, "refused");
    assert.equal(mostRecent.employeeName, "Jean Dupont");
    assert.equal(mostRecent.amountCents, 999999);
    assert.equal(earlier.etat, "validated");
    assert.equal(earlier.employeeName, "Jean Dupont");
    assert.equal(earlier.amountCents, 1500);
});

test("GET /partner/transactions — pagination : 10 par page, page 2 renvoie le reste", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 100000, admin.id);

    const agent = await loginAs(partner.email, partner.password);
    for (let i = 0; i < 12; i++) {
        const qr = await generateEmployeeQr(employee.id);
        await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 100 });
    }

    const page1 = await agent.get(`${HISTORY}?page=1`);
    assert.equal(page1.status, 200);
    assert.equal(page1.body.total, 12);
    assert.equal(page1.body.page, 1);
    assert.equal(page1.body.limit, 10);
    assert.equal(page1.body.data.length, 10);

    const page2 = await agent.get(`${HISTORY}?page=2`);
    assert.equal(page2.status, 200);
    assert.equal(page2.body.total, 12);
    assert.equal(page2.body.data.length, 2);
});

test("GET /partner/transactions — sans historique → liste vide", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.get(HISTORY);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body.data, []);
    assert.equal(res.body.total, 0);
});

test("GET /partner/stats — sans session → 401", async () => {
    const res = await request(app).get(`${STATS}?period=month`);
    assert.equal(res.status, 401);
});

test("GET /partner/stats — period invalide → 400", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.get(`${STATS}?period=week`);
    assert.equal(res.status, 400);
});

test("GET /partner/stats?period=month — additionne les encaissements du mois, ignore credits, hors-période et autres partenaires", async () => {
    const admin = await makeAdmin();
    const partnerA = await makePartner({
        email: "partnerA@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const partnerB = await makePartner({ email: "partnerB@example.test", partnerStatus: "approved" });
    const employee = await makeEmployee({ email: "employee@example.test", employeeStatus: "approved" });
    await creditEmployee(employee.id, 100000, admin.id);

    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 1000, 'debit', now())`,
        [employee.id, partnerA.id],
    );
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 500, 'debit', now())`,
        [employee.id, partnerA.id],
    );
    // encaissement d'un AUTRE partenaire — ne doit pas compter
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 77777, 'debit', now())`,
        [employee.id, partnerB.id],
    );
    // abondement (credit, pas d'encaissement) — ne doit pas compter
    await db.query(
        `insert into transactions (employee_id, amount_cents, type, created_at)
         values ($1, 10000, 'credit', now())`,
        [employee.id],
    );
    // encaissement hors période (mois dernier) — ne doit pas compter
    await db.query(
        `insert into transactions (employee_id, partner_id, amount_cents, type, created_at)
         values ($1, $2, 99999, 'debit', now() - interval '2 months')`,
        [employee.id, partnerA.id],
    );

    const agent = await loginAs(partnerA.email, partnerA.password);
    const res = await agent.get(`${STATS}?period=month`);

    assert.equal(res.status, 200);
    assert.equal(res.body.period, "month");
    assert.equal(res.body.totalCents, 1500);
    assert.equal(res.body.count, 2);
    assert.ok(res.body.from);
    assert.ok(res.body.to);

    // le graphique : buckets contigus (le "to" de l'un = le "from" du suivant),
    // et leur somme doit égaler le total ci-dessus — même filtre, juste redécoupé.
    assert.ok(Array.isArray(res.body.breakdown));
    assert.ok(res.body.breakdown.length > 0);
    for (let i = 0; i < res.body.breakdown.length - 1; i++) {
        assert.equal(res.body.breakdown[i].to, res.body.breakdown[i + 1].from);
    }
    const sumCents = res.body.breakdown.reduce((acc: number, b: { totalCents: number }) => acc + b.totalCents, 0);
    assert.equal(sumCents, res.body.totalCents);
    const sumCount = res.body.breakdown.reduce((acc: number, b: { count: number }) => acc + b.count, 0);
    assert.equal(sumCount, res.body.count);
});

test("GET /partner/stats?period=quarter — 200, breakdown par mois (3 buckets)", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.get(`${STATS}?period=quarter`);
    assert.equal(res.status, 200);
    assert.equal(res.body.period, "quarter");
    assert.equal(res.body.totalCents, 0);
    assert.equal(res.body.count, 0);
    assert.equal(res.body.breakdown.length, 3);
    assert.ok(res.body.breakdown.every((b: { totalCents: number; count: number }) => b.totalCents === 0 && b.count === 0));
});

test("GET /partner/stats?period=year — 200, breakdown par trimestre (4 buckets)", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.get(`${STATS}?period=year`);
    assert.equal(res.status, 200);
    assert.equal(res.body.period, "year");
    assert.equal(res.body.breakdown.length, 4);
});

test("GET /partner/transactions.csv — sans session → 401", async () => {
    const res = await request(app).get(EXPORT_CSV);
    assert.equal(res.status, 401);
});

test("GET /partner/transactions.csv — juste l'en-tête sans transaction", async () => {
    const partner = await makePartner({ email: "partner@example.test", password: "passphrase-partner" });
    const agent = await loginAs(partner.email, partner.password);

    const res = await agent.get(EXPORT_CSV);

    assert.equal(res.status, 200);
    assert.match(res.headers["content-type"] ?? "", /text\/csv/);
    assert.equal(res.text, "﻿Reference;Date;Employee;Amount (€)");
});

test("GET /partner/transactions.csv — une ligne par encaissement, colonnes correctes", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employee = await makeEmployee({
        email: "employee@example.test",
        firstName: "Jean",
        lastName: "Dupont",
        employeeStatus: "approved",
    });
    await creditEmployee(employee.id, 5000, admin.id);
    const qr = await generateEmployeeQr(employee.id);

    const agent = await loginAs(partner.email, partner.password);
    const cashoutRes = await agent.post(CASHOUT).send({ qrToken: qr.token, amountCents: 1234 });
    assert.equal(cashoutRes.status, 201);

    const res = await agent.get(EXPORT_CSV);

    assert.equal(res.status, 200);
    const lines = res.text.replace(/^﻿/, "").split("\r\n");
    assert.equal(lines.length, 2);
    assert.equal(lines[0], "Reference;Date;Employee;Amount (€)");
    const cells = (lines[1] ?? "").split(";");
    assert.equal(cells[2], "Jean Dupont");
    assert.equal(cells[3], "12,34");
});

test("GET /partner/transactions.csv — déterministe (deux appels, contenu identique)", async () => {
    const admin = await makeAdmin();
    const partner = await makePartner({
        email: "partner@example.test",
        password: "passphrase-partner",
        partnerStatus: "approved",
    });
    const employeeA = await makeEmployee({ email: "a@example.test", employeeStatus: "approved" });
    const employeeB = await makeEmployee({ email: "b@example.test", employeeStatus: "approved" });
    await creditEmployee(employeeA.id, 5000, admin.id);
    await creditEmployee(employeeB.id, 5000, admin.id);

    const agent = await loginAs(partner.email, partner.password);
    const qrA = await generateEmployeeQr(employeeA.id);
    await agent.post(CASHOUT).send({ qrToken: qrA.token, amountCents: 1000 });
    const qrB = await generateEmployeeQr(employeeB.id);
    await agent.post(CASHOUT).send({ qrToken: qrB.token, amountCents: 2000 });

    const first = await agent.get(EXPORT_CSV);
    const second = await agent.get(EXPORT_CSV);

    assert.equal(first.status, 200);
    assert.equal(first.text, second.text);
});
