// Chat.jsx — Yapay zekâ sohbet alanı (Aşama 4: bağlı).
// Mesajlar kendi sunucumuza (/api/ai) gider; sunucu Claude'a iletir ve cevabı parça parça geri yollar.
// Sohbet sadece bu sayfa açıkken durur; kaydetmek istediğin cevabı "Kayıtlara kaydet" ile saklarsın.
import { useState, useRef, useEffect } from "react";
import Icon from "../components/Icon.jsx";
import { askAI, aiStatus, stopNote, outgoingWarnings } from "../ai.js";
import AiPasswordBox from "../components/AiPasswordBox.jsx";

const SUGGESTIONS = [
  "12. sınıf kuaförlük için fön uygulaması haftalık ders planı taslağı",
  "Veli toplantısı için kısa bir duyuru mesajı",
  "EKYS için 8 haftalık çalışma takvimi",
  "Saç boyama uygulamasında iş güvenliği kurallarını maddeler hâlinde yaz",
];
const MAX_HISTORY = 20; // sunucuya gönderilen son mesaj sayısı

const short = (s, n = 60) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export default function Chat({ onSave }) {
  // { role: "user" | "assistant", text, note?, error?, saved? }
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState([]);
  const [status, setStatus] = useState(null);
  const [copied, setCopied] = useState(null);
  const ctrl = useRef(null);
  const endRef = useRef(null);

  useEffect(() => { aiStatus().then(setStatus); }, []);
  useEffect(() => () => ctrl.current?.abort(), []);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: "end" }); }, [messages]);

  function patchLast(patch) {
    setMessages((list) => [...list.slice(0, -1), { ...list.at(-1), ...patch }]);
  }

  async function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    const warnings = outgoingWarnings(t);
    setBlocked(warnings);
    if (warnings.length) return;

    // Sadece başarılı soru-cevap çiftleri geçmişe girer; hatalı denemeler gönderilmez.
    const history = [];
    for (let i = 0; i + 1 < messages.length; i++) {
      const q = messages[i], a = messages[i + 1];
      if (q.role === "user" && a.role === "assistant" && !a.error && a.text) {
        history.push({ role: "user", content: q.text }, { role: "assistant", content: a.text });
        i++;
      }
    }
    const outgoing = [...history.slice(-(MAX_HISTORY - 1)), { role: "user", content: t }];
    while (outgoing[0]?.role !== "user") outgoing.shift();

    setMessages((list) => [...list, { role: "user", text: t }, { role: "assistant", text: "" }]);
    setText("");
    setBusy(true);
    const controller = new AbortController();
    ctrl.current = controller;
    try {
      const r = await askAI({ mode: "chat", messages: outgoing, signal: controller.signal, onText: (full) => patchLast({ text: full }) });
      patchLast({ text: r.text, note: stopNote(r.stopReason) });
    } catch (err) {
      if (err.name === "AbortError") patchLast({ note: "Durduruldu." });
      else patchLast({ error: err.message });
    } finally {
      setBusy(false);
      ctrl.current = null;
    }
  }

  function stop() { ctrl.current?.abort(); }

  async function copy(i) {
    try { await navigator.clipboard.writeText(messages[i].text); setCopied(i); }
    catch { setCopied("hata"); }
  }

  function saveAnswer(i) {
    const question = messages[i - 1]?.text || "Sohbet";
    onSave({
      type: "diger",
      title: "Sohbet: " + short(question),
      body: messages[i].text + "\n\n(Yapay zekâ cevabı, doğrulanmadı.)",
    });
    setMessages((list) => list.map((m, k) => (k === i ? { ...m, saved: true } : m)));
  }

  const needsPassword = status?.reachable && status.passwordRequired && !status.passwordOk;
  const badge = status === null
    ? <span className="badge badge-muted">Kontrol ediliyor…</span>
    : !status.reachable
      ? <span className="badge badge-warn">Sunucu yok</span>
      : needsPassword
        ? <span className="badge badge-warn">Şifre gerekli</span>
        : status.configured
          ? <span className="badge badge-ok">Bağlı</span>
          : <span className="badge badge-warn">Anahtar eklenmemiş</span>;

  return (
    <div className="page chat-page">
      <header className="chat-head">
        <h1>Yapay zekâ sohbet</h1>
        {badge}
        <span className="spacer" />
        {messages.length > 0 && (
          <button className="btn" onClick={() => { stop(); setMessages([]); setBlocked([]); }}>Yeni sohbet</button>
        )}
      </header>
      <p className="notice">
        Yazdıkların cevap üretilmesi için Anthropic'in Claude servisine (yurt dışı) gönderilir. Öğrencilerin adını,
        numarasını, notunu veya sağlık bilgisini yazma (KVKK); gerekirse "Öğrenci A" gibi takma ad kullan.
        Cevaplar hatalı olabilir; özellikle mevzuat ve kazanımları resmî kaynaktan kontrol et.
      </p>
      {needsPassword && (
        <div className="panel">
          <AiPasswordBox onChecked={setStatus} />
        </div>
      )}
      {status && status.reachable && !needsPassword && !status.configured && (
        <p className="notice">
          Bu bilgisayarda yapay zekâ anahtarı tanımlı değil gibi görünüyor. Nasıl ekleneceği KURULUM.md dosyasında
          "Yapay zekâyı bağlama" bölümünde yazıyor. Yine de deneyebilirsin; olmazsa nedenini burada görürsün.
        </p>
      )}

      <div className="chat-log" aria-live="polite">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p>Bir öneri seç ya da kendi sorunu yaz. Seçtiğin öneri kutuya yazılır.</p>
            <div className="chips">
              {SUGGESTIONS.map((s) => (
                <button key={s} className="chip" onClick={() => setText(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => {
          if (m.role === "user") return <div key={i} className="bubble bubble-me">{m.text}</div>;
          const streaming = busy && i === messages.length - 1;
          return (
            <div key={i} className="bubble bubble-ai">
              {m.text || (streaming && !m.error ? <span className="muted">Yazıyor…</span> : null)}
              {m.error && <p className="bubble-error">{m.error}</p>}
              {m.note && <p className="bubble-note">{m.note}</p>}
              {!streaming && m.text && (
                <div className="bubble-actions">
                  <button className="link-btn" onClick={() => copy(i)}>Kopyala</button>
                  {m.saved
                    ? <span className="ok-text">Kaydedildi</span>
                    : <button className="link-btn" onClick={() => saveAnswer(i)}>Kayıtlara kaydet</button>}
                  {copied === i && <span className="ok-text">Kopyalandı</span>}
                  {copied === "hata" && <span className="warn-text">Kopyalanamadı</span>}
                </div>
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {blocked.length > 0 && (
        <div className="notice" role="alert">
          <b>Gönderilmedi, kişisel veri olabilir:</b>
          <ul>{blocked.map((w) => <li key={w}>{w}</li>)}</ul>
          Bu bilgiyi çıkarıp tekrar gönder.
        </div>
      )}

      <form className="composer" onSubmit={send}>
        <label htmlFor="chat-input" className="sr-only">Mesajın</label>
        <textarea id="chat-input" rows={2} value={text} placeholder="Asistana bir şey sor…"
          onChange={(e) => { setText(e.target.value); setBlocked([]); }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }} />
        {busy ? (
          <button className="btn" type="button" onClick={stop} aria-label="Durdur" title="Durdur">
            <Icon name="close" size={18} />
          </button>
        ) : (
          <button className="btn btn-primary" type="submit" aria-label="Gönder" disabled={!text.trim()}>
            <Icon name="send" size={18} />
          </button>
        )}
      </form>
    </div>
  );
}
