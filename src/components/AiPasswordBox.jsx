// AiPasswordBox.jsx — Aşama 7: yapay zekâ şifresini girme kutusu.
// Şifre sadece bu tarayıcıda saklanır ve her yapay zekâ isteğiyle sunucuya gönderilir.
import { useState } from "react";
import { aiStatus, getAiPassword, setAiPassword } from "../ai.js";

export default function AiPasswordBox({ onChecked }) {
  const [value, setValue] = useState(() => getAiPassword());
  const [state, setState] = useState(null); // null | "checking" | "ok" | "wrong" | "none" | "offline"

  async function submit(e) {
    e.preventDefault();
    setAiPassword(value.trim());
    setState("checking");
    const s = await aiStatus();
    const next = !s.reachable ? "offline" : !s.passwordRequired ? "none" : s.passwordOk ? "ok" : "wrong";
    setState(next);
    onChecked?.(s);
  }

  return (
    <form className="form pw-box" onSubmit={submit}>
      <label htmlFor="ai-pw">
        <span>Yapay zekâ şifresi</span>
        <input id="ai-pw" type="password" autoComplete="current-password" value={value}
          onChange={(e) => { setValue(e.target.value); setState(null); }} />
        <small className="hint">İnternetteki sürümde yapay zekâyı sadece bu şifreyi bilen kullanabilir. Şifre bu cihazda saklanır.</small>
      </label>
      <div className="form-bar">
        <button className="btn btn-primary" type="submit" disabled={state === "checking"}>Kaydet ve dene</button>
        {state === "checking" && <span className="muted small">Kontrol ediliyor…</span>}
        {state === "ok" && <span className="ok-text">Şifre doğru.</span>}
        {state === "wrong" && <span className="warn-text">Şifre yanlış.</span>}
        {state === "none" && <span className="ok-text">Bu sunucu şifre istemiyor.</span>}
        {state === "offline" && <span className="warn-text">Sunucuya ulaşılamadı.</span>}
      </div>
    </form>
  );
}
