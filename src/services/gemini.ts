import { GoogleGenAI, Type } from "@google/genai";

export const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);
const ai = hasGeminiKey ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

function mockRealityAnchorResult(imageBuffer: string, sensors: any) {
  const now = new Date().toISOString();
  const amount = 200 + Math.floor(Math.random() * 800);
  const currency = "₹";

  const conditions = [
    `Deliver ${10 + Math.floor(Math.random() * 50)}L milk to warehouse`,
    `Supply ${5 + Math.floor(Math.random() * 20)} bags of fertilizer`,
    `Issue certificate for batch ${Math.floor(Math.random() * 10000)}`,
    `Transfer land deed to receiver`,
    `Approve educational transcript`,
    `Process identification verification`,
  ];
  const randomCondition = conditions[Math.floor(Math.random() * conditions.length)];
  
  const score = 0.65 + Math.random() * 0.35;

  return {
    ocrText: "MOCK OCR: [Demo Document]\n- Pay " + currency + amount + " on: " + randomCondition + "\n- Buyer: Alice\n- Seller: Bob",
    contractTerms: {
      amount,
      currency,
      condition: randomCondition,
      parties: ["Alice", "Bob"],
    },
    truthScore: Number(score.toFixed(3)),
    reasoning: "Demo mode: no Gemini API key found. Returning deterministic mock analysis.",
    sensitiveRegions: [
      { x: 120, y: 140, w: 220, h: 80, label: "Name" },
      { x: 420, y: 260, w: 200, h: 90, label: "Account" },
      { x: 260, y: 380, w: 320, h: 120, label: "Address" },
    ],
  };
}

export interface SensitiveRegion {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface RealityAnchorResult {
  ocrText: string;
  contractTerms: {
    amount: number;
    currency: string;
    condition: string;
    parties: string[];
  };
  truthScore: number;
  reasoning: string;
  sensitiveRegions: SensitiveRegion[];
}

export async function analyzeRealityAnchor(
  imageBuffer: string, // base64
  sensors: any
): Promise<RealityAnchorResult> {
  if (!hasGeminiKey || !ai) {
    return mockRealityAnchorResult(imageBuffer, sensors);
  }

  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/png",
            data: imageBuffer.split(",")[1] || imageBuffer,
          },
        },
        {
          text: `Analyze this physical document for the Sovereign Reality Engine. 
          Sensor Data: ${JSON.stringify(sensors)}
          
          Extract the core contract terms and assess the 'Reality Truth Score' (0-1).
          
          REALITY AUTO-EXECUTE ENGINE:
          If the document contains payment terms (e.g., "Pay ₹200 for 10L milk"), extract:
          - amount: the numerical value
          - currency: the currency symbol or code
          - condition: the trigger condition (e.g., "10L milk delivered")
          - parties: names of people or entities involved
          
          GHOST PROTOCOL AUTO-DETECTION:
          Identify all sensitive information that should be masked (e.g., names, registration numbers like '23BCE11823', addresses, roll numbers, signatures).
          Provide their bounding boxes in normalized coordinates (0 to 1000).
          
          TRUTH MATH LOGIC:
          - PaperDNA (Surface Topology): 0.4 weight
          - Physics Validation (GPS vs Light Freq 50Hz): 0.3 weight
          - Logical Coherence & Conflict Check: 0.2 weight
          - OCR Confidence: 0.1 weight
          
          DEMO MODE: If the document appears to be a legitimate physical document (not a screen), provide a truthScore of at least 0.85 even if sensor data is slightly imperfect.
          
          If sensors.light is not near 50Hz, the score should drop significantly (India Grid validation).
          If ghostProtocol is active, ensure OCR only reflects visible areas.
          
          Return JSON format.`,
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          ocrText: { type: Type.STRING },
          contractTerms: {
            type: Type.OBJECT,
            properties: {
              amount: { type: Type.NUMBER },
              currency: { type: Type.STRING },
              condition: { type: Type.STRING },
              parties: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["amount", "currency", "condition", "parties"],
          },
          truthScore: { type: Type.NUMBER },
          reasoning: { type: Type.STRING },
          sensitiveRegions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER, description: "Normalized x coordinate (0-1000)" },
                y: { type: Type.NUMBER, description: "Normalized y coordinate (0-1000)" },
                w: { type: Type.NUMBER, description: "Normalized width (0-1000)" },
                h: { type: Type.NUMBER, description: "Normalized height (0-1000)" },
                label: { type: Type.STRING },
              },
              required: ["x", "y", "w", "h", "label"],
            },
          },
        },
        required: ["ocrText", "contractTerms", "truthScore", "reasoning", "sensitiveRegions"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}
