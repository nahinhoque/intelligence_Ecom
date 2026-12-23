const {
    CompareError,
    getComparison,
    parseCompareIds,
} = require("../services/compareService.js");
const { getSummary } = require("../services/compareSummaryService.js");

const respondWithError = (res, error, action) => {
    if (error instanceof CompareError) {
        return res.status(error.statusCode).json({
            success: false,
            message: error.message,
        });
    }

    console.error(`${action} failed:`, error.message);
    return res.status(500).json({
        success: false,
        message: "The product comparison could not be completed.",
    });
};

exports.compareProducts = async (req, res) => {
    try {
        const ids = parseCompareIds(req.query?.ids);
        const data = await getComparison(ids);
        return res.status(200).json({
            success: true,
            message: "Product comparison loaded.",
            data,
        });
    } catch (error) {
        return respondWithError(res, error, "Product comparison");
    }
};

exports.compareSummary = async (req, res) => {
    try {
        const ids = parseCompareIds(req.body?.ids);
        const data = await getSummary({
            ids,
            lang: req.body?.lang,
        });
        return res.status(200).json({
            success: true,
            message: "AI comparison summary loaded.",
            data,
        });
    } catch (error) {
        return respondWithError(res, error, "AI comparison summary");
    }
};
