/**
 * Типы для API объяснения текста.
 */

export type Audience =
  | "child"       // ребёнок 7–10 лет
  | "teen"        // подросток
  | "adult"       // взрослый без спец. образования
  | "very_tired"; // «очень уставший» — максимально просто

export type Format = "paragraph" | "list" | "analogy";

export type LanguageMode = "same" | "english";

export interface ExplainRequest {
  text: string;
  audience: Audience;
  format: Format;
  isVeryShort: boolean;
  languageMode: LanguageMode;
}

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
