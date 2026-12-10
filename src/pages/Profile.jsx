// Profile.jsx — Öğretmen profili. Bu bilgiler asistanı kişiselleştirmek için kullanılır.
// Kaydet'e basınca sadece bu tarayıcıya kaydedilir.
import { useState } from "react";
import AiPasswordBox from "../components/AiPasswordBox.jsx";
import Backup from "../components/Backup.jsx";

const FIELDS = [
  { key: "name", label: "Adın" },
  { key: "branch", label: "Branşın" },
  { key: "role", label: "Görevin" },
  { key: "classes", label: "Girdiğin dersler" },
  { key: "goal", label: "Hedefin" },
];

export default function Profile({ profile, onSave }) {
  const [draft, setDraft] = useState(profile);
  const [saved, setSaved] = useState(false);

  function submit(e) {
    e.preventDefault();
    onSave(draft);
    setSaved(true);
  }

  return (
    <div className="page narrow">
      <h1>Profilim</h1>
      <p className="lead">Ana sayfadaki karşılama ve ileride yapay zekâya verilecek bağlam bu bilgilerden gelir.</p>
      <form className="panel form" onSubmit={submit}>
        {FIELDS.map((f) => (
          <label key={f.key} htmlFor={"p-" + f.key}>
            <span>{f.label}</span>
            <input id={"p-" + f.key} value={draft[f.key]}
              onChange={(e) => { setDraft({ ...draft, [f.key]: e.target.value }); setSaved(false); }} />
          </label>
        ))}
        <div className="form-bar">
          <button className="btn btn-primary" type="submit">Kaydet</button>
          {saved && <span className="ok-text">Kaydedildi (bu cihazda)</span>}
        </div>
      </form>

      <div className="panel">
        <h3>Yapay zekâ erişimi</h3>
        <AiPasswordBox />
      </div>

      <Backup />
    </div>
  );
}
