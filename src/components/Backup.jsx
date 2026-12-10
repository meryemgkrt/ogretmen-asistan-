// Backup.jsx — Aşama 7: bütün kayıtları dosyaya yedekleme ve geri yükleme.
import { useState } from "react";
import { exportAll, parseBackup, importAll } from "../storage.js";

const LABELS = {
  notes: "Kayıtlı içerikler",
  profile: "Profil",
  "ekys-bank": "EKYS soru bankası",
  "ekys-attempts": "EKYS test ve deneme sonuçları",
  "ekys-progress": "EKYS konu takibi",
  "ekys-plan": "EKYS çalışma planı",
};

function summary(data) {
  const parts = [];
  if (Array.isArray(data.notes)) parts.push(`${data.notes.length} kayıtlı içerik`);
  if (Array.isArray(data["ekys-bank"])) parts.push(`${data["ekys-bank"].length} EKYS sorusu`);
  if (Array.isArray(data["ekys-attempts"])) parts.push(`${data["ekys-attempts"].length} test/deneme sonucu`);
  return parts.join(", ") || "ayarlar";
}

export default function Backup() {
  const [pending, setPending] = useState(null); // { backup, keys }
  const [message, setMessage] = useState(null); // { ok, text }

  function download() {
    const backup = exportAll();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ogretmen-asistani-yedek-${backup.created.slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage({ ok: true, text: `Yedek indirildi: ${summary(backup.data)}.` });
  }

  async function pick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    setPending(null);
    if (!file) return;
    if (file.size > 5_000_000) { setMessage({ ok: false, text: "Dosya çok büyük; bu bir yedek dosyası olmayabilir." }); return; }
    const r = parseBackup(await file.text());
    if (!r.ok) { setMessage({ ok: false, text: r.error }); return; }
    setMessage(null);
    setPending(r);
  }

  function confirmImport() {
    const ok = importAll(pending.backup);
    setPending(null);
    if (!ok) { setMessage({ ok: false, text: "Tarayıcı bazı kayıtları yazmaya izin vermedi." }); return; }
    window.location.reload(); // yeni verilerle baştan aç
  }

  return (
    <div className="panel">
      <h3>Yedekleme</h3>
      <p className="muted small">
        Kayıtların sadece bu tarayıcıda durur. Başka bir bilgisayara ya da internetteki sürüme taşımak için yedeği
        indir, orada "Yedekten geri yükle" ile aç. Yedek dosyasında kayıtların vardır; başkalarıyla paylaşma.
        Yapay zekâ şifresi yedeğe girmez.
      </p>
      <div className="form-bar">
        <button className="btn btn-primary" type="button" onClick={download}>Yedeği indir</button>
        <label className="btn file-btn">
          Yedekten geri yükle
          <input type="file" accept=".json,application/json" onChange={pick} className="sr-only" />
        </label>
      </div>
      {pending && (
        <div className="notice" role="alert">
          <p className="small">
            Yedek tarihi: {String(pending.backup.created || "").slice(0, 10) || "bilinmiyor"} · {summary(pending.backup.data)}.
          </p>
          <p className="small">
            Şunların <b>yerine geçecek</b>: {pending.keys.map((k) => LABELS[k] || k).join(", ")}. Bu tarayıcıdaki
            mevcut halleri silinir. Emin değilsen önce bu tarayıcının yedeğini indir.
          </p>
          <div className="form-bar">
            <button className="btn btn-danger" type="button" onClick={confirmImport}>Evet, geri yükle</button>
            <button className="btn" type="button" onClick={() => setPending(null)}>Vazgeç</button>
          </div>
        </div>
      )}
      {message && <p className={message.ok ? "ok-text" : "warn-text"} role="status">{message.text}</p>}
    </div>
  );
}
