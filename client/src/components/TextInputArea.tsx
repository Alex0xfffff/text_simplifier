import styles from "./TextInputArea.module.css";

const MAX_LENGTH = 15000;

interface TextInputAreaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function TextInputArea({
  value,
  onChange,
  placeholder = "Вставьте сюда сложный текст: абзац из учебника, статьи, закона или документа…",
  disabled = false,
}: TextInputAreaProps) {
  const length = value.length;
  const isOver = length > MAX_LENGTH;

  return (
    <div className={styles.wrap}>
      <textarea
        className={styles.textarea}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={MAX_LENGTH + 100}
        rows={8}
        aria-label="Исходный текст"
      />
      <div className={`${styles.counter} ${isOver ? styles.counterOver : ""}`}>
        {length} / {MAX_LENGTH}
      </div>
    </div>
  );
}
