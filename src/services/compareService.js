const mongoose = require("mongoose");
const brandModel = require("../models/brandModel.js");
const categoryModel = require("../models/categoryModel.js");
const productModel = require("../models/productModel.js");
const reviewModel = require("../models/reviewModel.js");

const MAX_COMPARE_PRODUCTS = 3;
const PRODUCT_FIELDS =
    "_id title images sort_description price is_discount discount_price stock color size specs category_id brand_id";

class CompareError extends Error {
    constructor(message, statusCode = 400) {
        super(message);
        this.name = "CompareError";
        this.statusCode = statusCode;
    }
}

const parseCompareIds = (input) => {
    if (
        (Array.isArray(input) &&
            (input.length < 2 || input.length > MAX_COMPARE_PRODUCTS)) ||
        (typeof input === "string" && input.length > 74)
    ) {
        throw new CompareError("Choose two or three products to compare.");
    }

    const rawIds = Array.isArray(input)
        ? input
        : typeof input === "string"
          ? input.split(",")
          : [];
    const ids = rawIds.map((id) =>
        typeof id === "string" ? id.trim().toLowerCase() : ""
    );

    if (
        ids.length < 2 ||
        ids.length > MAX_COMPARE_PRODUCTS ||
        ids.some((id) => !id)
    ) {
        throw new CompareError("Choose two or three products to compare.");
    }

    if (new Set(ids).size !== ids.length) {
        throw new CompareError("A product can only be compared once.");
    }

    if (!ids.every((id) => /^[a-f\d]{24}$/i.test(id))) {
        throw new CompareError("One or more product IDs are invalid.");
    }

    return ids;
};

const cleanText = (value, maxLength) =>
    typeof value === "string"
        ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength)
        : "";

const effectivePrice = (product) => {
    const price = Number(product.price);
    const discountPrice = Number(product.discount_price);
    return (
        product.is_discount === true &&
        Number.isFinite(discountPrice) &&
        discountPrice > 0 &&
        discountPrice < price
    )
        ? discountPrice
        : price;
};

const normalizeSpecs = (specs) =>
    (Array.isArray(specs) ? specs : [])
        .filter(
            (spec) =>
                spec &&
                typeof spec.key === "string" &&
                typeof spec.value === "string" &&
                spec.key.trim() &&
                spec.value.trim()
        )
        .slice(0, 30)
        .map((spec) => ({
            key: cleanText(spec.key, 60),
            value: cleanText(spec.value, 200),
            unit: cleanText(spec.unit, 20),
        }))
        .filter((spec) => spec.key && spec.value);

const buildSpecMatrix = (products) => {
    const orderedKeys = [];
    const seenKeys = new Set();

    for (const product of products) {
        for (const spec of product.specs || []) {
            const normalizedKey = spec.key.trim().toLocaleLowerCase();
            if (normalizedKey && !seenKeys.has(normalizedKey)) {
                seenKeys.add(normalizedKey);
                orderedKeys.push({ normalizedKey, label: spec.key.trim() });
            }
        }
    }

    return orderedKeys.map(({ normalizedKey, label }) => {
        const values = products.map((product) => {
            const spec = (product.specs || []).find(
                (item) =>
                    item.key.trim().toLocaleLowerCase() === normalizedKey
            );
            return spec
                ? [spec.value.trim(), spec.unit?.trim()]
                      .filter(Boolean)
                      .join(" ")
                : null;
        });
        const presentValues = values
            .filter((value) => value !== null)
            .map((value) => value.toLocaleLowerCase());
        const differs =
            new Set(presentValues).size > 1 ||
            (presentValues.length > 0 && presentValues.length < values.length);

        return { label, values, differs };
    });
};

const buildBadges = (products) => {
    if (!products.length) {
        return { lowest_price: null, top_rated: null };
    }

    const lowestPrice = products.reduce((lowest, product) =>
        product.price < lowest.price ? product : lowest
    );
    const ratedProducts = products.filter(
        (product) => product.ratingCount >= 3 && product.ratingAvg !== null
    );
    const topRated = ratedProducts.reduce(
        (best, product) =>
            !best || product.ratingAvg > best.ratingAvg ? product : best,
        null
    );

    return {
        lowest_price: lowestPrice.id,
        top_rated: topRated?.id || null,
    };
};

const loadComparisonProducts = async (ids) => {
    const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));
    const productDocs = await productModel
        .find({ _id: { $in: objectIds } })
        .select(PRODUCT_FIELDS)
        .lean();

    if (productDocs.length !== ids.length) {
        throw new CompareError(
            "One or more products could not be found.",
            404
        );
    }

    const productById = new Map(
        productDocs.map((product) => [String(product._id), product])
    );
    const orderedProducts = ids.map((id) => productById.get(id));
    const categoryIds = new Set(
        orderedProducts.map((product) => String(product.category_id))
    );

    if (categoryIds.size !== 1) {
        throw new CompareError(
            "Please compare products from the same category."
        );
    }

    const uniqueIds = (field) => [
        ...new Set(
            orderedProducts
                .map((product) => product[field])
                .filter(Boolean)
                .map(String)
        ),
    ].map((id) => new mongoose.Types.ObjectId(id));
    const [categories, brands, reviewStats] = await Promise.all([
        categoryModel
            .find({ _id: { $in: uniqueIds("category_id") } })
            .select("category_name")
            .lean(),
        brandModel
            .find({ _id: { $in: uniqueIds("brand_id") } })
            .select("brand_name")
            .lean(),
        reviewModel.aggregate([
            { $match: { product_id: { $in: objectIds } } },
            {
                $group: {
                    _id: "$product_id",
                    average: { $avg: "$rating" },
                    count: { $sum: 1 },
                    latestReviewAt: { $max: "$updatedAt" },
                },
            },
        ]),
    ]);

    const categoryNames = new Map(
        categories.map((item) => [String(item._id), cleanText(item.category_name, 80)])
    );
    const brandNames = new Map(
        brands.map((item) => [String(item._id), cleanText(item.brand_name, 80)])
    );
    const statsByProduct = new Map(
        reviewStats.map((stats) => [String(stats._id), stats])
    );

    const products = orderedProducts.map((product) => {
        const id = String(product._id);
        const stats = statsByProduct.get(id);
        const ratingCount = stats?.count || 0;
        const ratingAvg =
            ratingCount && Number.isFinite(stats.average)
                ? Number(stats.average.toFixed(1))
                : null;
        const colors = Array.isArray(product.color) ? product.color : [];
        const sizes = Array.isArray(product.size) ? product.size : [];

        return {
            id,
            title: cleanText(product.title, 180),
            description: cleanText(product.sort_description, 500),
            image: Array.isArray(product.images)
                ? product.images.find(
                      (image) => typeof image === "string" && image.trim()
                  ) || ""
                : "",
            categoryId: String(product.category_id),
            categoryName:
                categoryNames.get(String(product.category_id)) || "",
            brandName: brandNames.get(String(product.brand_id)) || "",
            price: effectivePrice(product),
            originalPrice: Number(product.price),
            isDiscount: product.is_discount === true,
            stock: Number(product.stock) || 0,
            hasOptions: colors.length > 0 || sizes.length > 0,
            ratingAvg,
            ratingCount,
            specs: normalizeSpecs(product.specs),
            latestReviewAt: stats?.latestReviewAt
                ? new Date(stats.latestReviewAt).toISOString()
                : null,
        };
    });

    return products;
};

const getComparison = async (ids) => {
    const products = await loadComparisonProducts(ids);
    return {
        products: products.map(({ latestReviewAt, ...product }) => product),
        matrix: buildSpecMatrix(products),
        badges: buildBadges(products),
    };
};

module.exports = {
    MAX_COMPARE_PRODUCTS,
    CompareError,
    buildBadges,
    buildSpecMatrix,
    effectivePrice,
    getComparison,
    loadComparisonProducts,
    parseCompareIds,
};
