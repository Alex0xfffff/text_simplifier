import styles from "./Header.module.css";

export function Header() {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>Объясни как пятилетнему</h1>
      <p className={styles.subtitle}>
        Вставьте сложный текст — получите понятное объяснение простым языком, как для ребёнка или неспециалиста.
      </p>
    </header>
  );
}
