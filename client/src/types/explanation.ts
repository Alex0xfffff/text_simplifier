/**
 * Типы для ответа API и настроек формы.
 */

export type Audience =
  | "child"
  | "teen"
  | "adult"
  | "very_tired";

export type Format = "paragraph" | "list" | "analogy";

export type LanguageMode = "same" | "english";

export interface TermDefinition {
  term: string;
  definition: string;
}

export interface ComplexityResult {
  level: "low" | "medium" | "high";
  score: number;
}

export interface ExplanationResponse {
  simplifiedText: string;
  tldr: string[];
  terms: TermDefinition[];
  complexity: ComplexityResult;
  originalLanguage: string;
  targetLanguage: string;
}

export interface ExplainPayload {
  text: string;
  audience: Audience;
  format: Format;
  isVeryShort: boolean;
  languageMode: LanguageMode;
}
