// ai.js — Tarayıcı tarafı: yapay zekâ isteğini KENDİ sunucumuza (/api/ai) gönderir.
// Tarayıcı Claude'a doğrudan bağlanmaz ve API anahtarını hiç görmez; anahtar server/ai.js'te durur.
import { useState, useRef, useEffect } from "react";
import { privacyWarnings } from "./notes.js";
import { load, save } from "./storage.js";

// İnternetteki sürümde yapay zekâ bir şifreyle korunur (APP_PASSWORD). Şifre bu tarayıcıda saklanır.
export const getAiPassword = () => load("ai-password", "");
export const setAiPassword = (p) => save("ai-password", p);
function authHeaders() {
  const p = getAiPassword();
  return p ? { "X-App-Password": encodeURIComponent(p) } : {};
}

export class AIError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

// Sunucu ayakta mı, anahtar tanımlı mı?
export async function aiStatus() {
  try {
    const res = await fetch("/api/ai", { headers: authHeaders() });
    if (!res.ok) return { reachable: false };
    return { reachable: true, ...(await res.json()) };
  } catch {
    return { reachable: false };
  }
}

// messages: [{ role: "user" | "assistant", content: "..." }], son mesaj kullanıcının.
// onText(tümMetin): her yeni parça geldiğinde çağrılır.
export async function askAI({ mode, messages, onText, signal }) {
  let res;
  try {
    res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ mode, messages }),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new AIError("network", "Sunucuya ulaşılamadı. Terminalde \"npm run dev\" çalışıyor mu?");
  }
  if (!res.ok || !res.body || !String(res.headers.get("content-type")).includes("text/event-stream")) {
    const data = await res.json().catch(() => ({}));
    throw new AIError(data.code || "http", data.message || `Sunucu hata verdi (${res.status}).`);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let text = "";
  let data = null; // yapılı (JSON) cevap isteyen modlarda dolar
  let done = null;
  for (;;) {
    const { value, done: finished } = await reader.read();
    if (finished) break;
    buffer += value;
    let cut;
    while ((cut = buffer.indexOf("\n\n")) >= 0) {
      const line = buffer.slice(0, cut).split("\n").find((l) => l.startsWith("data: "));
      buffer = buffer.slice(cut + 2);
      if (!line) continue;
      const event = JSON.parse(line.slice(6));
      if (event.type === "text") { text += event.text; onText?.(text); }
      else if (event.type === "json") data = event.data;
      else if (event.type === "error") throw new AIError(event.code, event.message);
      else if (event.type === "done") done = event;
    }
  }
  if (!done) throw new AIError("cut", "Bağlantı yarıda kesildi. Tekrar dene.");
  return { text, data, stopReason: done.stopReason };
}

// Cevabın neden bittiğini öğretmene anlatan kısa not (normal bitişte boş).
export function stopNote(stopReason) {
  if (stopReason === "refusal") return "Asistan bu isteğe cevap vermedi. İsteği farklı ifade etmeyi deneyebilirsin.";
  if (stopReason === "max_tokens") return "Cevap uzunluk sınırına ulaştığı için kesildi.";
  return "";
}

// Gönderilecek metinde kişisel veri olabilecek bir şey var mı? (Sunucu da ayrıca bakar.)
export function outgoingWarnings(...texts) {
  return privacyWarnings(texts.join("\n"));
}

// Tek seferlik taslak istekleri için: metin, durum, hata ve durdurma.
export function useAIRequest() {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const ctrl = useRef(null);

  useEffect(() => () => ctrl.current?.abort(), []);

  async function run(mode, content) {
    ctrl.current?.abort();
    const controller = new AbortController();
    ctrl.current = controller;
    setText(""); setError(""); setNote(""); setBusy(true);
    try {
      const r = await askAI({ mode, messages: [{ role: "user", content }], onText: setText, signal: controller.signal });
      setNote(stopNote(r.stopReason));
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      if (ctrl.current === controller) { setBusy(false); ctrl.current = null; }
    }
  }

  function stop() {
    ctrl.current?.abort();
    ctrl.current = null;
    setBusy(false);
    setNote("Durduruldu.");
  }

  function reset() { stop(); setText(""); setError(""); setNote(""); }

  return { text, busy, error, note, run, stop, reset };
}
