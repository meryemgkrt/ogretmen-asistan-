// Pages.jsx — Aşama 5: üç EKYS sayfasının içeriği.
// Veriler tarayıcı hafızasında üç anahtarda durur: soru bankası, test/deneme sonuçları, konu takibi.
import { useState } from "react";
import { EKYS_AREAS, DEMO_QUIZ } from "../../data.js";
import {
  areaOf, countByArea, pickForTest, planExam, pickForExam, makeAttempt, addAttempt, wrongIds,
  summarize, areaSuccess, sanitizeBank, sanitizeAttempts, sanitizeProgress, STUDY_STATUS, weeklyPlan,
  formatDuration,
} from "../../ekys.js";
import { useStored } from "../../storage.js";
import Quiz from "../Quiz.jsx";
import Bank from "./Bank.jsx";
import { QuestionRunner, ResultView, AreaTable } from "./Runner.jsx";

const fmtDate = (t) => {
  try { return new Date(t).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" }); }
  catch { return ""; }
};
const pct = (s) => (s.total ? Math.round((100 * s.correct) / s.total) : 0);

function useEkysData() {
  const [bank, setBank, okBank] = useStored("ekys-bank", [], sanitizeBank);
  const [attempts, setAttempts, okAttempts] = useStored("ekys-attempts", [], sanitizeAttempts);
  return { bank, setBank, attempts, setAttempts, saveFailed: !okBank || !okAttempts };
}

function SaveWarning({ show }) {
  if (!show) return null;
  return <p className="notice error-bar" role="alert">Tarayıcı kaydetmeye izin vermedi; değişikliklerin sayfa kapanınca kaybolabilir.</p>;
}

// ---------- EKYS konu testleri ----------
export function EkysTests() {
  const { bank, setBank, attempts, setAttempts, saveFailed } = useEkysData();
  const [area, setArea] = useState("all");
  const [count, setCount] = useState(10);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [run, setRun] = useState(null); // { kind, title, questions, attempt? }

  const counts = countByArea(bank, onlyVerified);
  const available = area === "all" ? Object.values(counts).reduce((s, n) => s + n, 0) : counts[area];
  const wrong = wrongIds(attempts, bank);
  const recent = attempts.filter((a) => a.kind !== "deneme").slice(0, 5);

  function start(kind, ids = null) {
    const questions = pickForTest(bank, { area: ids ? "all" : area, count: ids ? ids.length : count, onlyVerified: ids ? false : onlyVerified, ids });
    if (!questions.length) return;
    const title = kind === "tekrar" ? "Yanlışlarımı tekrar" : `Konu testi: ${area === "all" ? "Karışık" : areaOf(area).short}`;
    setRun({ kind, title, questions });
    window.scrollTo?.(0, 0);
  }

  if (run && !run.attempt) {
    return (
      <QuestionRunner title={run.title} questions={run.questions} onCancel={() => setRun(null)}
        onFinish={(answers, durationSec) => {
          const attempt = makeAttempt(run.kind, run.questions, answers, { durationSec, area: run.kind === "tekrar" ? "all" : area });
          setAttempts((a) => addAttempt(a, attempt));
          setRun({ ...run, attempt });
          window.scrollTo?.(0, 0);
        }} />
    );
  }
  if (run?.attempt) {
    return <ResultView questions={run.questions} attempt={run.attempt} onAgain={() => setRun(null)} againLabel="Testlere dön" />;
  }

  return (
    <>
      <SaveWarning show={saveFailed} />
      <div className="panel">
        <h3>Test çöz</h3>
        {bank.length === 0 ? (
          <p className="muted">
            Soru bankan henüz boş. Aşağıdan kaynağıyla soru ekle ya da yapay zekâdan alıştırma sorusu iste;
            sonra burada alan alan test çözersin.
          </p>
        ) : (
          <form className="form test-setup" onSubmit={(e) => { e.preventDefault(); start("test"); }}>
            <label htmlFor="t-area"><span>Konu alanı</span>
              <select id="t-area" value={area} onChange={(e) => setArea(e.target.value)}>
                <option value="all">Karışık (tüm alanlar)</option>
                {EKYS_AREAS.map((a) => <option key={a.id} value={a.id}>{a.short} ({counts[a.id]} soru)</option>)}
              </select>
            </label>
            <label htmlFor="t-count"><span>Soru sayısı</span>
              <select id="t-count" value={count} onChange={(e) => setCount(Number(e.target.value))}>
                {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} />
              <span>Sadece doğrulanmış sorular</span>
            </label>
            <div className="form-bar">
              <button className="btn btn-primary" type="submit" disabled={!available}>Testi başlat</button>
              <span className="muted small">
                {available ? `Bu seçimde ${available} soru var${available < count ? `; test ${available} soruyla yapılır` : ""}.` : "Bu seçimde soru yok."}
              </span>
            </div>
          </form>
        )}
        {wrong.length > 0 && (
          <div className="form-bar wrong-bar">
            <span><b>Yanlışlarım:</b> {wrong.length} soru (en son yanlış cevapladıkların; doğru yapınca listeden çıkar)</span>
            <button className="btn" onClick={() => start("tekrar", wrong)}>Yanlışlarımı tekrar çöz</button>
          </div>
        )}
        {recent.length > 0 && (
          <>
            <h4>Son testlerin</h4>
            <ul className="history">
              {recent.map((a) => {
                const s = summarize(a.items);
                return (
                  <li key={a.id}>
                    <span>{fmtDate(a.date)}</span>
                    <span>{a.kind === "tekrar" ? "Yanlış tekrarı" : a.area === "all" ? "Karışık" : areaOf(a.area).short}</span>
                    <b>{s.correct}/{s.total} (%{pct(s)})</b>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {bank.length === 0 && (
        <div className="panel">
          <h3>Örnek: test ekranını dene</h3>
          <p className="muted">Bu dört soru gerçek sınav sorusu değildir; yalnızca MEB'in resmî duyurusundaki bilgilerden yazıldı.</p>
          <Quiz questions={DEMO_QUIZ} />
        </div>
      )}

      <Bank bank={bank} setBank={setBank} />
    </>
  );
}

// ---------- EKYS deneme sınavı ----------
const cleanSettings = (s) => ({
  total: Math.min(100, Math.max(5, Number(s?.total) || 20)),
  minutes: Math.min(240, Math.max(5, Number(s?.minutes) || 30)),
  onlyVerified: Boolean(s?.onlyVerified),
});

export function EkysExam({ onNavigate }) {
  const { bank, attempts, setAttempts, saveFailed } = useEkysData();
  const [raw, setRaw] = useStored("ekys-exam-settings", {}, cleanSettings);
  const [run, setRun] = useState(null);
  const [openId, setOpenId] = useState(null);

  // Kutuya yazılan ham değer saklanır; hesaplarda sınırlandırılmış hali kullanılır.
  const settings = cleanSettings(raw);
  const plan = planExam(bank, settings.total, settings.onlyVerified);
  const past = attempts.filter((a) => a.kind === "deneme");
  const set = (k, v) => setRaw((s) => ({ ...s, [k]: v }));

  if (run && !run.attempt) {
    return (
      <QuestionRunner title="Deneme sınavı" questions={run.questions} timeLimitSec={settings.minutes * 60}
        onCancel={() => setRun(null)}
        onFinish={(answers, durationSec) => {
          const attempt = makeAttempt("deneme", run.questions, answers, { durationSec });
          setAttempts((a) => addAttempt(a, attempt));
          setRun({ ...run, attempt });
          window.scrollTo?.(0, 0);
        }} />
    );
  }
  if (run?.attempt) {
    return <ResultView questions={run.questions} attempt={run.attempt} withAreaTable onAgain={() => setRun(null)} againLabel="Denemelere dön" />;
  }

  return (
    <>
      <SaveWarning show={saveFailed} />
      <div className="panel">
        <h3>Deneme ayarları</h3>
        <p className="notice">
          Soru sayısı ve süre burada <b>alıştırma ayarıdır</b>, resmî değildir. Gerçek sınavın soru sayısını ve
          süresini ÖSYM'nin o yılki başvuru kılavuzundan kontrol et.
        </p>
        <div className="form test-setup">
          <label htmlFor="d-total"><span>Soru sayısı</span>
            <input id="d-total" type="number" min={5} max={100} value={raw.total} onChange={(e) => set("total", e.target.value)} />
          </label>
          <label htmlFor="d-min"><span>Süre (dakika)</span>
            <input id="d-min" type="number" min={5} max={240} value={raw.minutes} onChange={(e) => set("minutes", e.target.value)} />
          </label>
          <label className="check-row">
            <input type="checkbox" checked={settings.onlyVerified} onChange={(e) => set("onlyVerified", e.target.checked)} />
            <span>Sadece doğrulanmış sorular</span>
          </label>
        </div>

        <h4>Alanlara dağılım</h4>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Alan</th><th scope="col">Ağırlık</th><th scope="col">Gereken</th><th scope="col">Bankada</th></tr></thead>
            <tbody>
              {EKYS_AREAS.map((a) => {
                const short = plan.have[a.id] < plan.need[a.id];
                return (
                  <tr key={a.id} className={short ? "is-short" : ""}>
                    <th scope="row">{a.short}</th><td>%{a.pct}</td><td>{plan.need[a.id]}</td>
                    <td>{plan.have[a.id]}{short && " ⚠"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {plan.shortages.length > 0 && (
          <p className="notice">
            Denemeyi başlatmak için bankada yeterli soru yok:{" "}
            {plan.shortages.map((s) => `${areaOf(s.id).short} ${s.need - s.have} soru eksik`).join(", ")}.
            Soru sayısını azaltabilir ya da{" "}
            <button className="link-btn" onClick={() => onNavigate("ekys-test")}>EKYS konu testleri</button>{" "}
            sayfasından soru ekleyebilirsin.
          </p>
        )}
        <div className="form-bar">
          <button className="btn btn-primary" disabled={plan.shortages.length > 0}
            onClick={() => { setRun({ questions: pickForExam(bank, settings.total, settings.onlyVerified) }); window.scrollTo?.(0, 0); }}>
            Denemeyi başlat ({settings.total} soru, {settings.minutes} dk)
          </button>
        </div>
      </div>

      <div className="panel">
        <h3>Geçmiş denemelerin</h3>
        {past.length === 0 && <p className="muted">Henüz deneme çözmedin.</p>}
        <ul className="note-list">
          {past.map((a) => {
            const s = summarize(a.items);
            return (
              <li key={a.id} className="note">
                <button className="note-top" aria-expanded={openId === a.id} onClick={() => setOpenId(openId === a.id ? null : a.id)}>
                  <strong>{fmtDate(a.date)}</strong>
                  <span>{s.correct}/{s.total} doğru · %{pct(s)}</span>
                  <small>{formatDuration(a.durationSec)}</small>
                </button>
                {openId === a.id && <div className="note-body"><AreaTable items={a.items} /></div>}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}

// ---------- EKYS konu takibi ----------
const cleanPlan = (p) => ({ examDate: typeof p?.examDate === "string" ? p.examDate : "", hours: p?.hours ?? "" });

export function EkysTopics() {
  const [progress, setProgress, okProgress] = useStored("ekys-progress", {}, sanitizeProgress);
  const [planInput, setPlanInput] = useStored("ekys-plan", {}, cleanPlan);
  const [attempts] = useStored("ekys-attempts", [], sanitizeAttempts);
  const success = areaSuccess(attempts);
  const plan = weeklyPlan({ examDate: planInput.examDate, hoursPerWeek: planInput.hours });

  const setArea = (id, k, v) => setProgress((p) => ({ ...p, [id]: { status: "", note: "", ...p[id], [k]: v } }));

  return (
    <>
      <SaveWarning show={!okProgress} />
      <div className="panel">
        <h3>Alanlara göre ilerlemen</h3>
        <p className="muted small">Başarı, konu testleri ve denemelerde cevapladığın sorulardan hesaplanır.</p>
        <ul className="topic-list">
          {EKYS_AREAS.map((a) => {
            const p = progress[a.id] || { status: "", note: "" };
            const s = success[a.id];
            const weak = p.status === "tekrar" || (s && s.n >= 5 && s.pct < 60);
            return (
              <li key={a.id} className={"topic" + (weak ? " is-weak" : "")}>
                <div className="topic-head">
                  <strong>{a.name}</strong>
                  <span className="badge badge-muted">%{a.pct} ağırlık</span>
                  {weak && <span className="badge badge-warn">Öncelik</span>}
                </div>
                <div className="topic-row">
                  <label htmlFor={"st-" + a.id}><span className="sr-only">{a.short} durumu</span>
                    <select id={"st-" + a.id} value={p.status} onChange={(e) => setArea(a.id, "status", e.target.value)}>
                      {STUDY_STATUS.map((st) => <option key={st.value} value={st.value}>{st.label}</option>)}
                    </select>
                  </label>
                  <span className="topic-score">
                    {s ? <>Başarı <b>%{s.pct}</b> <small>({s.n} soru)</small></> : <span className="muted">Henüz soru çözülmedi</span>}
                  </span>
                </div>
                <label htmlFor={"nt-" + a.id} className="sr-only">{a.short} notun</label>
                <input id={"nt-" + a.id} className="topic-note" value={p.note} placeholder="Not: hangi kaynaktan çalışıyorsun, nerede kaldın…"
                  onChange={(e) => setArea(a.id, "note", e.target.value)} />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="panel">
        <h3>Haftalık çalışma planı</h3>
        <p className="muted small">
          Haftalık saatini alanlara resmî ağırlıklarına göre böler. Sınav tarihini ÖSYM/MEB duyurusundan kendin yaz.
        </p>
        <div className="form test-setup">
          <label htmlFor="p-date"><span>Sınav tarihi</span>
            <input id="p-date" type="date" value={planInput.examDate} onChange={(e) => setPlanInput((x) => ({ ...x, examDate: e.target.value }))} />
          </label>
          <label htmlFor="p-hours"><span>Haftada kaç saat çalışabilirsin?</span>
            <input id="p-hours" type="number" min={1} max={80} value={planInput.hours} onChange={(e) => setPlanInput((x) => ({ ...x, hours: e.target.value }))} />
          </label>
        </div>
        {!plan && <p className="muted">Plan için sınav tarihini ve haftalık saati yaz.</p>}
        {plan && plan.days <= 0 && <p className="warn-text">Sınav tarihi geçmiş görünüyor; yeni tarihi yaz.</p>}
        {plan && plan.days > 0 && (
          <>
            <p><b>Sınava {plan.days} gün</b> (yaklaşık {plan.weeks} hafta) var.</p>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Alan</th><th scope="col">Ağırlık</th><th scope="col">Haftada</th><th scope="col">Sınava kadar toplam</th></tr></thead>
                <tbody>
                  {plan.rows.map((r) => (
                    <tr key={r.id}><th scope="row">{r.short}</th><td>%{r.pct}</td><td>{r.perWeek} saat</td><td>{r.total} saat</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">"Öncelik" etiketli alanlara bu sürenin üstüne ekstra tekrar ayırmanı öneririm.</p>
          </>
        )}
      </div>
    </>
  );
}
