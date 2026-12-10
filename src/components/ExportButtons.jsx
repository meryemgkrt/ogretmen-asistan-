// ExportButtons.jsx — Aşama 6: "PDF / Yazdır" ve "Word'e indir" düğmeleri.
import { useState } from "react";
import { printDocument, downloadDocx } from "../export.js";

export default function ExportButtons({ title, text, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const empty = disabled || !String(text || "").trim();

  async function word() {
    setBusy(true); setError("");
    try { await downloadDocx(title, text); }
    catch { setError("Word dosyası oluşturulamadı. Sayfayı yenileyip tekrar dene."); }
    finally { setBusy(false); }
  }

  return (
    <>
      <button className="btn" type="button" disabled={empty} onClick={() => { setError(""); printDocument(title, text, setError); }}
        title="Yazdırma penceresinde 'PDF olarak kaydet'i seçersen PDF iner">
        PDF / Yazdır
      </button>
      <button className="btn" type="button" disabled={empty || busy} onClick={word}>
        {busy ? "Hazırlanıyor…" : "Word'e indir"}
      </button>
      {error && <span className="warn-text" role="alert">{error}</span>}
    </>
  );
}
