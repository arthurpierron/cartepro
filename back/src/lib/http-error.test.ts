import assert from "node:assert/strict";
import { test } from "node:test";
import type { Response } from "express";
import {
    HttpError,
    badRequest,
    conflict,
    forbidden,
    notFound,
    sendError,
    unauthorized,
    unprocessable,
} from "./http-error";

function fakeRes() {
    const calls: { status?: number; body?: unknown } = {};
    const res = {
        status(code: number) {
            calls.status = code;
            return res;
        },
        json(body: unknown) {
            calls.body = body;
            return res;
        },
    } as unknown as Response;
    return { res, calls };
}

test("les fabriques portent le bon code et le message", () => {
    assert.deepEqual(
        [
            badRequest("a").status,
            unauthorized().status,
            forbidden().status,
            notFound().status,
            conflict("b").status,
            unprocessable("c").status,
        ],
        [400, 401, 403, 404, 409, 422],
    );
    assert.equal(badRequest("champ manquant").message, "champ manquant");
    assert.equal(unauthorized().message, "Non authentifié");
});

test("sendError sérialise une HttpError en { error } + code", () => {
    const { res, calls } = fakeRes();
    sendError(new HttpError(404, "partenaire introuvable"), res);
    assert.equal(calls.status, 404);
    assert.deepEqual(calls.body, { error: "partenaire introuvable" });
});

test("sendError renvoie 500 générique pour une erreur inconnue", () => {
    const { res, calls } = fakeRes();
    const original = console.error;
    console.error = () => {};
    try {
        sendError(new Error("boom SQL"), res);
    } finally {
        console.error = original;
    }
    assert.equal(calls.status, 500);
    assert.deepEqual(calls.body, { error: "Erreur interne" });
});
