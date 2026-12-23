const mongoose = require("mongoose");

const CompareSummarySchema = new mongoose.Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true,
        },
        content: {
            type: mongoose.Schema.Types.Mixed,
            required: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
            expires: 60 * 60 * 24 * 7,
        },
    },
    {
        versionKey: false,
    }
);

module.exports = mongoose.model("compare_summaries", CompareSummarySchema);
