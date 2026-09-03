import assert from "node:assert/strict";
import { test } from "node:test";
import jwt from "jsonwebtoken";
import { generateEmployeeQr, InvalidQrError, verifyEmployeeQr } from "./qr.service";

test("generateEmployeeQr then verifyEmployeeQr round-trips the employee id", async () => {
    const { token, jti } = await generateEmployeeQr("employee-123");
    const payload = verifyEmployeeQr(token);

    assert.equal(payload.employeeId, "employee-123");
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
    const { expiresIn } = await generateEmployeeQr("employee-123");

    assert.equal(expiresIn, 5 * 60);
});

test("generateEmployeeQr produces a fresh jti on every call (single-use ready)", async () => {
    const a = await generateEmployeeQr("employee-123");
    const b = await generateEmployeeQr("employee-123");

    assert.notEqual(a.jti, b.jti);
});

test("generateEmployeeQr returns a PNG data URL", async () => {
    const { qrImage } = await generateEmployeeQr("employee-123");

    assert.match(qrImage, /^data:image\/png;base64,/);
});
