const test = require("node:test");
const assert = require("node:assert/strict");

const cloudinary = require("cloudinary").v2;
const fileController = require("../src/controllers/fileController.js");

test("returns actionable response for Cloudinary's wrapped 403 upload error", async (t) => {
    const configKeys = [
        "CLOUDINARY_CLOUD_NAME",
        "CLOUDINARY_API_KEY",
        "CLOUDINARY_API_SECRET",
    ];
    const previousConfig = Object.fromEntries(
        configKeys.map((key) => [key, process.env[key]])
    );
    process.env.CLOUDINARY_CLOUD_NAME = "test-cloud";
    process.env.CLOUDINARY_API_KEY = "test-key";
    process.env.CLOUDINARY_API_SECRET = "test-secret";

    const originalUploadStream = cloudinary.uploader.upload_stream;
    const originalConsoleError = console.error;
    t.after(() => {
        cloudinary.uploader.upload_stream = originalUploadStream;
        console.error = originalConsoleError;
        for (const [key, value] of Object.entries(previousConfig)) {
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }
    });

    cloudinary.uploader.upload_stream = (_options, callback) => ({
        end() {
            callback({
                error: {
                    message: "Server returned unexpected status code - 403",
                    http_code: 403,
                },
            });
        },
    });
    console.error = () => {};

    const response = {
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
    };

    await fileController.fileUpload(
        { file: { buffer: Buffer.from("image"), mimetype: "image/png" } },
        response
    );

    assert.equal(response.statusCode, 502);
    assert.match(response.body.message, /Cloudinary denied this upload/);
});
