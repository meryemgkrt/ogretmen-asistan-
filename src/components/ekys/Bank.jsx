// Bank.jsx — EKYS soru bankası: ekle, düzenle, doğrula, sil; yapay zekâdan alıştırma sorusu öner.
// Kural: kaynağı yazılmamış soru "doğrulandı" olamaz. Yapay zekâ önerileri "doğrulanmadı" olarak girer.
import { useState, useRef, useEffect } from "react";
import { EKYS_AREAS } from "../../data.js";
import {
  LETTERS, areaOf, isVerified, questionProblem, addQuestion, updateQuestion, deleteQuestion, countByArea,
} from "../../ekys.js";
import { askAI, outgoingWarnings } from "../../ai.js";
import { QuestionBadges } from "./Runner.jsx";

const EMPTY = { area: EKYS_AREAS[0].id, q: "", options: ["", "", "", ""], answer: "", why: "", source: "", check: "", verified: false };

function QuestionForm({ initial, onSave, onCancel }) {
  const [v, setV] = useState(() => ({ ...EMPTY, ...initial, answer: initial?.answer ?? "", options: [...(initial?.options || EMPTY.options)] }));
  const [problem, setProblem] = useState(null);
  const set = (k, val) => { setV((x) => ({ ...x, [k]: val })); setProblem(null); };

  function setCount(n) {
    const options = [...v.options.slice(0, n), ...Array(Math.max(0, n - v.options.length)).fill("")];
    setV((x) => ({ ...x, options, answer: Number(x.answer) < n ? x.answer : "" }));
  }

  function submit(e) {
    e.preventDefault();
    const q = { ...v, answer: v.answer === "" ? -1 : Number(v.answer) };
    const p = questionProblem(q);
    if (p) { setProblem(p); return; }
    onSave(q);
  }

  return (
    <form className="panel form" onSubmit={submit} noValidate>
      <h3>{initial?.id ? "Soruyu düzenle" : "Yeni soru"}</h3>
      <label htmlFor="bq-area"><span>Konu alanı</span>
        <select id="bq-area" value={v.area} onChange={(e) => set("area", e.target.value)}>
          {EKYS_AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </label>
      <label htmlFor="bq-q"><span>Soru</span>
        <textarea id="bq-q" rows={3} value={v.q} onChange={(e) => set("q", e.target.value)} />
      </label>
      <label htmlFor="bq-n"><span>Seçenek sayısı</span>
        <select id="bq-n" value={v.options.length} onChange={(e) => setCount(Number(e.target.value))}>
          {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} seçenek</option>)}
        </select>
      </label>
      {v.options.map((o, i) => (
        <label key={i} htmlFor={"bq-o" + i}><span>{LETTERS[i]} seçeneği</span>
          <input id={"bq-o" + i} value={o} onChange={(e) => set("options", v.options.map((x, k) => (k === i ? e.target.value : x)))} />
        </label>
      ))}
      <label htmlFor="bq-a"><span>Doğru cevap</span>
        <select id="bq-a" value={v.answer} onChange={(e) => set("answer", e.target.value)}>
          <option value="">Seç</option>
          {v.options.map((_, i) => <option key={i} value={i}>{LETTERS[i]}</option>)}
        </select>
      </label>
      <label htmlFor="bq-why"><span>Açıklama</span>
        <textarea id="bq-why" rows={2} value={v.why} onChange={(e) => set("why", e.target.value)}
          placeholder="Doğru cevap neden doğru? Test bitince gösterilir." />
      </label>
      <label htmlFor="bq-src"><span>Kaynak</span>
        <input id="bq-src" value={v.source} onChange={(e) => set("source", e.target.value)}
          placeholder="Ör. ÖSYM 2023 MEB-EKYS kitapçığı, soru 12 · 1739 sayılı Kanun md. ..." />
        <small className="hint">Kaynağı olmayan soru "doğrulanmadı" sayılır.</small>
      </label>
      {v.check && <p className="muted small">Yapay zekânın kontrol notu: {v.check}</p>}
      <label className="check-row">
        <input type="checkbox" checked={v.verified} disabled={!v.source.trim()}
          onChange={(e) => set("verified", e.target.checked)} />
        <span>Bu soruyu ve cevabını yukarıdaki kaynaktan kontrol ettim (doğrulandı)</span>
      </label>
      {problem && <p className="warn-text" role="alert">{problem}</p>}
      <div className="form-bar">
        <button className="btn btn-primary" type="submit">Kaydet</button>
        <button className="btn" type="button" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  );
}

function AiSuggest({ onAdd }) {
  const [area, setArea] = useState(EKYS_AREAS[0].id);
  const [count, setCount] = useState(5);
  const [focus, setFocus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [list, setList] = useState([]); // { ...soru, added }
  const ctrl = useRef(null);
  useEffect(() => () => ctrl.current?.abort(), []);

  async function ask(e) {
    e.preventDefault();
    const warnings = outgoingWarnings(focus);
    if (warnings.length) { setError("Gönderilmedi, kişisel veri olabilir: " + warnings.join(" ")); return; }
    const controller = new AbortController();
    ctrl.current = controller;
    setBusy(true); setError(""); setList([]);
    try {
      const r = await askAI({
        mode: "ekys-questions",
        signal: controller.signal,
        messages: [{ role: "user", content: [
          `Konu alanı: ${areaOf(area).name}`,
          `Soru sayısı: ${count}`,
          focus.trim() ? `Odaklanılacak konu: ${focus.trim()}` : null,
        ].filter(Boolean).join("\n") }],
      });
      if (r.stopReason === "refusal") setError("Asistan bu isteğe cevap vermedi. Odak konusunu farklı yazmayı dene.");
      else if (!r.data?.questions?.length) setError("Kullanılabilir soru gelmedi. Tekrar dene.");
      else setList(r.data.questions.map((q) => ({ ...q, area })));
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
    } finally {
      setBusy(false);
      ctrl.current = null;
    }
  }

  function add(i) {
    const s = list[i];
    onAdd({ area: s.area, q: s.question, options: s.options, answer: s.answer, why: s.explanation, check: s.check, source: "", verified: false, origin: "ai" });
    setList((l) => l.map((x, k) => (k === i ? { ...x, added: true } : x)));
  }

  return (
    <section className="panel ai-panel" aria-labelledby="ekys-ai-h">
      <h3 id="ekys-ai-h">Yapay zekâdan alıştırma sorusu öner</h3>
      <p className="muted small">
        Bunlar gerçek sınav sorusu değildir ve yanlış olabilir. Bankaya "doğrulanmadı" olarak girer; kaynağından
        kontrol edip kaynağı yazınca doğrulanmış olur. İsteğin Anthropic'in Claude servisine gönderilir.
      </p>
      <form className="form ai-suggest-form" onSubmit={ask}>
        <label htmlFor="ai-area"><span>Konu alanı</span>
          <select id="ai-area" value={area} onChange={(e) => setArea(e.target.value)}>
            {EKYS_AREAS.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
        <label htmlFor="ai-count"><span>Soru sayısı</span>
          <select id="ai-count" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[3, 5, 10].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label htmlFor="ai-focus"><span>Odak konu (isteğe bağlı)</span>
          <input id="ai-focus" value={focus} onChange={(e) => setFocus(e.target.value)}
            placeholder="Ör. öğretmenlerin hak ve ödevleri" />
        </label>
        <div className="form-bar">
          {busy
            ? <><button className="btn" type="button" onClick={() => ctrl.current?.abort()}>Durdur</button><span className="muted small">Sorular hazırlanıyor, biraz sürebilir…</span></>
            : <button className="btn btn-primary" type="submit">Soru öner</button>}
        </div>
      </form>
      {error && <p className="warn-text" role="alert">{error}</p>}
      {list.length > 0 && (
        <>
          <div className="form-bar suggest-bar">
            <span className="badge badge-warn">Doğrulanmadı</span>
            <button className="btn" onClick={() => list.forEach((s, i) => { if (!s.added) add(i); })}
              disabled={list.every((s) => s.added)}>Hepsini bankaya ekle</button>
          </div>
          <ol className="suggest-list">
            {list.map((s, i) => (
              <li key={i} className="suggest-card">
                <p><b>{s.question}</b></p>
                <ul className="opt-list">
                  {s.options.map((o, oi) => (
                    <li key={oi} className={oi === s.answer ? "is-answer" : ""}>{LETTERS[oi]}) {o}{oi === s.answer && " ✓"}</li>
                  ))}
                </ul>
                {s.explanation && <p className="why">{s.explanation}</p>}
                {s.check && <p className="why"><b>Kontrol et:</b> {s.check}</p>}
                <p className="why">Yapay zekânın kendi tahmini: {s.confidence} güven</p>
                {s.added
                  ? <span className="ok-text">Bankaya eklendi (doğrulanmadı)</span>
                  : <button className="btn" onClick={() => add(i)}>Bankaya ekle</button>}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

export default function Bank({ bank, setBank }) {
  const [editing, setEditing] = useState(null); // null | {} | soru
  const [area, setArea] = useState("all");
  const [state, setState] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [askDelete, setAskDelete] = useState(null);

  const counts = countByArea(bank);
  const verifiedCounts = countByArea(bank, true);
  const shown = bank.filter((q) => (area === "all" || q.area === area)
    && (state === "all" || (state === "ok" ? isVerified(q) : !isVerified(q))));

  if (editing) {
    return (
      <QuestionForm initial={editing} onCancel={() => setEditing(null)}
        onSave={(q) => {
          setBank((b) => (editing.id ? updateQuestion(b, editing.id, q) : addQuestion(b, q)));
          setEditing(null);
        }} />
    );
  }

  return (
    <section aria-labelledby="bank-h">
      <div className="notes-head">
        <div>
          <h2 id="bank-h">Soru bankan</h2>
          <p className="lead">{bank.length} soru · {bank.filter(isVerified).length} doğrulanmış · yalnızca bu cihazda saklanır</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>+ Soru ekle</button>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead><tr><th scope="col">Alan</th><th scope="col">Ağırlık</th><th scope="col">Soru</th><th scope="col">Doğrulanmış</th></tr></thead>
          <tbody>
            {EKYS_AREAS.map((a) => (
              <tr key={a.id}><th scope="row">{a.short}</th><td>%{a.pct}</td><td>{counts[a.id]}</td><td>{verifiedCounts[a.id]}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <AiSuggest onAdd={(q) => setBank((b) => addQuestion(b, q))} />

      {bank.length > 0 && (
        <div className="filters">
          <label htmlFor="bank-area" className="sr-only">Alana göre süz</label>
          <select id="bank-area" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="all">Tüm alanlar</option>
            {EKYS_AREAS.map((a) => <option key={a.id} value={a.id}>{a.short}</option>)}
          </select>
          <label htmlFor="bank-state" className="sr-only">Duruma göre süz</label>
          <select id="bank-state" value={state} onChange={(e) => setState(e.target.value)}>
            <option value="all">Hepsi</option>
            <option value="ok">Doğrulanmış</option>
            <option value="no">Doğrulanmamış</option>
          </select>
        </div>
      )}
      {bank.length > 0 && shown.length === 0 && <p className="muted">Bu süzgece uyan soru yok.</p>}

      <ul className="note-list">
        {shown.map((q) => (
          <li key={q.id} className="note">
            <button className="note-top" aria-expanded={openId === q.id} onClick={() => setOpenId(openId === q.id ? null : q.id)}>
              <QuestionBadges q={q} />
              <strong>{q.q}</strong>
            </button>
            {openId === q.id && (
              <div className="note-body">
                <ul className="opt-list">
                  {q.options.map((o, oi) => (
                    <li key={oi} className={oi === q.answer ? "is-answer" : ""}>{LETTERS[oi]}) {o}{oi === q.answer && " ✓"}</li>
                  ))}
                </ul>
                {q.why && <p className="why">{q.why}</p>}
                <p className="why">{q.source ? "Kaynak: " + q.source : "Kaynak yazılmamış."}</p>
                {q.check && <p className="why"><b>Kontrol et:</b> {q.check}</p>}
                <div className="form-bar">
                  <button className="btn" onClick={() => setEditing(q)}>
                    {isVerified(q) ? "Düzenle" : "Düzenle / doğrula"}
                  </button>
                  {askDelete === q.id ? (
                    <>
                      <span className="warn-text">Silinsin mi?</span>
                      <button className="btn btn-danger" onClick={() => { setBank((b) => deleteQuestion(b, q.id)); setAskDelete(null); }}>Evet, sil</button>
                      <button className="btn" onClick={() => setAskDelete(null)}>Hayır</button>
                    </>
                  ) : <button className="btn" onClick={() => setAskDelete(q.id)}>Sil</button>}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
