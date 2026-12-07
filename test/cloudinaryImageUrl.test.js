const test = require("node:test");
const assert = require("node:assert/strict");
const isCloudinarySecureUrl = require("../src/utility/isCloudinarySecureUrl.js");

test("accepts only HTTPS Cloudinary image URLs", () => {
    assert.equal(
        isCloudinarySecureUrl("https://res.cloudinary.com/demo/image/upload/sample.jpg"),
        true
    );
    assert.equal(isCloudinarySecureUrl("http://res.cloudinary.com/demo/image.jpg"), false);
    assert.equal(isCloudinarySecureUrl("https://example.com/image.jpg"), false);
    assert.equal(isCloudinarySecureUrl("api-img-Fender.jpg"), false);
    assert.equal(isCloudinarySecureUrl(null), false);
});
