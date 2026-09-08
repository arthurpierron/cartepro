import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import jwt from "jsonwebtoken";
import { generateEmployeeQr, InvalidQrError, verifyEmployeeCode, verifyEmployeeQr } from "./qr.service";
import { closeDb, makeEmployee, resetDb } from "../test/helpers";

after(closeDb);
beforeEach(resetDb);

test("generateEmployeeQr then verifyEmployeeQr round-trips the employee id", async () => {
    const employee = await makeEmployee();
    const { token, jti } = await generateEmployeeQr(employee.id);
    const payload = verifyEmployeeQr(token);

    assert.equal(payload.employeeId, employee.id);
    assert.equal(payload.jti, jti);
});

test("verifyEmployeeQr rejects a token signed with the wrong secret", () => {
    const forged = jwt.sign({ employeeId: "employee-123" }, "wrong-secret", {
        algorithm: "HS256",
        expiresIn: 300,
        jwtid: "fake-jti",
    });

    assert.throws(() => verifyEmployeeQr(forged), InvalidQrError);
});

test("verifyEmployeeQr rejects an expired token", () => {
    const expired = jwt.sign({ employeeId: "employee-123" }, process.env.QR_SECRET!, {
        algorithm: "HS256",
        expiresIn: -1,
        jwtid: "expired-jti",
    });

    assert.throws(() => verifyEmployeeQr(expired), InvalidQrError);
});

test("generateEmployeeQr sets a 5 minute expiry", async () => {
    const employee = await makeEmployee();
    const { expiresIn } = await generateEmployeeQr(employee.id);

    assert.equal(expiresIn, 5 * 60);
});

test("generateEmployeeQr produces a fresh jti on every call (single-use ready)", async () => {
    const employee = await makeEmployee();
    const a = await generateEmployeeQr(employee.id);
    const b = await generateEmployeeQr(employee.id);

    assert.notEqual(a.jti, b.jti);
});

test("generateEmployeeQr returns a PNG data URL", async () => {
    const employee = await makeEmployee();
    const { qrImage } = await generateEmployeeQr(employee.id);

    assert.match(qrImage, /^data:image\/png;base64,/);
});

test("generateEmployeeQr produces an 8-digit code, distinct from the previous one", async () => {
    const employee = await makeEmployee();
    const a = await generateEmployeeQr(employee.id);
    const b = await generateEmployeeQr(employee.id);

    assert.match(a.code, /^\d{8}$/);
    assert.notEqual(a.code, b.code);
});

test("verifyEmployeeCode resolves the code to the same employeeId/jti as the QR", async () => {
    const employee = await makeEmployee();
    const { jti, code } = await generateEmployeeQr(employee.id);

    const payload = await verifyEmployeeCode(code);

    assert.equal(payload.employeeId, employee.id);
    assert.equal(payload.jti, jti);
});

test("verifyEmployeeCode rejects an unknown code", async () => {
    await assert.rejects(verifyEmployeeCode("00000000"), InvalidQrError);
});
