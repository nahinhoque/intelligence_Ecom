const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const productModel = require("../src/models/productModel.js");
const productController = require("../src/controllers/productController.js");
const {
    normalizeProductSpecs,
    ProductSpecsValidationError,
} = require("../src/services/productSpecs.js");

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

test("normalizes spec rows and skips blank editor rows", () => {
    assert.deepEqual(
        normalizeProductSpecs([
            { key: " Scale length ", value: " 25.5 ", unit: " in " },
            { key: "", value: "", unit: "" },
        ]),
        [{ key: "Scale length", value: "25.5", unit: "in" }]
    );
});

test("rejects incomplete, duplicate, and oversized specs", () => {
    assert.throws(
        () => normalizeProductSpecs([{ key: "Body", value: "" }]),
        ProductSpecsValidationError
    );
    assert.throws(
        () =>
            normalizeProductSpecs([
                { key: "Body", value: "Dreadnought" },
                { key: "body", value: "Concert" },
            ]),
        /unique/
    );
    assert.throws(
        () =>
            normalizeProductSpecs(
                Array.from({ length: 31 }, (_, index) => ({
                    key: `Spec ${index}`,
                    value: "value",
                }))
            ),
        /at most 30/
    );
});

test("rejects invalid specifications before creating a product", async (t) => {
    const originalCreate = productModel.create;
    productModel.create = () => {
        assert.fail("Invalid specifications must not reach MongoDB.");
    };
    t.after(() => {
        productModel.create = originalCreate;
    });

    const response = createResponse();
    await productController.createProduct(
        { body: { specs: [{ key: "Body", value: "" }] } },
        response
    );

    assert.equal(response.statusCode, 400);
    assert.match(response.body.message, /needs a key and value/);
});

test("leaves specs untouched in a partial product update when omitted", async (t) => {
    const originalFindByIdAndUpdate = productModel.findByIdAndUpdate;
    let update;
    productModel.findByIdAndUpdate = async (_id, fields) => {
        update = fields;
        return { _id: new mongoose.Types.ObjectId(), title: fields.title };
    };
    t.after(() => {
        productModel.findByIdAndUpdate = originalFindByIdAndUpdate;
    });

    const response = createResponse();
    await productController.updateProduct(
        {
            params: { id: new mongoose.Types.ObjectId().toString() },
            body: { title: "Updated title" },
        },
        response
    );

    assert.equal(response.statusCode, 200);
    assert.equal(update.title, "Updated title");
    assert.equal(Object.hasOwn(update, "specs"), false);
});
