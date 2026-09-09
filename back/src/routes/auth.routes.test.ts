import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { closeDb, makeCompany, makeEmployee, makePartner, makeUser, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/auth/me";
const LOGOUT = "/api/v1/auth/logout";
const REGISTER = "/api/v1/auth/register";

function validPartnerBody(overrides: Record<string, unknown> = {}) {
    return {
        role: "partner",
        email: "nouveau-partenaire@example.test",
        password: "passphrase-partenaire",
        companyName: "Fromagerie Test",
        companyDescription: "Fromagerie artisanale.",
        location: "Bretagne",
        siren: "812456789",
        socialPurpose: "Commerce de détail.",
        category: "Alimentation",
        ...overrides,
    };
}

test("POST /register — email invalide → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ email: "pas-un-email" }));
    assert.equal(res.status, 400);
});

test("POST /register — mot de passe trop court → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ password: "court" }));
    assert.equal(res.status, 400);
});

test("POST /register — role invalide → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ role: "admin" }));
    assert.equal(res.status, 400);
});

test("POST /register — salarié : prénom manquant → 400", async () => {
    const company = await makeCompany();
    const res = await request(app).post(REGISTER).send({
        role: "employee",
        email: "salarie@example.test",
        password: "passphrase-salarie",
        lastName: "Dupont",
        companySiren: company.siren,
    });
    assert.equal(res.status, 400);
});

test("POST /register — salarié : companySiren mal formé → 400", async () => {
    const res = await request(app).post(REGISTER).send({
        role: "employee",
        email: "salarie@example.test",
        password: "passphrase-salarie",
        firstName: "Jean",
        lastName: "Dupont",
        companySiren: "123",
    });
    assert.equal(res.status, 400);
});

test("POST /register — salarié : SIREN d'aucune entreprise connue → 400", async () => {
    const res = await request(app).post(REGISTER).send({
        role: "employee",
        email: "salarie@example.test",
        password: "passphrase-salarie",
        firstName: "Jean",
        lastName: "Dupont",
        companySiren: "999999999",
    });
    assert.equal(res.status, 400);
});

test("POST /register — salarié : employeur suspendu → 409", async () => {
    const company = await makeCompany({ status: "suspended" });
    const res = await request(app).post(REGISTER).send({
        role: "employee",
        email: "salarie@example.test",
        password: "passphrase-salarie",
        firstName: "Jean",
        lastName: "Dupont",
        companySiren: company.siren,
    });
    assert.equal(res.status, 409);
});

test("POST /register — salarié : inscription réussie, rattachement pending, pas de session ouverte", async () => {
    const company = await makeCompany({ companyName: "Employeur Test" });
    const res = await request(app).post(REGISTER).send({
        role: "employee",
        email: "salarie@example.test",
        password: "passphrase-salarie",
        firstName: "Jean",
        lastName: "Dupont",
        companySiren: company.siren,
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.role, "employee");
    assert.equal(res.body.employee.firstName, "Jean");
    assert.equal(res.body.employee.status, "pending");
    assert.equal(res.body.employee.company.companyName, "Employeur Test");
    assert.equal(res.headers["set-cookie"], undefined);
});

test("POST /register — salarié : email déjà utilisé → 409", async () => {
    await makeUser({ email: "salarie@example.test" });
    const company = await makeCompany();

    const res = await request(app).post(REGISTER).send({
        role: "employee",
        email: "salarie@example.test",
        password: "passphrase-salarie",
        firstName: "Jean",
        lastName: "Dupont",
        companySiren: company.siren,
    });
    assert.equal(res.status, 409);
});

test("POST /register — partenaire : champ requis manquant → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ companyDescription: undefined }));
    assert.equal(res.status, 400);
});

test("POST /register — partenaire : siren mal formé → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ siren: "abc" }));
    assert.equal(res.status, 400);
});

test("POST /register — partenaire : région invalide → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ location: "Paris" }));
    assert.equal(res.status, 400);
});

test("POST /register — partenaire : catégorie invalide → 400", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody({ category: "Autre" }));
    assert.equal(res.status, 400);
});

test("POST /register — partenaire : inscription réussie, statut pending, pas de session ouverte", async () => {
    const res = await request(app).post(REGISTER).send(validPartnerBody());

    assert.equal(res.status, 201);
    assert.equal(res.body.role, "partner");
    assert.equal(res.body.partner.status, "pending");
    assert.equal(res.body.partner.companyName, "Fromagerie Test");
    assert.equal(res.headers["set-cookie"], undefined);
});

test("POST /register — partenaire : email déjà utilisé → 409", async () => {
    await makePartner({ email: "nouveau-partenaire@example.test" });

    const res = await request(app).post(REGISTER).send(validPartnerBody({ siren: "999888777" }));
    assert.equal(res.status, 409);
    assert.match(res.body.error, /email/);
});

test("POST /register — partenaire : SIREN déjà utilisé → 409, message distinct", async () => {
    await makePartner({ siren: "812456789" });

    const res = await request(app).post(REGISTER).send(validPartnerBody({ email: "autre@example.test" }));
    assert.equal(res.status, 409);
    assert.match(res.body.error, /SIREN/);
});

test("POST /login — identifiants valides ouvre la session", async () => {
    const user = await makeUser({ email: "alice@example.test", password: "passphrase-alice" });

    const res = await request(app).post(LOGIN).send({
        email: "alice@example.test",
        password: "passphrase-alice",
    });

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        id: user.id,
        email: "alice@example.test",
        role: "employee",
        status: "active",
    });
    const cookie = String(res.headers["set-cookie"]?.[0] ?? "");
    assert.match(cookie, /connect\.sid/);
    assert.doesNotMatch(cookie, /Secure/i);
});

test("POST /login — mauvais mot de passe → 401", async () => {
    await makeUser({ email: "bob@example.test", password: "le-bon-mot-de-passe" });

    const res = await request(app).post(LOGIN).send({
        email: "bob@example.test",
        password: "le-mauvais",
    });

    assert.equal(res.status, 401);
});

test("POST /login — email inconnu → 401", async () => {
    const res = await request(app).post(LOGIN).send({
        email: "personne@example.test",
        password: "peu importe",
    });

    assert.equal(res.status, 401);
});

test("POST /login — compte suspendu → 403", async () => {
    await makeUser({
        email: "suspendu@example.test",
        password: "passphrase-suspendu",
        status: "suspended",
    });

    const res = await request(app).post(LOGIN).send({
        email: "suspendu@example.test",
        password: "passphrase-suspendu",
    });

    assert.equal(res.status, 403);
});

test("POST /login — salarié pas encore approuvé par l'admin → connexion refusée", async () => {
    const employee = await makeEmployee({
        email: "en-attente@example.test",
        password: "passphrase-attente",
        employeeStatus: "pending",
    });

    const res = await request(app).post(LOGIN).send({
        email: employee.email,
        password: employee.password,
    });

    assert.notEqual(res.status, 200);
});

test("GET /me — sans session → 401", async () => {
    const res = await request(app).get(ME);
    assert.equal(res.status, 401);
});

test("GET /me — avec session → renvoie l'utilisateur courant", async () => {
    const user = await makeUser({ email: "carol@example.test", password: "passphrase-carol" });
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email: "carol@example.test", password: "passphrase-carol" });

    const res = await agent.get(ME);

    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
        id: user.id,
        email: "carol@example.test",
        role: "employee",
        status: "active",
    });
});

test("GET /me — une suspension prend effet à la requête suivante", async () => {
    await makeUser({ email: "dave@example.test", password: "passphrase-dave" });
    const agent = request.agent(app);
    const login = await agent.post(LOGIN).send({
        email: "dave@example.test",
        password: "passphrase-dave",
    });
    assert.equal(login.status, 200);

    await db.query("update users set user_status = 'suspended' where email = $1", [
        "dave@example.test",
    ]);

    const res = await agent.get(ME);
    assert.equal(res.status, 403);
});

test("POST /logout — ferme la session", async () => {
    await makeUser({ email: "erin@example.test", password: "passphrase-erin" });
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email: "erin@example.test", password: "passphrase-erin" });

    const out = await agent.post(LOGOUT);
    assert.equal(out.status, 204);

    const res = await agent.get(ME);
    assert.equal(res.status, 401);
});
