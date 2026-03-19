import dotenv from "dotenv";
import fs from "fs";
import { Client, AccountInfoQuery, PrivateKey } from "@hashgraph/sdk";

dotenv.config();

const loadEnvFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    dotenv.config({ path: filePath, override: true });
    console.log(`[dotenv] loaded ${filePath}`);
    return true;
  }
  return false;
};

if (!loadEnvFile(".env.local")) {
  loadEnvFile(".env.example");
}

const accountId = process.env.HEDERA_ACCOUNT_ID;
let privateKey = process.env.HEDERA_PRIVATE_KEY;
const network = (process.env.HEDERA_NETWORK || "testnet").toLowerCase();

if (!accountId || !privateKey) {
  console.error("Missing HEDERA_ACCOUNT_ID or HEDERA_PRIVATE_KEY in env.");
  process.exit(1);
}

if (privateKey.startsWith("0x")) privateKey = privateKey.slice(2);
let parsedKey;
try {
  if (/^[0-9a-fA-F]{64}$/.test(privateKey)) {
    parsedKey = PrivateKey.fromStringED25519(privateKey);
  } else {
    parsedKey = PrivateKey.fromString(privateKey);
  }
} catch (err) {
  console.error("Failed to parse private key:", err.message || err);
  process.exit(1);
}

const client = network === "mainnet" ? Client.forMainnet() : Client.forTestnet();
client.setOperator(accountId, parsedKey);

(async () => {
  try {
    const info = await new AccountInfoQuery().setAccountId(accountId).execute(client);
    console.log("Account ID:", accountId);
    console.log("Network:", network);
    console.log("Public Key (from private key):", parsedKey.publicKey.toString());
    console.log("Account key (from Hedera):", info.key.toString());
    console.log("Key match:", parsedKey.publicKey.toString() === info.key.toString());
  } catch (err) {
    console.error("Failed to query account info:", err.message || err);
    process.exit(1);
  }
})();
