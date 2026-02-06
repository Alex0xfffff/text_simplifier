import styles from "./Footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <p>
        Учебный проект. Сервис упрощает тексты с помощью ИИ.
        {/* TODO: добавить ссылку на репозиторий */}
      </p>
    </footer>
  );
}
