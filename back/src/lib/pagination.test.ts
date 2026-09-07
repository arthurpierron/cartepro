import assert from "node:assert/strict";
import { test } from "node:test";
import { pageParams, paginate } from "./pagination";

test("pageParams — défauts : page 1, limit 25, offset 0", () => {
    assert.deepEqual(pageParams({}), { page: 1, limit: 25, offset: 0 });
    assert.deepEqual(pageParams(undefined), { page: 1, limit: 25, offset: 0 });
});

test("pageParams — valeurs explicites → offset calculé", () => {
    assert.deepEqual(pageParams({ page: "3", limit: "10" }), { page: 3, limit: 10, offset: 20 });
});

test("pageParams — limit bornée à 100", () => {
    assert.equal(pageParams({ limit: "5000" }).limit, 100);
});

test("pageParams — entrées invalides → défauts", () => {
    for (const bad of ["0", "-2", "abc", "1.5", ""]) {
        assert.deepEqual(pageParams({ page: bad, limit: bad }), { page: 1, limit: 25, offset: 0 });
    }
});

test("paginate — forme { data, total, page, limit }", () => {
    const p = pageParams({ page: "2", limit: "5" });
    assert.deepEqual(paginate([{ id: 1 }], 42, p), {
        data: [{ id: 1 }],
        total: 42,
        page: 2,
        limit: 5,
    });
});
