/**
 * Маршрут POST /api/explain: приём текста и настроек, вызов анализа сложности,
 * извлечение терминов, вызов LLM, сборка и возврат ExplanationResponse.
 */

import { Router, type Request, type Response } from "express";
import { analyzeComplexity } from "../services/complexityAnalyzer.js";
import { extractTermCandidates } from "../services/termExtractor.js";
import { explainWithLlm } from "../services/llmClient.js";
import type {
  ExplainRequest,
  ExplanationResponse,
  Audience,
  Format,
  LanguageMode,
} from "../types/explanation.js";

const router = Router();

const MAX_TEXT_LENGTH = 15000;
const AUDIENCE_VALUES: Audience[] = ["child", "teen", "adult", "very_tired"];
const FORMAT_VALUES: Format[] = ["paragraph", "list", "analogy"];
const LANGUAGE_MODES: LanguageMode[] = ["same", "english"];

function parseBody(body: unknown): ExplainRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const text = typeof b.text === "string" ? b.text.trim() : "";
  if (!text) return null;
  if (text.length > MAX_TEXT_LENGTH) return null;

  const audience = AUDIENCE_VALUES.includes(b.audience as Audience)
    ? (b.audience as Audience)
    : "adult";
  const format = FORMAT_VALUES.includes(b.format as Format)
    ? (b.format as Format)
    : "paragraph";
  const isVeryShort = Boolean(b.isVeryShort);
  const languageMode = LANGUAGE_MODES.includes(b.languageMode as LanguageMode)
    ? (b.languageMode as LanguageMode)
    : "same";

  return { text, audience, format, isVeryShort, languageMode };
}

router.post("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const payload = parseBody(req.body);
    if (!payload) {
      res.status(400).json({
        error:
          "Неверный запрос: поле text обязательно, не пустое и не длиннее 15000 символов.",
      });
      return;
    }

    const complexity = analyzeComplexity(payload.text);
    const termCandidates = extractTermCandidates(payload.text);

    const llmResult = await explainWithLlm({
      text: payload.text,
      audience: payload.audience,
      format: payload.format,
      isVeryShort: payload.isVeryShort,
      languageMode: payload.languageMode,
      termCandidates,
      complexity,
    });

    const response: ExplanationResponse = {
      simplifiedText: llmResult.simplifiedText,
      tldr: llmResult.tldr,
      terms: llmResult.terms,
      complexity,
      originalLanguage: llmResult.originalLanguage,
      targetLanguage: llmResult.targetLanguage,
    };

    res.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Ошибка сервера";
    console.error("[POST /api/explain]", message);
    if (err instanceof Error && err.stack) console.error(err.stack);
    res.status(500).json({ error: message });
  }
});

export default router;
