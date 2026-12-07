const brandModel = require("../models/brandModel.js");
const categoryModel = require("../models/categoryModel.js");
const productModel = require("../models/productModel.js");
const {
    AIProductSearchError,
    buildProductSearchPipeline,
    generateSearchIntent,
} = require("../services/aiProductSearch.js");

const MAX_QUERY_LENGTH = 300;
const MAX_PAGE_NUMBER = 10000;
const MAX_PAGE_SIZE = 48;

const parseBoundedInteger = (value, fallback, maximum) => {
    const parsed =
        typeof value === "number" || (typeof value === "string" && /^\d+$/.test(value))
            ? Number(value)
            : Number.NaN;
    return Number.isInteger(parsed)
        ? Math.max(1, Math.min(parsed, maximum))
        : fallback;
};

exports.aiProductSearch = async (req, res) => {
    const query =
        typeof req.body?.query === "string" ? req.body.query.trim() : "";

    if (!query) {
        return res.status(400).json({
            success: false,
            message: "Enter what you are looking for.",
        });
    }

    if (query.length > MAX_QUERY_LENGTH) {
        return res.status(400).json({
            success: false,
            message: `Search text must be ${MAX_QUERY_LENGTH} characters or fewer.`,
        });
    }

    const pageNo = parseBoundedInteger(
        req.body?.page_no,
        1,
        MAX_PAGE_NUMBER
    );
    const perPage = parseBoundedInteger(
        req.body?.per_page,
        12,
        MAX_PAGE_SIZE
    );

    try {
        const [categoryDocs, brandDocs] = await Promise.all([
            categoryModel
                .find({})
                .select("category_name")
                .limit(100)
                .lean(),
            brandModel.find({}).select("brand_name").limit(100).lean(),
        ]);
        const categories = categoryDocs.map((item) =>
            item.category_name.slice(0, 60)
        );
        const brands = brandDocs.map((item) => item.brand_name.slice(0, 60));

        const intent = await generateSearchIntent({
            query,
            categories,
            brands,
        });

        if (
            !intent.searchTerms.length &&
            !intent.category &&
            !intent.brand &&
            !intent.color &&
            !intent.size &&
            intent.minPrice === null &&
            intent.maxPrice === null
        ) {
            return res.status(422).json({
                success: false,
                message:
                    "I couldn't identify a product or filter in that search. Try describing the item, color, category, or budget.",
            });
        }

        const category = categoryDocs.find(
            (item) =>
                item.category_name.toLocaleLowerCase() ===
                intent.category.toLocaleLowerCase()
        );
        const brand = brandDocs.find(
            (item) =>
                item.brand_name.toLocaleLowerCase() ===
                intent.brand.toLocaleLowerCase()
        );

        const results = await productModel.aggregate(
            buildProductSearchPipeline({
                intent,
                categoryId: category?._id || null,
                brandId: brand?._id || null,
                pageNo,
                perPage,
            })
        );

        const data = results[0] || { totalCount: [], products: [] };
        return res.status(200).json({
            success: true,
            message: "AI product search completed.",
            data: {
                ...data,
                intent,
                query,
            },
        });
    } catch (error) {
        if (error instanceof AIProductSearchError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("AI product search failed:", error.message);
        return res.status(500).json({
            success: false,
            message: "AI product search failed. Check the server logs.",
        });
    }
};
