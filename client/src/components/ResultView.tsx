import { useState } from "react";
import styles from "./ResultView.module.css";
import { ComplexityBadge } from "./ComplexityBadge";
import { TermsList } from "./TermsList";
import type { ExplanationResponse } from "../types/explanation";

interface ResultViewProps {
  data: ExplanationResponse;
}

function copyToClipboard(text: string): boolean {
  try {
    navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function ResultView({ data }: ResultViewProps) {
  const [copiedExplain, setCopiedExplain] = useState(false);
  const [copiedTldr, setCopiedTldr] = useState(false);

  const handleCopyExplain = () => {
    if (copyToClipboard(data.simplifiedText)) {
      setCopiedExplain(true);
      setTimeout(() => setCopiedExplain(false), 2000);
    }
  };

  const tldrText = data.tldr.join("\n");
  const handleCopyTldr = () => {
    if (copyToClipboard(tldrText)) {
      setCopiedTldr(true);
      setTimeout(() => setCopiedTldr(false), 2000);
    }
  };

  return (
    <div className={styles.result}>
      <div className={styles.complexityRow}>
        <span className={styles.complexityLabel}>Сложность текста:</span>
        <ComplexityBadge complexity={data.complexity} />
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Объяснение</h2>
          <button
            type="button"
            className={styles.copyBtn}
            onClick={handleCopyExplain}
          >
            {copiedExplain ? "Скопировано" : "Скопировать объяснение"}
          </button>
        </div>
        <div className={styles.explanationText}>{data.simplifiedText}</div>
        <p className={styles.languages}>
          Язык оригинала: {data.originalLanguage} · Язык объяснения: {data.targetLanguage}
        </p>
      </section>

      {data.tldr.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Мини-шпаргалка</h2>
            <button
              type="button"
              className={styles.copyBtn}
              onClick={handleCopyTldr}
            >
              {copiedTldr ? "Скопировано" : "Скопировать шпаргалку"}
            </button>
          </div>
          <ul className={styles.tldrList}>
            {data.tldr.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {data.terms.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Термины и определения</h2>
          <TermsList terms={data.terms} />
        </section>
      )}
    </div>
  );
}
