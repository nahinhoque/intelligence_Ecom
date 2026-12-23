const MAX_SPECS = 30;
const MAX_KEY_LENGTH = 60;
const MAX_VALUE_LENGTH = 200;
const MAX_UNIT_LENGTH = 20;

class ProductSpecsValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = "ProductSpecsValidationError";
    }
}

const normalizeProductSpecs = (specs) => {
    if (!Array.isArray(specs)) {
        throw new ProductSpecsValidationError(
            "Product specifications must be a list."
        );
    }

    if (specs.length > MAX_SPECS) {
        throw new ProductSpecsValidationError(
            `Products can have at most ${MAX_SPECS} specifications.`
        );
    }

    const normalized = [];
    const keys = new Set();

    for (const spec of specs) {
        if (!spec || typeof spec !== "object" || Array.isArray(spec)) {
            throw new ProductSpecsValidationError(
                "Each product specification must have a key and value."
            );
        }

        const key = typeof spec.key === "string" ? spec.key.trim() : "";
        const value = typeof spec.value === "string" ? spec.value.trim() : "";
        const unit = spec.unit === undefined ? "" : spec.unit;

        if (!key && !value && !unit) {
            continue;
        }

        if (!key || !value || typeof unit !== "string") {
            throw new ProductSpecsValidationError(
                "Each product specification needs a key and value."
            );
        }
        if (
            key.length > MAX_KEY_LENGTH ||
            value.length > MAX_VALUE_LENGTH ||
            unit.trim().length > MAX_UNIT_LENGTH
        ) {
            throw new ProductSpecsValidationError(
                "A product specification exceeds the allowed length."
            );
        }

        const normalizedKey = key.toLocaleLowerCase();
        if (keys.has(normalizedKey)) {
            throw new ProductSpecsValidationError(
                "Specification keys must be unique for each product."
            );
        }

        keys.add(normalizedKey);
        normalized.push({ key, value, unit: unit.trim() });
    }

    return normalized;
};

module.exports = {
    MAX_SPECS,
    ProductSpecsValidationError,
    normalizeProductSpecs,
};
