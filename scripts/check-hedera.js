import { Client, AccountBalanceQuery } from "@hashgraph/sdk";
import dotenv from "dotenv";
import fs from "fs";

const loadEnvFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    dotenv.config({ path: filePath, override: true });
    console.log(`[dotenv] loaded ${filePath}`);
    return true;
  }
  return false;
};

// Prefer .env.local (for real credentials). If missing, fall back to .env.example for demos.
if (!loadEnvFile(".env.local")) {
  loadEnvFile(".env.example");
}

const accountId = process.env.HEDERA_ACCOUNT_ID;
const privateKey = process.env.HEDERA_PRIVATE_KEY;
const topicId = process.env.HEDERA_TOPIC_ID;
const network = process.env.HEDERA_NETWORK || "testnet";

if (!accountId || !privateKey) {
  console.error("Missing Hedera credentials. Set HEDERA_ACCOUNT_ID and HEDERA_PRIVATE_KEY in your .env.local.");
  process.exit(1);
}

const client = network === "mainnet" ? Client.forMainnet() : Client.forTestnet();
client.setOperator(accountId, privateKey);

console.log(`Using Hedera network: ${network}`);
console.log(`Using account: ${accountId}`);
if (topicId) console.log(`Using topic: ${topicId}`);

async function main() {
  try {
    const balance = await new AccountBalanceQuery().setAccountId(accountId).execute(client);
    console.log(`Account balance: ${balance.hbars.toString()} HBAR`);
    console.log("Hedera client appears to be working.");
  } catch (err) {
    console.error("Failed to query Hedera account balance:", err.message || err);
    process.exit(1);
  }
}

main();
