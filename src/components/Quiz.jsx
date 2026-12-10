// Quiz.jsx — Küçük test motoru. Soru listesi dışarıdan gelir (props),
// böylece aynı bileşen ileride konu testleri ve denemeler için de kullanılır.
import { useState } from "react";

export default function Quiz({ questions }) {
  const [picked, setPicked] = useState({}); // { soruNo: seçilenŞıkNo }
  const [done, setDone] = useState(false);

  const answered = Object.keys(picked).length;
  const correct = questions.filter((q, i) => picked[i] === q.answer).length;

  function choose(qi, oi) {
    if (done) return;
    setPicked({ ...picked, [qi]: oi });
  }

  function reset() {
    setPicked({});
    setDone(false);
  }

  return (
    <div className="quiz">
      {questions.map((q, qi) => (
        <fieldset key={qi} className="q">
          <legend>{qi + 1}. {q.q}</legend>
          <div className="opts">
            {q.options.map((o, oi) => {
              let cls = "opt";
              if (picked[qi] === oi) cls += " is-picked";
              if (done && oi === q.answer) cls += " is-right";
              if (done && picked[qi] === oi && oi !== q.answer) cls += " is-wrong";
              return (
                <button key={oi} className={cls} onClick={() => choose(qi, oi)}
                  aria-pressed={picked[qi] === oi}>
                  <b>{"ABCD"[oi]}</b> {o}
                </button>
              );
            })}
          </div>
          {done && <p className="why">{q.why}</p>}
        </fieldset>
      ))}

      <div className="quiz-bar">
        {done ? (
          <>
            <strong className="score">{correct} / {questions.length} doğru</strong>
            <button className="btn" onClick={reset}>Yeniden çöz</button>
          </>
        ) : (
          <>
            <span>{answered} / {questions.length} soru cevaplandı</span>
            <button className="btn btn-primary" disabled={answered === 0} onClick={() => setDone(true)}>
              Testi bitir
            </button>
          </>
        )}
      </div>
    </div>
  );
}
