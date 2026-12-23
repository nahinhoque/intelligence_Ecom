const test = require("node:test");
const assert = require("node:assert/strict");

const compareController = require("../src/controllers/compareController.js");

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

test("rejects invalid comparison IDs before database access", async () => {
    const response = createResponse();
    await compareController.compareProducts(
        { query: { ids: "first,second" } },
        response
    );

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.success, false);
    assert.match(response.body.message, /invalid/i);
});

test("rejects summary requests with too many products before provider access", async () => {
    const response = createResponse();
    await compareController.compareSummary(
        {
            body: {
                ids: [
                    "507f1f77bcf86cd799439011",
                    "507f1f77bcf86cd799439012",
                    "507f1f77bcf86cd799439013",
                    "507f1f77bcf86cd799439014",
                ],
            },
        },
        response
    );

    assert.equal(response.statusCode, 400);
    assert.match(response.body.message, /two or three/i);
});
