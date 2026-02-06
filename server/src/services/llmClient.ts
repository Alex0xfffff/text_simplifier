/**
 * Клиент для LLM API (GigaChat или совместимый endpoint).
 * Поддерживаются два режима:
 * 1) GigaChat: OAuth2 по GIGACHAT_CLIENT_ID и GIGACHAT_CLIENT_SECRET.
 * 2) Универсальный: LLM_API_URL и LLM_API_KEY (Bearer), см. .env.example.
 * Для GigaChat при ошибке SSL задайте GIGACHAT_CA_FILE — путь к корневому сертификату Минцифры (.crt).
 */

import https from "node:https";
import fs from "node:fs";
import crypto from "node:crypto";
import type {
  Audience,
  Format,
  ExplanationResponse,
  TermDefinition,
} from "../types/explanation.js";
import type { ComplexityResult } from "../types/explanation.js";

const GIGACHAT_CA_FILE = (process.env.GIGACHAT_CA_FILE || "").trim();

/** HTTPS‑агент с корневым сертификатом Минцифры (для GigaChat). Создаётся один раз при наличии GIGACHAT_CA_FILE. */
function getGigaChatAgent(): https.Agent | undefined {
  if (!GIGACHAT_CA_FILE) return undefined;
  try {
    const ca = fs.readFileSync(GIGACHAT_CA_FILE);
    return new https.Agent({ ca });
  } catch {
    return undefined;
  }
}

const gigaChatAgent = getGigaChatAgent();

/**
 * POST к URL с опциональным доверенным CA (для GigaChat). Возвращает объект, совместимый с Response.
 */
const GIGACHAT_CA_ERROR =
  "Для подключения к GigaChat нужен корневой сертификат Минцифры. Задайте в server/.env переменную GIGACHAT_CA_FILE — путь к файлу russian_trusted_root_ca_pem.crt (скачать: https://gu-st.ru/content/lending/russian_trusted_root_ca_pem.crt). См. server/.env.example.";

async function secureFetch(
  url: string,
  init: { method: string; headers: Record<string, string>; body: string }
): Promise<{ ok: boolean; status: number; text: () => Promise<string>; json: () => Promise<unknown> }> {
  const u = new URL(url);
  const isGigaChat = u.hostname.endsWith("sberbank.ru");
  const useAgent = gigaChatAgent && isGigaChat;

  if (isGigaChat && !gigaChatAgent) {
    throw new Error(GIGACHAT_CA_ERROR);
  }

  if (!useAgent) {
    const res = await fetch(url, init as RequestInit);
    return {
      ok: res.ok,
      status: res.status,
      text: () => res.text(),
      json: () => res.json(),
    };
  }

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method: init.method,
        headers: init.headers,
        agent: gigaChatAgent,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => {
          const body = Buffer.concat(chunks).toString("utf-8");
          resolve({
            ok: (res.statusCode ?? 0) >= 200 && (res.statusCode ?? 0) < 300,
            status: res.statusCode ?? 0,
            text: async () => body,
            json: async () => JSON.parse(body) as unknown,
          });
        });
      }
    );
    req.on("error", reject);
    req.write(init.body);
    req.end();
  });
}

const LLM_API_URL = (process.env.LLM_API_URL || "").trim();
const LLM_API_KEY = (process.env.LLM_API_KEY || "").trim();
const GIGACHAT_CLIENT_ID = (process.env.GIGACHAT_CLIENT_ID || "").trim().replace(/^"|"$/g, "");
const GIGACHAT_CLIENT_SECRET = (process.env.GIGACHAT_CLIENT_SECRET || "").trim().replace(/^"|"$/g, "");
const GIGACHAT_AUTH_URL =
  process.env.GIGACHAT_AUTH_URL ||
  "https://ngw.devices.sberbank.ru:9443/api/v2/oauth";
const GIGACHAT_CHAT_URL =
  process.env.GIGACHAT_CHAT_URL ||
  "https://gigachat.devices.sberbank.ru/api/v1/chat/completions";
const GIGACHAT_MODEL = process.env.GIGACHAT_MODEL || "GigaChat";
const GIGACHAT_SCOPE = process.env.GIGACHAT_SCOPE || "GIGACHAT_API_PERS";

const CONFIG_ERROR =
  "LLM API не настроен: задайте LLM_API_URL и LLM_API_KEY в .env (см. .env.example). Для GigaChat: GIGACHAT_CLIENT_ID и GIGACHAT_CLIENT_SECRET в server/.env (см. server/.env.example).";

/** Кэш токена доступа (действует ~30 минут). */
let cachedToken: { value: string; expiresAt: number } | null = null;

const TOKEN_MARGIN_MS = 60_000;

/** Сбросить кэш токена (при 401 — токен истёк). */
function clearTokenCache(): void {
  cachedToken = null;
}

function useGigaChat(): boolean {
  return Boolean(GIGACHAT_CLIENT_ID && GIGACHAT_CLIENT_SECRET);
}

function useLlmApiKey(): boolean {
  return Boolean(LLM_API_URL && LLM_API_KEY);
}

/**
 * Получает токен для запросов к API: либо OAuth (GigaChat), либо LLM_API_KEY (Bearer).
 */
async function getAccessToken(): Promise<string> {
  if (useLlmApiKey()) return LLM_API_KEY;

  if (useGigaChat()) return getGigaChatToken();

  throw new Error(CONFIG_ERROR);
}

/**
 * Получает access_token GigaChat по Client ID и Client Secret.
 * Ключ авторизации — Base64(Client ID:Client Secret) в заголовке Authorization: Basic.
 */
async function getGigaChatToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - TOKEN_MARGIN_MS) {
    return cachedToken.value;
  }

  if (!GIGACHAT_CLIENT_ID || !GIGACHAT_CLIENT_SECRET) {
    throw new Error(CONFIG_ERROR);
  }

  const authKey = Buffer.from(
    `${GIGACHAT_CLIENT_ID}:${GIGACHAT_CLIENT_SECRET}`,
    "utf-8"
  ).toString("base64");

  const body = new URLSearchParams({ scope: GIGACHAT_SCOPE }).toString();

  const res = await secureFetch(GIGACHAT_AUTH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
      RqUID: crypto.randomUUID(),
      Authorization: `Basic ${authKey}`,
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `GigaChat OAuth error ${res.status}: ${errText || "(пустой ответ)"}`
    );
  }

  const data = (await res.json()) as {
    access_token?: string;
    expires_at?: number;
  };

  const accessToken = data?.access_token?.trim();
  if (!accessToken) {
    throw new Error("GigaChat OAuth: в ответе нет access_token");
  }

  const expiresAt = data.expires_at
    ? data.expires_at * 1000
    : Date.now() + 30 * 60 * 1000;
  cachedToken = { value: accessToken, expiresAt };

  return accessToken;
}

const AUDIENCE_LABELS: Record<Audience, string> = {
  child: "ребёнку 7–10 лет",
  teen: "подростку",
  adult: "взрослому без специального образования",
  very_tired: "очень уставшему человеку (максимально просто, можно с юмором)",
};

const FORMAT_LABELS: Record<Format, string> = {
  paragraph: "в одном абзаце",
  list: "в виде нумерованного списка",
  analogy: "через пример или аналогию",
};

export interface LlmExplainInput {
  text: string;
  audience: Audience;
  format: Format;
  isVeryShort: boolean;
  languageMode: "same" | "english";
  termCandidates: string[];
  complexity: ComplexityResult;
}

function buildSystemPrompt(): string {
  return `Ты ассистент, который упрощает сложные тексты. Твоя задача:
- Сохранять смысл исходного текста, но использовать простые слова и короткие предложения.
- Не добавлять фактов, которых нет в исходнике.
- Отвечать строго в формате JSON с полями: simplifiedText, tldr (массив из 3–5 строк), terms (массив объектов { term, definition }), originalLanguage, targetLanguage.`;
}

function buildUserPrompt(input: LlmExplainInput): string {
  const audienceLabel = AUDIENCE_LABELS[input.audience];
  const formatLabel = FORMAT_LABELS[input.format];
  const langReq =
    input.languageMode === "english"
      ? "Объяснение должно быть на английском языке."
      : "Объяснение на том же языке, что и исходный текст.";
  const lengthReq = input.isVeryShort
    ? "Сделай объяснение очень коротким (2–3 предложения)."
    : "";

  let termsPart = "";
  if (input.termCandidates.length > 0) {
    termsPart = `\nДополнительно дай простые определения для следующих слов/выражений (включи их в массив terms): ${input.termCandidates.join(", ")}.`;
  }

  return `Исходный текст:
---
${input.text}
---

Объясни этот текст ${audienceLabel}, ${formatLabel}. ${langReq} ${lengthReq}
${termsPart}

Верни только валидный JSON без markdown-разметки, с полями:
- simplifiedText (строка) — основное объяснение
- tldr (массив из 3–5 строк) — краткие тезисы-шпаргалка
- terms (массив объектов { "term": "...", "definition": "..." }) — определения сложных слов
- originalLanguage (строка) — язык исходного текста
- targetLanguage (строка) — язык объяснения`;
}

function getChatUrl(): string {
  if (useLlmApiKey() && LLM_API_URL) return LLM_API_URL;
  return GIGACHAT_CHAT_URL;
}

/**
 * Вызов LLM API: получение токена и запрос chat/completions.
 * При 401 (токен истёк) сбрасываем кэш и один раз повторяем запрос с новым токеном.
 */
async function callGigaChatApi(
  userPrompt: string,
  systemPrompt: string
): Promise<string> {
  const chatUrl = getChatUrl();
  const body = {
    model: GIGACHAT_MODEL,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.5,
    max_tokens: 1500,
  };

  const doRequest = async (token: string) => {
    const res = await secureFetch(chatUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    return res;
  };

  let accessToken = await getAccessToken();
  let res = await doRequest(accessToken);

  if (res.status === 401 && useGigaChat()) {
    clearTokenCache();
    accessToken = await getAccessToken();
    res = await doRequest(accessToken);
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GigaChat API error ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("GigaChat API вернул пустой ответ");
  }
  return content;
}

/**
 * Извлекает JSON-объект из строки: вырезает первый полный объект {...},
 * игнорируя префикс вроде "JSON форма: " или обёртку в markdown.
 */
function extractJsonObject(str: string): string {
  let s = str.trim();
  if (s.startsWith("```")) {
    s = s.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "").trim();
  }
  const start = s.indexOf("{");
  if (start === -1) throw new Error("В ответе модели не найден JSON-объект");
  let depth = 0;
  for (let i = start; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      depth--;
      if (depth === 0) return s.slice(start, i + 1);
    }
  }
  throw new Error("В ответе модели не найден полный JSON-объект");
}

/** Убирает лишние запятые перед ] и }, которые LLM иногда добавляет (невалидный JSON). */
function repairJson(jsonStr: string): string {
  return jsonStr.replace(/,(\s*[}\]])/g, "$1");
}

function parseLlmJson(raw: string): {
  simplifiedText: string;
  tldr: string[];
  terms: TermDefinition[];
  originalLanguage: string;
  targetLanguage: string;
} {
  let jsonStr = extractJsonObject(raw);
  jsonStr = repairJson(jsonStr);
  const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
  return {
    simplifiedText: String(parsed.simplifiedText ?? ""),
    tldr: Array.isArray(parsed.tldr)
      ? (parsed.tldr as unknown[]).map(String)
      : [],
    terms: Array.isArray(parsed.terms)
      ? (parsed.terms as Array<{ term?: string; definition?: string }>).map(
          (t) => ({
            term: String(t.term ?? ""),
            definition: String(t.definition ?? ""),
          })
        )
      : [],
    originalLanguage: String(parsed.originalLanguage ?? "—"),
    targetLanguage: String(parsed.targetLanguage ?? "—"),
  };
}

export async function explainWithLlm(
  input: LlmExplainInput
): Promise<Pick<
  ExplanationResponse,
  "simplifiedText" | "tldr" | "terms" | "originalLanguage" | "targetLanguage"
>> {
  const systemPrompt = buildSystemPrompt();
  const userPrompt = buildUserPrompt(input);

  const raw = await callGigaChatApi(userPrompt, systemPrompt);
  return parseLlmJson(raw);
}
