import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword } from "./password";

test("verifyPassword accepts the correct password", async () => {
    const hash = await hashPassword("correct horse battery staple");

    assert.equal(await verifyPassword(hash, "correct horse battery staple"), true);
});

test("verifyPassword rejects a wrong password", async () => {
    const hash = await hashPassword("correct horse battery staple");

    assert.equal(await verifyPassword(hash, "wrong password"), false);
});

test("hashPassword never stores the password in clear", async () => {
    const hash = await hashPassword("correct horse battery staple");

    assert.equal(hash.includes("correct horse battery staple"), false);
});
