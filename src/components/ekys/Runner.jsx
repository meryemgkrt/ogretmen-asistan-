// Runner.jsx — EKYS soru çözme ekranı ve sonuç ekranı.
// Testler ve denemeler aynı bileşeni kullanır; denemede süre sayacı da vardır.
import { useState, useEffect, useRef } from "react";
import { LETTERS, areaOf, isVerified, summarize, areaTable, formatDuration } from "../../ekys.js";

export function QuestionBadges({ q }) {
  return (
    <span className="q-badges">
      <span className="badge badge-muted">{areaOf(q.area).short}</span>
      {isVerified(q)
        ? <span className="badge badge-ok">Doğrulandı</span>
        : <span className="badge badge-warn">Doğrulanmadı</span>}
      {q.origin === "ai" && <span className="badge badge-info">YZ önerisi</span>}
    </span>
  );
}

// questions: çözülecek sorular. timeLimitSec: varsa geri sayım; süre bitince otomatik teslim.
export function QuestionRunner({ title, questions, timeLimitSec = 0, onFinish, onCancel }) {
  const [answers, setAnswers] = useState({});
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(startedAt);
  const [confirm, setConfirm] = useState(false);
  const finished = useRef(false);

  const elapsed = Math.floor((now - startedAt) / 1000);
  const remaining = timeLimitSec ? timeLimitSec - elapsed : null;
  const answered = Object.keys(answers).length;

  function finish() {
    if (finished.current) return;
    finished.current = true;
    onFinish(answers, Math.min(Math.floor((Date.now() - startedAt) / 1000), timeLimitSec || Infinity));
  }

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Süre dolunca otomatik teslim.
  useEffect(() => {
    if (remaining !== null && remaining <= 0) finish();
  });

  function choose(qid, oi) {
    setAnswers((a) => {
      const next = { ...a };
      if (next[qid] === oi) delete next[qid]; // aynı şıkka tekrar basınca boş bırakılır
      else next[qid] = oi;
      return next;
    });
    setConfirm(false);
  }

  function askFinish() {
    if (answered < questions.length && !confirm) setConfirm(true);
    else finish();
  }

  return (
    <div className="runner">
      <div className="run-bar" role="status">
        <strong>{title}</strong>
        <span>{answered} / {questions.length} cevaplandı</span>
        {remaining !== null
          ? <span className={"timer" + (remaining <= 60 ? " is-low" : "")}>Kalan süre {formatDuration(remaining)}</span>
          : <span className="muted">Geçen süre {formatDuration(elapsed)}</span>}
        <span className="spacer" />
        <button className="btn btn-primary" onClick={askFinish}>Bitir</button>
      </div>
      {confirm && (
        <p className="notice" role="alert">
          {questions.length - answered} soru boş. Yine de bitirmek için tekrar "Bitir"e bas.
        </p>
      )}

      {questions.map((q, qi) => (
        <div key={q.id} className="panel"><fieldset className="q">
          <legend>{qi + 1}. {q.q}</legend>
          <QuestionBadges q={q} />
          <div className="opts">
            {q.options.map((o, oi) => (
              <button key={oi} type="button" className={"opt" + (answers[q.id] === oi ? " is-picked" : "")}
                aria-pressed={answers[q.id] === oi} onClick={() => choose(q.id, oi)}>
                <b>{LETTERS[oi]}</b> {o}
              </button>
            ))}
          </div>
        </fieldset></div>
      ))}

      <div className="form-bar">
        <button className="btn btn-primary" onClick={askFinish}>Bitir</button>
        <button className="btn" onClick={onCancel}>Vazgeç (kaydedilmez)</button>
      </div>
    </div>
  );
}

export function AreaTable({ items }) {
  const rows = areaTable(items).filter((r) => r.total > 0);
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr><th scope="col">Alan</th><th scope="col">Soru</th><th scope="col">Doğru</th><th scope="col">Yanlış</th><th scope="col">Boş</th><th scope="col">Başarı</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.short}</th><td>{r.total}</td><td>{r.correct}</td><td>{r.wrong}</td><td>{r.blank}</td>
              <td><b>%{Math.round((100 * r.correct) / r.total)}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ResultView({ questions, attempt, withAreaTable = false, onAgain, againLabel = "Yeni test" }) {
  const s = summarize(attempt.items);
  const byId = Object.fromEntries(attempt.items.map((i) => [i.qid, i]));
  return (
    <div className="runner">
      <div className="panel result-head">
        <strong className="score">{s.correct} / {s.total} doğru</strong>
        <span>{s.wrong} yanlış · {s.blank} boş · %{s.total ? Math.round((100 * s.correct) / s.total) : 0}</span>
        {attempt.durationSec > 0 && <span className="muted">Süre {formatDuration(attempt.durationSec)}</span>}
        <span className="spacer" />
        {onAgain && <button className="btn btn-primary" onClick={onAgain}>{againLabel}</button>}
      </div>
      {withAreaTable && <AreaTable items={attempt.items} />}

      {questions.map((q, qi) => {
        const item = byId[q.id] || { picked: null, correct: false };
        return (
          <div key={q.id} className="panel"><fieldset className="q">
            <legend>
              {qi + 1}. {q.q}{" "}
              <span className={item.correct ? "ok-text" : "warn-text"}>
                {item.correct ? "✓ Doğru" : item.picked === null ? "Boş" : "✗ Yanlış"}
              </span>
            </legend>
            <QuestionBadges q={q} />
            <div className="opts">
              {q.options.map((o, oi) => {
                let cls = "opt";
                if (oi === q.answer) cls += " is-right";
                else if (item.picked === oi) cls += " is-wrong";
                return <div key={oi} className={cls}><b>{LETTERS[oi]}</b> {o}</div>;
              })}
            </div>
            {q.why && <p className="why">{q.why}</p>}
            <p className="why">
              {q.source ? <>Kaynak: {q.source}</> : "Kaynak yazılmamış."}
              {!isVerified(q) && " Bu soru doğrulanmadı; cevabı resmî kaynaktan kontrol et."}
            </p>
          </fieldset></div>
        );
      })}
    </div>
  );
}
