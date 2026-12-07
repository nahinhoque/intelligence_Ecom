const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const productModel = require("../src/models/productModel.js");
const productController = require("../src/controllers/productController.js");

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

test("rejects malformed related-product IDs before querying MongoDB", async () => {
    const originalFindById = productModel.findById;
    productModel.findById = () => {
        assert.fail("MongoDB should not be queried for an invalid product ID.");
    };

    try {
        const response = createResponse();
        await productController.relatedProducts(
            { params: { id: "invalid-id" } },
            response
        );

        assert.equal(response.statusCode, 400);
        assert.match(response.body.message, /Invalid product ID/);
    } finally {
        productModel.findById = originalFindById;
    }
});

test("returns in-stock products ranked by shared category and brand", async (t) => {
    const originalFindById = productModel.findById;
    const originalAggregate = productModel.aggregate;
    const sourceId = new mongoose.Types.ObjectId();
    const categoryId = new mongoose.Types.ObjectId();
    const brandId = new mongoose.Types.ObjectId();
    let capturedPipeline;

    productModel.findById = () => ({
        select() {
            return this;
        },
        lean: async () => ({ _id: sourceId, category_id: categoryId, brand_id: brandId }),
    });
    productModel.aggregate = async (pipeline) => {
        capturedPipeline = pipeline;
        return [{ _id: new mongoose.Types.ObjectId(), title: "Similar instrument" }];
    };

    t.after(() => {
        productModel.findById = originalFindById;
        productModel.aggregate = originalAggregate;
    });

    const response = createResponse();
    await productController.relatedProducts(
        { params: { id: sourceId.toString() } },
        response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(response.body.data.products[0].title, "Similar instrument");
    assert.equal(capturedPipeline[0].$match._id.$ne.toString(), sourceId.toString());
    assert.deepEqual(capturedPipeline[0].$match.stock, { $gt: 0 });
    assert.equal(capturedPipeline[0].$match.$or[0].category_id, categoryId);
    assert.equal(capturedPipeline[0].$match.$or[1].brand_id, brandId);
    assert.equal(capturedPipeline[1].$addFields._relatedScore.$add.length, 2);
    assert.deepEqual(capturedPipeline[2].$sort, {
        _relatedScore: -1,
        createdAt: -1,
    });
    assert.equal(capturedPipeline[3].$limit, 4);
});

test("returns not found when the source product does not exist", async (t) => {
    const originalFindById = productModel.findById;
    productModel.findById = () => ({
        select() {
            return this;
        },
        lean: async () => null,
    });

    t.after(() => {
        productModel.findById = originalFindById;
    });

    const response = createResponse();
    await productController.relatedProducts(
        { params: { id: new mongoose.Types.ObjectId().toString() } },
        response
    );

    assert.equal(response.statusCode, 404);
    assert.match(response.body.message, /Product not found/);
});
