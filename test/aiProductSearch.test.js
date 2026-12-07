const test = require("node:test");
const assert = require("node:assert/strict");

const {
    AIProductSearchError,
    buildProductSearchPipeline,
    generateSearchIntent,
    normalizeSearchIntent,
} = require("../src/services/aiProductSearch.js");

test("normalizes AI filters and accepts only known categories and brands", () => {
    const intent = normalizeSearchIntent(
        {
            search_terms: ["office bag", "office bag", "black"],
            category: "BAGS",
            brand: "unknown brand",
            color: "black",
            size: "",
            min_price: 8000,
            max_price: 3000,
            in_stock_only: true,
            sort_by: "invalid",
        },
        { categories: ["bags"], brands: ["known brand"] }
    );

    assert.deepEqual(intent, {
        searchTerms: ["office", "bag", "black"],
        category: "bags",
        brand: "",
        color: "black",
        size: "",
        minPrice: null,
        maxPrice: null,
        inStockOnly: true,
        sortBy: "relevance",
    });
});

test("builds a database-only product pipeline with escaped text and effective prices", () => {
    const pipeline = buildProductSearchPipeline({
        intent: {
            searchTerms: ["bag+"],
            category: "bags",
            brand: "acme",
            color: "navy",
            size: "large",
            minPrice: 1000,
            maxPrice: 5000,
            inStockOnly: true,
            sortBy: "price_ascending",
        },
        categoryId: "category-id",
        brandId: "brand-id",
        pageNo: 2,
        perPage: 12,
    });

    assert.equal(pipeline[0].$match.category_id, "category-id");
    assert.equal(pipeline[0].$match.brand_id, "brand-id");
    assert.deepEqual(pipeline[0].$match.stock, { $gt: 0 });
    assert.deepEqual(pipeline[0].$match.color, {
        $regex: "navy",
        $options: "i",
    });
    assert.equal(
        pipeline[0].$match.$or[0].$or[0].title.$regex,
        "bag\\+"
    );
    assert.deepEqual(pipeline[2].$match, {
        _aiEffectivePrice: { $gte: 1000, $lte: 5000 },
    });
    assert.deepEqual(
        pipeline.at(-1).$facet.products.slice(0, 3),
        [
            { $sort: { _aiEffectivePrice: 1, createdAt: -1 } },
            { $skip: 12 },
            { $limit: 12 },
        ]
    );
});

test("requests structured, stateless Gemini output and validates it", async () => {
    let request;
    const intent = await generateSearchIntent({
        query: "black work bag under 5000",
        categories: ["bags"],
        brands: ["acme"],
        apiKey: "test-key",
        model: "test-model",
        fetchImpl: async (url, options) => {
            request = { url, options };
            return {
                ok: true,
                json: async () => ({
                    steps: [
                        {
                            type: "model_output",
                            content: [
                                {
                                    type: "text",
                                    text: JSON.stringify({
                                        search_terms: ["work bag"],
                                        category: "bags",
                                        brand: "",
                                        color: "black",
                                        size: "",
                                        min_price: 0,
                                        max_price: 5000,
                                        in_stock_only: false,
                                        sort_by: "relevance",
                                    }),
                                },
                            ],
                        },
                    ],
                }),
            };
        },
    });

    assert.equal(
        request.url,
        "https://generativelanguage.googleapis.com/v1beta/interactions"
    );
    assert.equal(request.options.headers["x-goog-api-key"], "test-key");
    assert.equal(request.options.headers["Api-Revision"], "2026-05-20");
    const requestBody = JSON.parse(request.options.body);
    assert.equal(requestBody.model, "test-model");
    assert.equal(requestBody.store, false);
    assert.match(requestBody.input, /black work bag under 5000/);
    assert.deepEqual(intent, {
        searchTerms: ["work", "bag"],
        category: "bags",
        brand: "",
        color: "black",
        size: "",
        minPrice: null,
        maxPrice: 5000,
        inStockOnly: false,
        sortBy: "relevance",
    });
});

test("fails with a setup hint when no Gemini key is configured", async () => {
    await assert.rejects(
        generateSearchIntent({
            query: "blue shirt",
            apiKey: "",
            fetchImpl: async () => {
                assert.fail("Should not call Gemini without an API key.");
            },
        }),
        (error) =>
            error instanceof AIProductSearchError &&
            error.statusCode === 503 &&
            /GEMINI_API_KEY/.test(error.message)
    );
});

test("reports free-tier throttling without exposing provider response details", async () => {
    await assert.rejects(
        generateSearchIntent({
            query: "blue shirt",
            apiKey: "test-key",
            fetchImpl: async () => ({ ok: false, status: 429 }),
        }),
        (error) =>
            error instanceof AIProductSearchError &&
            error.statusCode === 503 &&
            /free-tier limit/.test(error.message)
    );
});
