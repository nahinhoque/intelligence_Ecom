const test = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");

const productModel = require("../src/models/productModel.js");
const categoryModel = require("../src/models/categoryModel.js");
const brandModel = require("../src/models/brandModel.js");
const reviewModel = require("../src/models/reviewModel.js");
const {
    CompareError,
    buildBadges,
    buildSpecMatrix,
    effectivePrice,
    getComparison,
    parseCompareIds,
} = require("../src/services/compareService.js");

const makeProduct = (id, categoryId, overrides = {}) => ({
    _id: new mongoose.Types.ObjectId(id),
    category_id: new mongoose.Types.ObjectId(categoryId),
    brand_id: new mongoose.Types.ObjectId(),
    title: "Catalog instrument",
    images: ["instrument.jpg"],
    sort_description: "A useful instrument.",
    price: 18000,
    is_discount: false,
    discount_price: 0,
    stock: 5,
    color: [],
    size: [],
    specs: [],
    ...overrides,
});

test("accepts only two or three distinct object IDs", () => {
    const ids = [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()];
    assert.deepEqual(
        parseCompareIds(ids.map((id) => id.toString().toUpperCase())),
        ids.map((id) => id.toString())
    );
    assert.throws(() => parseCompareIds([ids[0].toString()]), CompareError);
    assert.throws(
        () =>
            parseCompareIds(
                `${ids[0].toString()},${ids[1].toString()},${ids[0].toString()},`
            ),
        /two or three/
    );
    assert.throws(
        () => parseCompareIds([ids[0].toString(), ids[0].toString()]),
        /once/
    );
    assert.throws(
        () => parseCompareIds([ids[0].toString(), "not-an-object-id"]),
        /invalid/i
    );
});

test("uses a valid discounted price and otherwise keeps the catalog price", () => {
    assert.equal(
        effectivePrice({
            price: 1000,
            discount_price: 800,
            is_discount: true,
        }),
        800
    );
    assert.equal(
        effectivePrice({
            price: 1000,
            discount_price: 1200,
            is_discount: true,
        }),
        1000
    );
});

test("builds ordered spec rows and marks missing or different values", () => {
    const matrix = buildSpecMatrix([
        {
            specs: [
                { key: "Scale", value: "25.5", unit: "in" },
                { key: "Body", value: "Dreadnought", unit: "" },
            ],
        },
        {
            specs: [
                { key: "scale", value: "24.75", unit: "in" },
                { key: "Pickup", value: "Humbucker", unit: "" },
            ],
        },
    ]);

    assert.deepEqual(matrix, [
        {
            label: "Scale",
            values: ["25.5 in", "24.75 in"],
            differs: true,
        },
        {
            label: "Body",
            values: ["Dreadnought", null],
            differs: true,
        },
        {
            label: "Pickup",
            values: [null, "Humbucker"],
            differs: true,
        },
    ]);
});

test("badges identify the lowest-priced item and require enough ratings", () => {
    assert.deepEqual(
        buildBadges([
            { id: "a", price: 100, ratingAvg: 5, ratingCount: 1 },
            { id: "b", price: 80, ratingAvg: 4.7, ratingCount: 5 },
            { id: "c", price: 90, ratingAvg: 4.9, ratingCount: 3 },
        ]),
        { lowest_price: "b", top_rated: "c" }
    );
});

test("loads same-category products in requested order with catalog aggregates", async (t) => {
    const originalProductFind = productModel.find;
    const originalCategoryFind = categoryModel.find;
    const originalBrandFind = brandModel.find;
    const originalReviewAggregate = reviewModel.aggregate;
    const categoryId = new mongoose.Types.ObjectId();
    const brandA = new mongoose.Types.ObjectId();
    const brandB = new mongoose.Types.ObjectId();
    const idA = new mongoose.Types.ObjectId();
    const idB = new mongoose.Types.ObjectId();
    const products = [
        makeProduct(idA, categoryId, {
            brand_id: brandA,
            title: "Affordable guitar",
            price: 14000,
            specs: [{ key: "Scale", value: "25.5", unit: "in" }],
        }),
        makeProduct(idB, categoryId, {
            brand_id: brandB,
            title: "Premium guitar",
            price: 22000,
            is_discount: true,
            discount_price: 19000,
            specs: [{ key: "Scale", value: "24.75", unit: "in" }],
        }),
    ];

    const queryResult = (data) => ({
        select() {
            return this;
        },
        lean: async () => data,
    });
    productModel.find = () => queryResult(products);
    categoryModel.find = () =>
        queryResult([{ _id: categoryId, category_name: "Guitars" }]);
    brandModel.find = () =>
        queryResult([
            { _id: brandA, brand_name: "Maker A" },
            { _id: brandB, brand_name: "Maker B" },
        ]);
    reviewModel.aggregate = async () => [
        {
            _id: idA,
            average: 4,
            count: 4,
            latestReviewAt: new Date("2025-01-02T00:00:00.000Z"),
        },
        {
            _id: idB,
            average: 5,
            count: 5,
            latestReviewAt: new Date("2025-01-03T00:00:00.000Z"),
        },
    ];

    t.after(() => {
        productModel.find = originalProductFind;
        categoryModel.find = originalCategoryFind;
        brandModel.find = originalBrandFind;
        reviewModel.aggregate = originalReviewAggregate;
    });

    const result = await getComparison([idB.toString(), idA.toString()]);

    assert.deepEqual(
        result.products.map((product) => product.id),
        [idB.toString(), idA.toString()]
    );
    assert.equal(result.products[0].price, 19000);
    assert.equal(result.products[0].originalPrice, 22000);
    assert.equal(result.products[0].categoryName, "Guitars");
    assert.equal(result.products[0].ratingAvg, 5);
    assert.deepEqual(result.badges, {
        lowest_price: idA.toString(),
        top_rated: idB.toString(),
    });
    assert.equal(result.matrix[0].differs, true);
});

test("rejects comparisons across categories without querying category metadata", async (t) => {
    const originalProductFind = productModel.find;
    const originalCategoryFind = categoryModel.find;
    const originalBrandFind = brandModel.find;
    const originalReviewAggregate = reviewModel.aggregate;
    const idA = new mongoose.Types.ObjectId();
    const idB = new mongoose.Types.ObjectId();
    const products = [
        makeProduct(idA, new mongoose.Types.ObjectId()),
        makeProduct(idB, new mongoose.Types.ObjectId()),
    ];
    productModel.find = () => ({
        select() {
            return this;
        },
        lean: async () => products,
    });
    categoryModel.find = () => {
        assert.fail("Different categories must be rejected before lookup.");
    };
    brandModel.find = originalBrandFind;
    reviewModel.aggregate = originalReviewAggregate;
    t.after(() => {
        productModel.find = originalProductFind;
        categoryModel.find = originalCategoryFind;
        brandModel.find = originalBrandFind;
        reviewModel.aggregate = originalReviewAggregate;
    });

    await assert.rejects(
        getComparison([idA.toString(), idB.toString()]),
        /same category/
    );
});
