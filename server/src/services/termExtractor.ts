/**
 * Поиск «сложных» слов: длинные слова и слова из списка известных терминов.
 * Список кандидатов передаётся в LLM для получения простых определений.
 */

import type { TermDefinition } from "../types/explanation.js";

const MIN_WORD_LENGTH = 10;

/** Небольшой список часто встречающихся сложных терминов */
const KNOWN_TERMS = new Set([
  "инфляция",
  "юрисдикция",
  "персональные данные",
  "алгоритм",
  "интеграл",
  "дифференциал",
  "гипотеза",
  "корреляция",
  "статистика",
  "регрессия",
  "инвестиция",
  "диверсификация",
  "криптография",
  "блокчейн",
  "конституция",
  "законодательство",
  "регулирование",
  "лицензирование",
  "сертификация",
  "методология",
  "оптимизация",
  "автоматизация",
  "интеграция",
  "децентрализация",
  "транзакция",
]);

/**
 * Извлекает кандидатов на «сложные» термины из текста:
 * слова длиннее порога и слова из списка известных терминов.
 */
export function extractTermCandidates(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .trim();
  const words = normalized.split(/\s+/).filter(Boolean);
  const seen = new Set<string>();
  const candidates: string[] = [];

  for (const w of words) {
    const clean = w.replace(/^[-]+|[-]+$/g, "");
    if (clean.length < 2) continue;
    if (seen.has(clean)) continue;
    seen.add(clean);

    if (clean.length >= MIN_WORD_LENGTH || KNOWN_TERMS.has(clean)) {
      candidates.push(clean);
    }
  }

  return candidates.slice(0, 15); // не более 15 терминов
}

/**
 * Заглушка: возвращает пустой список.
 * В реальном сценарии определения получаются из LLM в llmClient.
 */
export function getDefinitionsForTerms(
  _terms: string[],
  _language: string
): TermDefinition[] {
  return [];
}
