/**
 * Простая эвристика оценки сложности текста:
 * длина текста, количество слов, средняя длина слов.
 */

import type { ComplexityResult } from "../types/explanation.js";

const MAX_CHARS_LOW = 300;
const MAX_CHARS_MEDIUM = 800;
const AVG_WORD_LEN_LOW = 4.5;
const AVG_WORD_LEN_HIGH = 6.5;

export function analyzeComplexity(text: string): ComplexityResult {
  const trimmed = text.trim();
  const charCount = trimmed.length;
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const avgWordLength =
    wordCount === 0 ? 0 : words.join("").length / wordCount;

  // Балл: чем длиннее текст и длиннее слова — тем выше
  let score = 0;
  if (charCount > MAX_CHARS_MEDIUM) score += 40;
  else if (charCount > MAX_CHARS_LOW) score += 20;
  if (avgWordLength > AVG_WORD_LEN_HIGH) score += 35;
  else if (avgWordLength > AVG_WORD_LEN_LOW) score += 15;
  if (wordCount > 80) score += 25;
  else if (wordCount > 40) score += 10;

  score = Math.min(100, score);

  let level: ComplexityResult["level"];
  if (score < 35) level = "low";
  else if (score < 65) level = "medium";
  else level = "high";

  return { level, score };
}
