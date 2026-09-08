import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { closeDb, makeEmployee, makeUser, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const ME = "/api/v1/auth/me";
const LOGOUT = "/api/v1/auth/logout";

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
