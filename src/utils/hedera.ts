import { Client, TopicMessageSubmitTransaction, TopicId, PrivateKey } from "@hashgraph/sdk";

// This is a mock/helper for Hedera integration
// In a real app, users would provide their own keys in .env
export class HederaService {
  private client: Client | null = null;

  constructor() {
    // Allow runtime overrides via localStorage (useful in the UI for quick testing)
    const accountId = (typeof window !== 'undefined' && window.localStorage.getItem('HEDERA_ACCOUNT_ID')) || process.env.HEDERA_ACCOUNT_ID;
    let privateKey = (typeof window !== 'undefined' && window.localStorage.getItem('HEDERA_PRIVATE_KEY')) || process.env.HEDERA_PRIVATE_KEY;

    if (accountId && privateKey) {
      // Some keys are stored as raw hex with 0x prefix (from some tools); Hedera SDK expects DER or ED25519.
      // Normalize common formats so signature can validate against the account.
      if (privateKey.startsWith("0x")) {
        privateKey = privateKey.slice(2);
      }

      // If it looks like a raw 32-byte ED25519 key (64 hex chars), parse accordingly
      let parsedKey: PrivateKey;
      if (/^[0-9a-fA-F]{64}$/.test(privateKey)) {
        parsedKey = PrivateKey.fromStringED25519(privateKey);
      } else {
        parsedKey = PrivateKey.fromString(privateKey);
      }

      const network = (process.env.HEDERA_NETWORK || "testnet").toLowerCase();
      const client = network === "mainnet" ? Client.forMainnet() : Client.forTestnet();

      this.client = client.setOperator(accountId, parsedKey);
      console.log(`HederaService: using network=${network}, account=${accountId}`);
      console.log(`HederaService: publicKey=${parsedKey.publicKey.toString()}`);
    }
  }

  async submitProof(payload: any) {
    const topicIdStr =
      (typeof window !== 'undefined' && window.localStorage.getItem('HEDERA_TOPIC_ID')) ||
      process.env.HEDERA_TOPIC_ID ||
      "0.0.62484251";

    if (!this.client) {
      console.warn("Hedera credentials missing. Mocking HCS transaction...");
      
      // Real-time simulation delay
      await new Promise(r => setTimeout(r, 1500));

      // Simulate Conflict Detection for "Land Deed" scenario
      const isLandDeed = payload.contract?.condition?.toLowerCase().includes('land') || 
                         payload.contract?.condition?.toLowerCase().includes('deed');
      
      // If it's a land deed and DNA is "low" (simulated), trigger conflict
      const isConflict = isLandDeed && parseFloat(payload.dna) < 0.5;
      
      return {
        topicId: topicIdStr, 
        sequence: Math.floor(Math.random() * 1000000),
        timestamp: new Date().toISOString(),
        conflict: isConflict
      };
    }

    try {
      const topicId = TopicId.fromString(topicIdStr);
      const transaction = await new TopicMessageSubmitTransaction()
        .setTopicId(topicId)
        .setMessage(JSON.stringify(payload))
        .execute(this.client);

      const receipt = await transaction.getReceipt(this.client);
      return {
        topicId: topicId.toString(),
        sequence: receipt.topicSequenceNumber?.toNumber() || 0,
        timestamp: new Date().toISOString(),
        conflict: false // Real HCS doesn't detect conflict automatically without a mirror node or logic
      };
    } catch (err) {
      console.error("Hedera: Transaction failed", err);
      throw err;
    }
  }
}

export const hedera = new HederaService();
