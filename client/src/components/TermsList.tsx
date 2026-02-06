import styles from "./TermsList.module.css";
import type { TermDefinition } from "../types/explanation";

interface TermsListProps {
  terms: TermDefinition[];
}

export function TermsList({ terms }: TermsListProps) {
  if (terms.length === 0) return null;

  return (
    <ul className={styles.list}>
      {terms.map((item, i) => (
        <li key={i} className={styles.item}>
          <span className={styles.term}>{item.term}</span>
          <span className={styles.definition}>{item.definition}</span>
        </li>
      ))}
    </ul>
  );
}
