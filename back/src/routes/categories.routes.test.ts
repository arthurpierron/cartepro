import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import request from "supertest";
import app from "../app";
import { closeDb, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

const CATEGORIES = "/api/v1/categories";

test("GET /categories — renvoie les 6 catégories fixes, forme { nom }", async () => {
    const res = await request(app).get(CATEGORIES);

    assert.equal(res.status, 200);
    assert.deepEqual(
        res.body.map((c: { nom: string }) => c.nom),
        ["Restauration", "Alimentation", "Culture", "Santé", "Mobilité", "Sport"],
    );
    assert.deepEqual(Object.keys(res.body[0]).sort(), ["nom"]);
});

test("GET /categories — accessible sans session", async () => {
    const res = await request(app).get(CATEGORIES);
    assert.equal(res.status, 200);
    assert.equal(res.body.length, 6);
});
