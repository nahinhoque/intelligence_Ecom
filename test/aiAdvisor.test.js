const test = require("node:test");
const assert = require("node:assert/strict");

const {
    AIAdvisorError,
    generateAdvisorResponse,
} = require("../src/services/aiAdvisor.js");

const advisorOutput = (overrides = {}) => ({
    reply: "A comfortable instrument is a good starting point.",
    follow_up_question: "What is your budget in BDT?",
    search_filters: {
        search_terms: ["guitar"],
        category: "",
        brand: "",
        color: "",
        size: "",
        min_price: 0,
        max_price: 0,
        in_stock_only: false,
        sort_by: "relevance",
    },
    ...overrides,
});

test("sends a bounded conversation as untrusted, stateless Gemini input", async () => {
    let request;
    let requestBody;
    const result = await generateAdvisorResponse({
        message: "I am a beginner looking for a guitar",
        history: [{ role: "user", content: "I like acoustic music." }],
        categories: ["Guitars"],
        brands: ["Brand A"],
        apiKey: "test-key",
        fetchImpl: async (url, options) => {
            assert.equal(
                url,
                "https://generativelanguage.googleapis.com/v1beta/interactions"
            );
            request = { options };
            requestBody = JSON.parse(options.body);
            return {
                ok: true,
                json: async () => ({
                    output_text: JSON.stringify(advisorOutput()),
                }),
            };
        },
    });

    assert.equal(requestBody.store, false);
    assert.equal(request.options.headers["x-goog-api-key"], "test-key");
    assert.equal(requestBody.input.includes("test-key"), false);
    assert.match(requestBody.input, /I like acoustic music/);
    assert.match(requestBody.input, /untrusted data/);
    assert.equal(result.reply, "A comfortable instrument is a good starting point.");
    assert.equal(result.searchIntent.inStockOnly, true);
    assert.deepEqual(result.searchIntent.searchTerms, ["guitar"]);
});

test("maps provider throttling to a safe public error", async () => {
    await assert.rejects(
        generateAdvisorResponse({
            message: "guitar",
            apiKey: "test-key",
            fetchImpl: async () => ({ ok: false, status: 429 }),
        }),
        (error) =>
            error instanceof AIAdvisorError &&
            error.statusCode === 503 &&
            /try again later/i.test(error.message)
    );
});

test("rejects malformed model output instead of returning an unsafe fallback", async () => {
    await assert.rejects(
        generateAdvisorResponse({
            message: "guitar",
            apiKey: "test-key",
            fetchImpl: async () => ({
                ok: true,
                json: async () => ({ output_text: '{"reply":true}' }),
            }),
        }),
        (error) =>
            error instanceof AIAdvisorError &&
            error.statusCode === 502
    );
});
