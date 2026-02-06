import styles from "./SettingsPanel.module.css";
import type { Audience, Format, LanguageMode } from "../types/explanation";

interface SettingsPanelProps {
  audience: Audience;
  format: Format;
  isVeryShort: boolean;
  languageMode: LanguageMode;
  onAudienceChange: (v: Audience) => void;
  onFormatChange: (v: Format) => void;
  onVeryShortChange: (v: boolean) => void;
  onLanguageModeChange: (v: LanguageMode) => void;
  disabled?: boolean;
}

const AUDIENCE_OPTIONS: { value: Audience; label: string }[] = [
  { value: "child", label: "Ребёнку 7–10 лет" },
  { value: "teen", label: "Подростку" },
  { value: "adult", label: "Взрослому без спец. образования" },
  { value: "very_tired", label: "Очень уставшему человеку" },
];

const FORMAT_OPTIONS: { value: Format; label: string }[] = [
  { value: "paragraph", label: "В одном абзаце" },
  { value: "list", label: "Нумерованный список" },
  { value: "analogy", label: "Через пример/аналогию" },
];

export function SettingsPanel({
  audience,
  format,
  isVeryShort,
  languageMode,
  onAudienceChange,
  onFormatChange,
  onVeryShortChange,
  onLanguageModeChange,
  disabled = false,
}: SettingsPanelProps) {
  return (
    <div className={styles.panel}>
      <fieldset className={styles.fieldset} disabled={disabled}>
        <legend className={styles.legend}>Кому объясняем</legend>
        <div className={styles.radioGroup}>
          {AUDIENCE_OPTIONS.map((opt) => (
            <label key={opt.value} className={styles.label}>
              <input
                type="radio"
                name="audience"
                value={opt.value}
                checked={audience === opt.value}
                onChange={() => onAudienceChange(opt.value)}
                className={styles.radio}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset} disabled={disabled}>
        <legend className={styles.legend}>Формат объяснения</legend>
        <div className={styles.radioGroup}>
          {FORMAT_OPTIONS.map((opt) => (
            <label key={opt.value} className={styles.label}>
              <input
                type="radio"
                name="format"
                value={opt.value}
                checked={format === opt.value}
                onChange={() => onFormatChange(opt.value)}
                className={styles.radio}
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className={styles.checkboxes}>
        <label className={styles.checkLabel}>
          <input
            type="checkbox"
            checked={isVeryShort}
            onChange={(e) => onVeryShortChange(e.target.checked)}
            className={styles.checkbox}
          />
          <span>Сделать объяснение очень коротким</span>
        </label>
        <label className={styles.checkLabel}>
          <input
            type="checkbox"
            checked={languageMode === "english"}
            onChange={(e) =>
              onLanguageModeChange(e.target.checked ? "english" : "same")
            }
            className={styles.checkbox}
          />
          <span>Объяснить на английском</span>
        </label>
      </div>
    </div>
  );
}
