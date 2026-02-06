import { useState } from "react";
import { Header } from "./components/Header";
import { Footer } from "./components/Footer";
import { TextInputArea } from "./components/TextInputArea";
import { SettingsPanel } from "./components/SettingsPanel";
import { ResultView } from "./components/ResultView";
import { explainText } from "./api/explainClient";
import type {
  Audience,
  Format,
  LanguageMode,
  ExplanationResponse,
} from "./types/explanation";
import styles from "./App.module.css";

const MAX_TEXT_LENGTH = 15000;

export default function App() {
  const [text, setText] = useState("");
  const [audience, setAudience] = useState<Audience>("adult");
  const [format, setFormat] = useState<Format>("paragraph");
  const [isVeryShort, setIsVeryShort] = useState(false);
  const [languageMode, setLanguageMode] = useState<LanguageMode>("same");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExplanationResponse | null>(null);

  const canSubmit =
    text.trim().length > 0 &&
    text.length <= MAX_TEXT_LENGTH &&
    !loading;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await explainText({
        text: text.trim(),
        audience,
        format,
        isVeryShort,
        languageMode,
      });
      setResult(data);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Произошла ошибка";
      const isNetworkError =
        msg === "fetch failed" ||
        msg === "Failed to fetch" ||
        msg.toLowerCase().includes("network");
      setError(
        isNetworkError
          ? "Не удалось связаться с сервером. Убедитесь, что сервер запущен (порт 3002) и перезапустите страницу."
          : msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.app}>
      <Header />
      <main className={styles.main}>
        <div className={styles.inputBlock}>
          <TextInputArea
            value={text}
            onChange={setText}
            disabled={loading}
          />
          <SettingsPanel
            audience={audience}
            format={format}
            isVeryShort={isVeryShort}
            languageMode={languageMode}
            onAudienceChange={setAudience}
            onFormatChange={setFormat}
            onVeryShortChange={setIsVeryShort}
            onLanguageModeChange={setLanguageMode}
            disabled={loading}
          />
          <button
            type="button"
            className={styles.submitBtn}
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            {loading ? "Объясняем…" : "Объяснить"}
          </button>
        </div>

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {result && (
          <div className={styles.resultBlock}>
            <ResultView data={result} />
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
