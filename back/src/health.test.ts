import assert from "node:assert/strict";
import { after, test } from "node:test";
import request from "supertest";
import app from "./app";
import { closeDb } from "./test/helpers";

after(closeDb);

test("GET /health renvoie 200 et status ok quand la DB répond", async () => {
    const res = await request(app).get("/health");

    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.db, "ok");
    assert.equal(typeof res.body.version, "string");
});
