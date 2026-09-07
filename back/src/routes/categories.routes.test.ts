import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { closeDb, makeCategory, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const CATEGORIES = "/api/v1/categories";

test("GET /categories — liste vide → [] et 200", async () => {
    const res = await request(app).get(CATEGORIES);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
});

test("GET /categories — triées par nom, forme { id, nom }", async () => {
    await makeCategory("Restauration");
    await makeCategory("Alimentation");
    await makeCategory("Presse");

    const res = await request(app).get(CATEGORIES);

    assert.equal(res.status, 200);
    assert.deepEqual(
        res.body.map((c: { nom: string }) => c.nom),
        ["Alimentation", "Presse", "Restauration"],
    );
    assert.equal(typeof res.body[0].id, "string");
    assert.deepEqual(Object.keys(res.body[0]).sort(), ["id", "nom"]);
});

test("GET /categories — accessible sans session", async () => {
    await makeCategory("Santé");
    const res = await request(app).get(CATEGORIES);
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
});
