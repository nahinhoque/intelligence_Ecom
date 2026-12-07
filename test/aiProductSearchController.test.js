const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const brandModel = require("../src/models/brandModel.js");
const categoryModel = require("../src/models/categoryModel.js");
const productModel = require("../src/models/productModel.js");
const aiProductSearchController = require("../src/controllers/aiProductSearchController.js");

const createFindQuery = (items) => ({
    select() {
        return this;
    },
    limit() {
        return this;
    },
    lean: async () => items,
});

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

test("validates the query before reading catalog data", async () => {
    const originalFind = categoryModel.find;
    categoryModel.find = () => {
        assert.fail("Catalog should not be read for an empty query.");
    };

    try {
        const response = createResponse();
        await aiProductSearchController.aiProductSearch(
            { body: { query: " " } },
            response
        );

        assert.equal(response.statusCode, 400);
        assert.match(response.body.message, /Enter what you are looking for/);
    } finally {
        categoryModel.find = originalFind;
    }
});

test("uses AI intent only to build a MongoDB query and returns database products", async (t) => {
    const originalCategoryFind = categoryModel.find;
    const originalBrandFind = brandModel.find;
    const originalAggregate = productModel.aggregate;
    const originalFetch = global.fetch;
    const originalApiKey = process.env.GEMINI_API_KEY;
    const categoryId = new mongoose.Types.ObjectId();
    const brandId = new mongoose.Types.ObjectId();
    let capturedPipeline;

    categoryModel.find = () =>
        createFindQuery([{ _id: categoryId, category_name: "bags" }]);
    brandModel.find = () =>
        createFindQuery([{ _id: brandId, brand_name: "acme" }]);
    productModel.aggregate = async (pipeline) => {
        capturedPipeline = pipeline;
        return [
            {
                totalCount: [{ count: 1 }],
                products: [{ _id: new mongoose.Types.ObjectId(), title: "Work bag" }],
            },
        ];
    };
    process.env.GEMINI_API_KEY = "test-key";
    global.fetch = async () => ({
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
                                brand: "acme",
                                color: "",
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
    });

    t.after(() => {
        categoryModel.find = originalCategoryFind;
        brandModel.find = originalBrandFind;
        productModel.aggregate = originalAggregate;
        global.fetch = originalFetch;
        if (originalApiKey === undefined) {
            delete process.env.GEMINI_API_KEY;
        } else {
            process.env.GEMINI_API_KEY = originalApiKey;
        }
    });

    const response = createResponse();
    await aiProductSearchController.aiProductSearch(
        {
            body: {
                query: "work bag under 5000",
                per_page: 12,
                page_no: 1,
            },
        },
        response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.products[0].title, "Work bag");
    assert.equal(capturedPipeline[0].$match.category_id.toString(), categoryId.toString());
    assert.equal(capturedPipeline[0].$match.brand_id.toString(), brandId.toString());
    assert.equal(capturedPipeline[2].$match._aiEffectivePrice.$lte, 5000);
});
