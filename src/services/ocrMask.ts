import Tesseract from 'tesseract.js';

export interface MaskItem {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

const sensitivePatterns = [
  /\b(adhar|aadhar|uid|pan|passport|account|acc|ifsc|ssn)\b/i,
  /₹/,
  /\b\d{2}[-\s]?\d{2}[-\s]?\d{4}\b/, // date
  /\b\d{10}\b/, // phone
  /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, // generic 12-digit
  /\b\d{3}[-\s]?\d{3}[-\s]?\d{4}\b/, // phone
];

function isSensitiveText(text: string) {
  if (!text) return false;
  return sensitivePatterns.some((r) => r.test(text));
}

export async function generateOcrMasks(
  base64Image: string,
  dimensions: ImageDimensions,
  existingMasks: MaskItem[] = [],
  maxMasks = 12,
): Promise<MaskItem[]> {
  const result = await Tesseract.recognize(base64Image, 'eng');
  const data = result.data;

  const masks: MaskItem[] = [];

  const overlaps = (a: MaskItem, b: MaskItem) => {
    const ax1 = a.x;
    const ay1 = a.y;
    const ax2 = a.x + a.w;
    const ay2 = a.y + a.h;
    const bx1 = b.x;
    const by1 = b.y;
    const bx2 = b.x + b.w;
    const by2 = b.y + b.h;

    const overlapX = Math.max(0, Math.min(ax2, bx2) - Math.max(ax1, bx1));
    const overlapY = Math.max(0, Math.min(ay2, by2) - Math.max(ay1, by1));
    const overlapArea = overlapX * overlapY;
    const aArea = a.w * a.h;
    const bArea = b.w * b.h;

    return overlapArea / Math.min(aArea, bArea);
  };

  const existing = existingMasks.slice();
  const { width, height } = dimensions;

  const extractWords = () => {
    const words: Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }> = [];

    (data.blocks || []).forEach((block: any) => {
      (block.paragraphs || []).forEach((para: any) => {
        (para.lines || []).forEach((line: any) => {
          (line.words || []).forEach((word: any) => {
            words.push({
              text: word.text,
              bbox: word.bbox,
            });
          });
        });
      });
    });

    return words;
  };

  for (const word of extractWords()) {
    const text = (word.text || '').trim();
    if (!isSensitiveText(text)) continue;

    const x0 = word.bbox?.x0 ?? 0;
    const y0 = word.bbox?.y0 ?? 0;
    const x1 = word.bbox?.x1 ?? 0;
    const y1 = word.bbox?.y1 ?? 0;

    const mask: MaskItem = {
      id: Date.now() + Math.floor(Math.random() * 1000000),
      x: (x0 / width) * 100,
      y: (y0 / height) * 100,
      w: ((x1 - x0) / width) * 100,
      h: ((y1 - y0) / height) * 100,
      label: `Sensitive: ${text}`,
    };

    const isOverlapping = existing.some((m) => overlaps(m, mask) > 0.6);
    if (isOverlapping) continue;

    masks.push(mask);
    existing.push(mask);

    if (masks.length >= maxMasks) break;
  }

  return masks;
}
