// AiDraft.jsx — Aşama 4: yapay zekâdan taslak isteme.
// Taslak ekranda "doğrulanmadı" etiketiyle görünür; öğretmen onaylamadan hiçbir yere kaydedilmez.
import { useState } from "react";
import { useAIRequest, outgoingWarnings } from "../ai.js";
import ExportButtons from "./ExportButtons.jsx";

function DraftResult({ ai, onSave, saveLabel = "Kontrol ettim, kaydet", exportTitle = "Yapay zekâ taslağı" }) {
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(null);
  if (!ai.text && !ai.error && !ai.note && !ai.busy) return null;

  async function copy() {
    try { await navigator.clipboard.writeText(ai.text); setCopied("ok"); }
    catch { setCopied("hata"); }
  }

  return (
    <div className="ai-result" aria-live="polite">
      <p className="ai-result-label">
        <span className="badge badge-warn">Yapay zekâ taslağı · doğrulanmadı</span>
        {ai.busy && <span className="muted small">Yazıyor…</span>}
      </p>
      {ai.text && <pre className="preview">{ai.text}</pre>}
      {ai.error && <p className="warn-text" role="alert">{ai.error}</p>}
      {ai.note && <p className="muted small">{ai.note}</p>}
      {!ai.busy && ai.text && (
        <div className="form-bar">
          {saved
            ? <span className="ok-text">Kayıtlı içeriklere kaydedildi.</span>
            : <button className="btn btn-primary" type="button" onClick={() => { onSave(ai.text); setSaved(true); }}>{saveLabel}</button>}
          <button className="btn" type="button" onClick={copy}>Kopyala</button>
          <ExportButtons title={exportTitle} text={ai.text} />
          {copied === "ok" && <span className="ok-text">Kopyalandı.</span>}
          {copied === "hata" && <span className="warn-text">Kopyalanamadı; metni seçip kopyalayabilirsin.</span>}
        </div>
      )}
    </div>
  );
}

function Blocked({ warnings }) {
  if (!warnings.length) return null;
  return (
    <div className="notice" role="alert">
      <b>Gönderilmedi, kişisel veri olabilir:</b>
      <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      Bu bilgiyi formdan ve isteğinden çıkarıp tekrar dene.
    </div>
  );
}

const SENT_NOTE = "Gönderdiğin metin cevap üretilmesi için Anthropic'in Claude servisine (yurt dışı) gider. Öğrenci adı ya da numarası yazma.";

// Şablon formlarının altındaki panel. formOutput: formun o anki önizlemesi.
export default function AiDraft({ feature, template, formOutput, onSave }) {
  const ai = useAIRequest();
  const [request, setRequest] = useState("");
  const [blocked, setBlocked] = useState([]);
  const [saveKey, setSaveKey] = useState(0);
  const id = "ai-" + feature.id;

  function ask(e) {
    e.preventDefault();
    const r = request.trim();
    if (!r) return;
    const warnings = outgoingWarnings(r, formOutput);
    setBlocked(warnings);
    if (warnings.length) return;
    setSaveKey((k) => k + 1); // yeni taslak: "kaydedildi" durumunu sıfırla
    ai.run("draft", [
      `Bölüm: ${feature.title}`,
      "",
      "Formun şu anki hali (öğretmenin yazdıkları):",
      '"""',
      formOutput.trim() || "(form boş)",
      '"""',
      "",
      "İstek: " + r,
    ].join("\n"));
  }

  return (
    <section className="panel ai-panel" aria-labelledby={id + "-h"}>
      <h3 id={id + "-h"}>Yapay zekâdan taslak iste</h3>
      <p className="muted small">
        Formda yazdıkların ve aşağıdaki isteğin birlikte gönderilir. {template.aiNote || ""} Çıkan taslağı
        okuyup kontrol etmeden kullanma; sen onaylamadan kaydedilmez.
      </p>
      <form className="form" onSubmit={ask}>
        <label htmlFor={id}>
          <span>İsteğin</span>
          <textarea id={id} rows={3} value={request} placeholder={template.aiPlaceholder || "Ne istediğini yaz"}
            onChange={(e) => { setRequest(e.target.value); setBlocked([]); }} />
        </label>
        <p className="muted small">{SENT_NOTE}</p>
        <Blocked warnings={blocked} />
        <div className="form-bar">
          {ai.busy
            ? <button className="btn" type="button" onClick={ai.stop}>Durdur</button>
            : <button className="btn btn-primary" type="submit" disabled={!request.trim()}>Taslak iste</button>}
          {!ai.busy && (ai.text || ai.error) && <button className="btn" type="button" onClick={ai.reset}>Taslağı temizle</button>}
        </div>
      </form>
      <DraftResult key={saveKey} ai={ai} exportTitle={`${feature.title} taslağı`}
        onSave={(text) => onSave({
          type: feature.id,
          title: `${feature.title}: YZ taslağı – ${request.trim().slice(0, 50)}`,
          body: text + "\n\n(Yapay zekâ taslağı; kaydetmeden önce öğretmen tarafından okundu.)",
        })} />
    </section>
  );
}

// "Seviyeye uygun materyal" sayfası: metni temel / orta / ileri seviyeye uyarlar.
const LEVELS = [
  { id: "temel", label: "Temel" },
  { id: "orta", label: "Orta" },
  { id: "ileri", label: "İleri" },
];

export function LevelAdapter({ onSave }) {
  const ai = useAIRequest();
  const [source, setSource] = useState("");
  const [levels, setLevels] = useState(["temel", "orta", "ileri"]);
  const [context, setContext] = useState("");
  const [blocked, setBlocked] = useState([]);
  const [saveKey, setSaveKey] = useState(0);

  const toggle = (lv) => setLevels((l) => (l.includes(lv) ? l.filter((x) => x !== lv) : LEVELS.map((x) => x.id).filter((x) => x === lv || l.includes(x))));
  const canAsk = source.trim() && levels.length > 0;

  function ask(e) {
    e.preventDefault();
    if (!canAsk) return;
    const warnings = outgoingWarnings(source, context);
    setBlocked(warnings);
    if (warnings.length) return;
    setSaveKey((k) => k + 1);
    const names = LEVELS.filter((l) => levels.includes(l.id)).map((l) => l.label.toLocaleUpperCase("tr-TR")).join(", ");
    ai.run("level", [
      `İstenen seviyeler: ${names}`,
      context.trim() ? `Sınıf hakkında bilgi: ${context.trim()}` : null,
      "",
      "Uyarlanacak metin:",
      '"""',
      source.trim(),
      '"""',
    ].filter((x) => x !== null).join("\n"));
  }

  return (
    <section className="panel ai-panel" aria-labelledby="lvl-h">
      <h3 id="lvl-h">Metni seviyelere uyarla</h3>
      <p className="muted small">
        Bir okuma metnini, yönergeyi ya da etkinliği yapıştır. Yapay zekâ bilgiyi değiştirmeden dilini ve
        desteğini seçtiğin seviyelere göre ayarlar. Sonucu okumadan kullanma.
      </p>
      <form className="form" onSubmit={ask}>
        <label htmlFor="lvl-src">
          <span>Metin <span className="req" aria-hidden="true">*</span></span>
          <textarea id="lvl-src" rows={8} value={source} onChange={(e) => { setSource(e.target.value); setBlocked([]); }}
            placeholder="Uyarlanacak metni buraya yapıştır" />
        </label>
        <fieldset className="qfield">
          <legend>Seviyeler <span className="req" aria-hidden="true">*</span></legend>
          <div className="level-picks">
            {LEVELS.map((l) => (
              <label key={l.id} className="qpick-item">
                <input type="checkbox" checked={levels.includes(l.id)} onChange={() => toggle(l.id)} />
                <span>{l.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="lvl-ctx">
          <span>Sınıf hakkında (isteğe bağlı)</span>
          <input id="lvl-ctx" value={context} onChange={(e) => { setContext(e.target.value); setBlocked([]); }}
            placeholder="Ör. 12. sınıf MESEM, uygulamada iyi ama okumada zorlanan öğrenciler" />
          <small className="hint">Öğrenci adı yazma; sınıfı genel olarak anlat.</small>
        </label>
        <p className="muted small">{SENT_NOTE}</p>
        <Blocked warnings={blocked} />
        <div className="form-bar">
          {ai.busy
            ? <button className="btn" type="button" onClick={ai.stop}>Durdur</button>
            : <button className="btn btn-primary" type="submit" disabled={!canAsk}>Uyarla</button>}
          {!ai.busy && (ai.text || ai.error) && <button className="btn" type="button" onClick={ai.reset}>Sonucu temizle</button>}
        </div>
      </form>
      <DraftResult key={saveKey} ai={ai} exportTitle="Seviyelere uyarlanmış metin"
        onSave={(text) => onSave({
          type: "etkinlik",
          title: "Seviyelere uyarlanmış metin: " + (source.trim().split("\n")[0].slice(0, 50) || "metin"),
          body: text + "\n\n(Yapay zekâ ile uyarlandı; kaydetmeden önce öğretmen tarafından okundu.)",
        })} />
    </section>
  );
}
