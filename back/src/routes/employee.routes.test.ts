import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { db } from "../config/database";
import { closeDb, makeEmployee, makePartner, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const LOGIN = "/api/v1/auth/login";
const QR_CODE = "/api/v1/employees/me/qr-code";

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
    const employee = await makeEmployee({ email: "employee@example.test", password: "passphrase-employee" });
    const agent = request.agent(app);
    await agent.post(LOGIN).send({ email: employee.email, password: employee.password });

    const res = await agent.post(QR_CODE);

    assert.equal(res.status, 200);
    assert.equal(typeof res.body.token, "string");
    assert.equal(typeof res.body.jti, "string");
    assert.equal(res.body.expiresIn, 5 * 60);
    assert.match(res.body.qrImage, /^data:image\/png;base64,/);
});

// Régression : la route utilisait encore requireRole seul, sans revérifier le
// statut du compte — un salarié suspendu pouvait continuer à générer des QR
// avec une session déjà ouverte.
test("POST /me/qr-code — une suspension en cours de session coupe l'accès", async () => {
    const employee = await makeEmployee({ email: "suspendu@example.test", password: "passphrase-suspendu" });
    const agent = request.agent(app);
    const login = await agent.post(LOGIN).send({ email: employee.email, password: employee.password });
    assert.equal(login.status, 200);

    await db.query("update users set user_status = 'suspended' where email = $1", [employee.email]);

    const res = await agent.post(QR_CODE);
    assert.equal(res.status, 403);
});
