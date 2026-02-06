import styles from "./ComplexityBadge.module.css";
import type { ComplexityResult } from "../types/explanation";

interface ComplexityBadgeProps {
  complexity: ComplexityResult;
}

const LABELS: Record<ComplexityResult["level"], string> = {
  low: "Низкая",
  medium: "Средняя",
  high: "Высокая",
};

export function ComplexityBadge({ complexity }: ComplexityBadgeProps) {
  const { level, score } = complexity;
  const label = LABELS[level];

  return (
    <div className={`${styles.badge} ${styles[level]}`} title={`Балл сложности: ${score}`}>
      <span className={styles.label}>{label}</span>
      <span className={styles.score}>{score}</span>
    </div>
  );
}
