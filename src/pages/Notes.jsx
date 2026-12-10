// Notes.jsx — "Kayıtlı içerikler" sayfası (Aşama 2).
// Liste + düzenleyici. Veriyi App tutar; bu sayfa sadece gösterir ve değişiklik ister.
import { useState } from "react";
import Icon from "../components/Icon.jsx";
import ExportButtons from "../components/ExportButtons.jsx";
import { NOTE_TYPES, typeLabel, filterNotes, privacyWarnings } from "../notes.js";

const fmt = (t) => {
  try { return new Date(t).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" }); }
  catch { return ""; }
};

function Editor({ initial, onSave, onCancel }) {
  const [title, setTitle] = useState(initial.title || "");
  const [type, setType] = useState(initial.type || "diger");
  const [body, setBody] = useState(initial.body || "");
  const warnings = privacyWarnings(title + "\n" + body);

  function submit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ title, type, body });
  }

  return (
    <form className="panel form editor" onSubmit={submit}>
      <h3>{initial.id ? "İçeriği düzenle" : "Yeni içerik"}</h3>
      <label htmlFor="n-title">
        <span>Başlık</span>
        <input id="n-title" value={title} required maxLength={120}
          placeholder="Ör. 12-B fön uygulaması haftalık plan" onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label htmlFor="n-type">
        <span>Tür</span>
        <select id="n-type" value={type} onChange={(e) => setType(e.target.value)}>
          {NOTE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </label>
      <label htmlFor="n-body">
        <span>İçerik</span>
        <textarea id="n-body" rows={12} value={body} onChange={(e) => setBody(e.target.value)}
          placeholder="Metni buraya yaz ya da yapıştır." />
      </label>
      <p className="muted small">Öğrenci adı yerine "Öğrenci A" gibi takma ad kullan (KVKK).</p>
      {initial.data && initial.type === "soru" && (
        <p className="notice">
          Bu soru soru bankanda. Metnini burada değiştirirsen sınav kâğıdında seçilemez; soruyu
          değiştirmek için "Soru hazırlama" sayfasında yeniden yazıp eskisini sil.
        </p>
      )}
      {warnings.length > 0 && (
        <div className="notice" role="alert">
          <b>Kişisel veri olabilir:</b>
          <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          Kaydetmeden önce bu bilgiyi çıkarmanı öneririm.
        </div>
      )}
      <div className="form-bar">
        <button className="btn btn-primary" type="submit" disabled={!title.trim()}>Kaydet</button>
        <button className="btn" type="button" onClick={onCancel}>Vazgeç</button>
      </div>
    </form>
  );
}

export default function Notes({ notes, onAdd, onUpdate, onDelete, startType }) {
  // editing: null (liste), {} (yeni) ya da bir not (düzenle)
  const [editing, setEditing] = useState(startType ? { type: startType } : null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("all");
  const [openId, setOpenId] = useState(null);
  const [askDelete, setAskDelete] = useState(null);
  const [copied, setCopied] = useState(null);

  const shown = filterNotes(notes, { query, type });

  async function copy(n) {
    try {
      await navigator.clipboard.writeText(n.title + "\n\n" + n.body);
      setCopied(n.id);
    } catch {
      setCopied("hata");
    }
  }

  if (editing) {
    return (
      <div className="page narrow">
        <Editor initial={editing} onCancel={() => setEditing(null)}
          onSave={(data) => {
            if (editing.id) onUpdate(editing.id, data); else onAdd(data);
            setEditing(null);
          }} />
      </div>
    );
  }

  return (
    <div className="page narrow">
      <div className="notes-head">
        <div>
          <h1>Kayıtlı içerikler</h1>
          <p className="lead">{notes.length} içerik · yalnızca bu cihazdaki tarayıcıda saklanır</p>
        </div>
        <button className="btn btn-primary" onClick={() => setEditing({})}>+ Yeni içerik</button>
      </div>

      <div className="filters">
        <label htmlFor="n-q" className="sr-only">Ara</label>
        <input id="n-q" type="search" placeholder="Başlıkta veya metinde ara" value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <label htmlFor="n-f" className="sr-only">Türe göre süz</label>
        <select id="n-f" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="all">Tüm türler</option>
          {NOTE_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
        </select>
      </div>

      {notes.length === 0 && (
        <div className="panel empty">
          <Icon name="folder" size={28} />
          <p>Henüz kayıt yok. "Yeni içerik" ile ilk planını, sorunu ya da veli mesajını yazıp kaydedebilirsin.</p>
        </div>
      )}
      {notes.length > 0 && shown.length === 0 && <p className="muted">Aramana uyan içerik yok.</p>}

      <ul className="note-list">
        {shown.map((n) => (
          <li key={n.id} className="note">
            <button className="note-top" onClick={() => setOpenId(openId === n.id ? null : n.id)}
              aria-expanded={openId === n.id}>
              <span className="badge badge-muted">{typeLabel(n.type)}</span>
              <strong>{n.title}</strong>
              <small>{fmt(n.updated)}</small>
            </button>
            {openId === n.id && (
              <div className="note-body">
                <pre>{n.body || "(boş)"}</pre>
                <div className="form-bar">
                  <button className="btn" onClick={() => setEditing(n)}>Düzenle</button>
                  <button className="btn" onClick={() => copy(n)}>Kopyala</button>
                  <ExportButtons title={n.title} text={n.body} />
                  {askDelete === n.id ? (
                    <>
                      <span className="warn-text">Silinsin mi? Geri alınamaz.</span>
                      <button className="btn btn-danger" onClick={() => { onDelete(n.id); setAskDelete(null); }}>Evet, sil</button>
                      <button className="btn" onClick={() => setAskDelete(null)}>Hayır</button>
                    </>
                  ) : (
                    <button className="btn" onClick={() => setAskDelete(n.id)}>Sil</button>
                  )}
                  {copied === n.id && <span className="ok-text">Kopyalandı</span>}
                  {copied === "hata" && <span className="warn-text">Kopyalanamadı; metni seçip kopyalayabilirsin.</span>}
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
