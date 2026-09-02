import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import request from "supertest";
import app from "./app";
import { db } from "./config/database";

before(async () => {
    await db.query("select 1");
});

after(async () => {
    await db.end();
});

test("GET /health returns 200 with status ok when the DB is reachable", async () => {
    const res = await request(app).get("/health");

    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.equal(res.body.db, "ok");
    assert.equal(typeof res.body.version, "string");
});
