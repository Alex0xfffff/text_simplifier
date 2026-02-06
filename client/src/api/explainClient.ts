/**
 * Клиент для запросов к backend API объяснения текста.
 */

import type { ExplainPayload, ExplanationResponse } from "../types/explanation";

const API_BASE = "/api";

export async function explainText(
  payload: ExplainPayload
): Promise<ExplanationResponse> {
  const res = await fetch(`${API_BASE}/explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new Error(
      res.ok
        ? "Не удалось прочитать ответ сервера"
        : `Сервер вернул ошибку ${res.status}. Проверьте консоль сервера (терминал, где запущен npm run dev в папке server).`
    );
  }

  if (!res.ok) {
    const message =
      typeof (data as { error?: string })?.error === "string"
        ? (data as { error: string }).error
        : `Ошибка сервера ${res.status}. Проверьте консоль сервера.`;
    throw new Error(message);
  }

  return data as ExplanationResponse;
}
