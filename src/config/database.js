const dns = require("node:dns").promises;
const mongoose = require("mongoose");

const ATLAS_DOMAIN = ".mongodb.net";
const TXT_DNS_FAILURE_CODES = new Set([
  "EAI_AGAIN",
  "ENODATA",
  "ESERVFAIL",
  "ETIMEOUT",
]);

const buildAtlasSeedListUri = (uri, srvRecords) => {
  const parsedUri = new URL(uri);
  if (!Array.isArray(srvRecords) || srvRecords.length === 0) {
    throw new Error("MongoDB Atlas did not return any SRV seed hosts.");
  }

  const hosts = srvRecords.map(({ name, port }) => {
    const host = String(name || "").replace(/\.$/, "").toLowerCase();
    const parsedPort = Number(port);
    if (
      !host.endsWith(ATLAS_DOMAIN) ||
      !Number.isInteger(parsedPort) ||
      parsedPort < 1 ||
      parsedPort > 65535
    ) {
      throw new Error("MongoDB Atlas returned an invalid SRV seed host.");
    }

    return `${host}:${parsedPort}`;
  });

  const options = new URLSearchParams(parsedUri.searchParams);
  const hasTlsOption = [...options.keys()].some((key) =>
    ["tls", "ssl"].includes(key.toLowerCase())
  );
  const hasAuthSourceOption = [...options.keys()].some(
    (key) => key.toLowerCase() === "authsource"
  );

  if (!hasTlsOption) {
    options.set("tls", "true");
  }
  if (!hasAuthSourceOption) {
    options.set("authSource", "admin");
  }

  const credentials =
    parsedUri.username || parsedUri.password
      ? `${parsedUri.username}:${parsedUri.password}@`
      : "";
  const query = options.toString();

  return `mongodb://${credentials}${hosts.join(",")}${parsedUri.pathname || "/"}${
    query ? `?${query}` : ""
  }`;
};

const resolveMongoConnectionUri = async (uri, dnsResolver = dns) => {
  const parsedUri = new URL(uri);
  if (
    parsedUri.protocol !== "mongodb+srv:" ||
    !parsedUri.hostname.toLowerCase().endsWith(ATLAS_DOMAIN)
  ) {
    return { uri, usedSeedListFallback: false };
  }

  try {
    const txtRecords = await dnsResolver.resolveTxt(parsedUri.hostname);
    if (txtRecords.length > 0) {
      return { uri, usedSeedListFallback: false };
    }
  } catch (error) {
    if (!TXT_DNS_FAILURE_CODES.has(error.code)) {
      throw error;
    }
  }

  const srvRecords = await dnsResolver.resolveSrv(
    `_mongodb._tcp.${parsedUri.hostname}`
  );
  return {
    uri: buildAtlasSeedListUri(uri, srvRecords),
    usedSeedListFallback: true,
  };
};

const connectDatabase = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables.");
  }

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected.");
  });

  const connection = await resolveMongoConnectionUri(uri);
  if (connection.usedSeedListFallback) {
    console.warn(
      "MongoDB Atlas TXT DNS lookup is unavailable; using resolved seed hosts."
    );
  }

  await mongoose.connect(connection.uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log("MongoDB connected successfully.");
};

module.exports = {
  buildAtlasSeedListUri,
  connectDatabase,
  resolveMongoConnectionUri,
};
