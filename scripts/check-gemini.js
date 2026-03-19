import dotenv from "dotenv";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";

const loadEnvFile = (filePath) => {
  if (fs.existsSync(filePath)) {
    dotenv.config({ path: filePath, override: true });
    console.log(`[dotenv] loaded ${filePath}`);
    return true;
  }
  return false;
};

// Prefer .env.local (real credentials). Fallback to .env.example for demos.
if (!loadEnvFile(".env.local")) {
  loadEnvFile(".env.example");
}

const key = process.env.GEMINI_API_KEY;
if (!key) {
  console.error("Missing GEMINI_API_KEY. Set it in .env.local (or in your environment).\nExample: GEMINI_API_KEY=YOUR_KEY_HERE");
  process.exit(1);
}

console.log("GEMINI_API_KEY is set.");

// Optional test call (slow/costly) by passing --test
if (process.argv.includes("--test")) {
  console.log("Attempting a minimal Gemini API call (this will incur usage and may take a moment)...");
  const ai = new GoogleGenAI({ apiKey: key });

  (async () => {
    try {
      const resp = await ai.models.generateText({
        model: "gemini-3.5-turbo",
        prompt: "Say the word 'hello' in a single word",
        temperature: 0,
        maxOutputTokens: 10,
      });

      console.log("Gemini responded successfully:", resp.text?.trim());
    } catch (err) {
      console.error("Gemini API call failed:", err.message || err);
      process.exit(1);
    }
  })();
} else {
  console.log("Run with --test to verify the key works against Gemini (will make a real API call).");
}
