const brandModel = require("../models/brandModel.js");
const categoryModel = require("../models/categoryModel.js");
const productModel = require("../models/productModel.js");
const {
    AIAdvisorError,
    generateAdvisorResponse,
} = require("../services/aiAdvisor.js");
const { buildProductSearchPipeline } = require("../services/aiProductSearch.js");

const MAX_MESSAGE_LENGTH = 300;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_ITEM_LENGTH = 500;
const MAX_RECOMMENDATIONS = 5;

const isProductIntent = (intent) =>
    intent.searchTerms.length > 0 ||
    Boolean(intent.category || intent.brand || intent.color || intent.size) ||
    intent.minPrice !== null ||
    intent.maxPrice !== null;

const toPublicProduct = (product) => ({
    _id: product._id,
    title: typeof product.title === "string" ? product.title : "",
    price:
        product.is_discount === true &&
        Number.isFinite(product.discount_price) &&
        product.discount_price > 0
            ? product.discount_price
            : product.price,
    image: Array.isArray(product.images)
        ? product.images.find((image) => typeof image === "string" && image) || ""
        : "",
    hasOptions:
        (Array.isArray(product.color) && product.color.length > 0) ||
        (Array.isArray(product.size) && product.size.length > 0),
});

exports.chat = async (req, res) => {
    const message =
        typeof req.body?.message === "string" ? req.body.message.trim() : "";
    const history = req.body?.history === undefined ? [] : req.body.history;

    if (!message) {
        return res.status(400).json({
            success: false,
            message: "Enter a message for the advisor.",
        });
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
        return res.status(400).json({
            success: false,
            message: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
        });
    }

    if (
        !Array.isArray(history) ||
        history.length > MAX_HISTORY_ITEMS ||
        history.some(
            (item) =>
                !item ||
                typeof item !== "object" ||
                Array.isArray(item) ||
                !["user", "assistant"].includes(item.role) ||
                typeof item.content !== "string" ||
                !item.content.trim() ||
                item.content.length > MAX_HISTORY_ITEM_LENGTH
        )
    ) {
        return res.status(400).json({
            success: false,
            message: "Conversation history is invalid.",
        });
    }

    const safeHistory = history.map(({ role, content }) => ({
        role,
        content: content.trim(),
    }));

    try {
        const [categoryDocs, brandDocs] = await Promise.all([
            categoryModel
                .find({})
                .select("category_name")
                .limit(100)
                .lean(),
            brandModel.find({}).select("brand_name").limit(100).lean(),
        ]);
        const categories = categoryDocs
            .map((item) => item.category_name)
            .filter((name) => typeof name === "string")
            .map((name) => name.slice(0, 60));
        const brands = brandDocs
            .map((item) => item.brand_name)
            .filter((name) => typeof name === "string")
            .map((name) => name.slice(0, 60));

        const advisorResponse = await generateAdvisorResponse({
            message,
            history: safeHistory,
            categories,
            brands,
        });

        let products = [];
        let reply = advisorResponse.reply;
        if (isProductIntent(advisorResponse.searchIntent)) {
            const category = categoryDocs.find(
                (item) =>
                    item.category_name?.toLocaleLowerCase() ===
                    advisorResponse.searchIntent.category.toLocaleLowerCase()
            );
            const brand = brandDocs.find(
                (item) =>
                    item.brand_name?.toLocaleLowerCase() ===
                    advisorResponse.searchIntent.brand.toLocaleLowerCase()
            );
            const result = await productModel.aggregate(
                buildProductSearchPipeline({
                    intent: advisorResponse.searchIntent,
                    categoryId: category?._id || null,
                    brandId: brand?._id || null,
                    pageNo: 1,
                    perPage: MAX_RECOMMENDATIONS,
                })
            );
            products = (result[0]?.products || []).map(toPublicProduct);

            if (!products.length) {
                reply =
                    `${reply} I couldn't find an in-stock match for those preferences. ` +
                    "Could you adjust the budget or describe another option?";
            }
        }

        return res.status(200).json({
            success: true,
            message: "Advisor response generated.",
            data: {
                reply,
                followUp: advisorResponse.followUpQuestion,
                products,
            },
        });
    } catch (error) {
        if (error instanceof AIAdvisorError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message,
            });
        }

        console.error("AI advisor request failed:", error.message);
        return res.status(500).json({
            success: false,
            message: "The AI advisor could not complete this request.",
        });
    }
};
