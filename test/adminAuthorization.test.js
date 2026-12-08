const test = require("node:test");
const assert = require("node:assert/strict");

process.env.JWT_KEY = process.env.JWT_KEY || "test-secret";

const { EncodeToken } = require("../src/utility/tokenHelper.js");
const verifyAdmin = require("../src/middlewares/authVerificaitonAdmin.js");

const createResponse = () => ({
    statusCode: null,
    body: null,
    status(code) {
        this.statusCode = code;
        return this;
    },
    json(body) {
        this.body = body;
        return this;
    },
});

test("admin authorization rejects a signed customer token", () => {
    const response = createResponse();
    let nextCalled = false;

    verifyAdmin(
        {
            cookies: {
                a__token: EncodeToken(
                    "customer@example.com",
                    "64f6c7f4e1d0c5a7b6f12345",
                    "user"
                ),
            },
            headers: {},
        },
        response,
        () => {
            nextCalled = true;
        }
    );

    assert.equal(response.statusCode, 401);
    assert.equal(response.body.message, "Unauthorized: Invalid admin token");
    assert.equal(nextCalled, false);
});

test("admin authorization accepts an admin-role token", () => {
    const response = createResponse();
    let nextCalled = false;

    verifyAdmin(
        {
            cookies: {
                a__token: EncodeToken(
                    "admin@example.com",
                    "64f6c7f4e1d0c5a7b6f12345",
                    "admin"
                ),
            },
            headers: {},
        },
        response,
        () => {
            nextCalled = true;
        }
    );

    assert.equal(response.statusCode, null);
    assert.equal(nextCalled, true);
});
