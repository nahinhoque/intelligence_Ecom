const test = require("node:test");
const assert = require("node:assert/strict");
const {
    buildAtlasSeedListUri,
    resolveMongoConnectionUri,
} = require("../src/config/database.js");

const atlasSrvRecords = [
    { name: "ac-test-shard-00-00.example.mongodb.net", port: 27017 },
    { name: "ac-test-shard-00-01.example.mongodb.net", port: 27017 },
];

test("builds a TLS seed-list URI and preserves Atlas credentials and options", () => {
    const sourceUri = new URL(
        "mongodb+srv://cluster.example.mongodb.net/shop?retryWrites=true&w=majority"
    );
    sourceUri.username = "test-user";
    sourceUri.password = "p%40ss";

    const seedListUri = buildAtlasSeedListUri(sourceUri.href, atlasSrvRecords);
    const queryStart = seedListUri.indexOf("?");
    const options = new URLSearchParams(seedListUri.slice(queryStart + 1));

    assert.match(seedListUri, /test-user/);
    assert.match(seedListUri, /p%40ss/);
    assert.match(seedListUri, /ac-test-shard-00-00\.example\.mongodb\.net:27017/);
    assert.ok(
        seedListUri.endsWith(
            "/shop?retryWrites=true&w=majority&tls=true&authSource=admin"
        )
    );
    assert.equal(options.get("retryWrites"), "true");
    assert.equal(options.get("w"), "majority");
    assert.equal(options.get("tls"), "true");
    assert.equal(options.get("authSource"), "admin");
    assert.match(seedListUri, /ac-test-shard-00-00\.example\.mongodb\.net:27017/);
    assert.match(seedListUri, /ac-test-shard-00-01\.example\.mongodb\.net:27017/);
});

test("falls back to Atlas seed hosts when the DNS TXT query times out", async () => {
    const sourceUri = new URL(
        "mongodb+srv://cluster.example.mongodb.net/shop?tls=true&authSource=custom"
    );
    sourceUri.username = "test-user";
    sourceUri.password = "test-password";
    let srvQuery;

    const connection = await resolveMongoConnectionUri(sourceUri.href, {
        resolveTxt: async () => {
            const error = new Error("DNS TXT lookup timed out");
            error.code = "ETIMEOUT";
            throw error;
        },
        resolveSrv: async (query) => {
            srvQuery = query;
            return atlasSrvRecords;
        },
    });

    assert.equal(
        srvQuery,
        "_mongodb._tcp.cluster.example.mongodb.net"
    );
    assert.equal(connection.usedSeedListFallback, true);
    const queryStart = connection.uri.indexOf("?");
    const options = new URLSearchParams(connection.uri.slice(queryStart + 1));
    assert.equal(options.get("tls"), "true");
    assert.equal(options.get("authSource"), "custom");
});

test("keeps the normal SRV URI when its DNS TXT record is available", async () => {
    const sourceUri = "mongodb+srv://cluster.example.mongodb.net/shop";
    const connection = await resolveMongoConnectionUri(sourceUri, {
        resolveTxt: async () => [["authSource=admin"]],
        resolveSrv: async () => {
            assert.fail("SRV resolution is not needed when TXT DNS works.");
        },
    });

    assert.deepEqual(connection, {
        uri: sourceUri,
        usedSeedListFallback: false,
    });
});

test("rejects SRV records that point outside MongoDB Atlas", () => {
    assert.throws(
        () =>
            buildAtlasSeedListUri(
                "mongodb+srv://cluster.example.mongodb.net/shop",
                [{ name: "untrusted.example.com", port: 27017 }]
            ),
        { message: "MongoDB Atlas returned an invalid SRV seed host." }
    );
});
