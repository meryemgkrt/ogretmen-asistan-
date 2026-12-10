// App.jsx — Uygulamanın ana bileşeni. Hangi sayfanın açık olduğunu,
// temayı ve profili burada tutar (state), sonra doğru sayfayı çizer.
import { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar.jsx";
import Icon from "./components/Icon.jsx";
import Home from "./pages/Home.jsx";
import Chat from "./pages/Chat.jsx";
import Profile from "./pages/Profile.jsx";
import Roadmap from "./pages/Roadmap.jsx";
import FeaturePage from "./pages/FeaturePage.jsx";
import Notes from "./pages/Notes.jsx";
import { addNote, updateNote, deleteNote, sanitize } from "./notes.js";
import { FEATURES, NAV, DEFAULT_PROFILE } from "./data.js";
import { load, save } from "./storage.js";

function systemTheme() {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export default function App() {
  const [page, setPage] = useState(() => load("page", "home"));
  const [theme, setTheme] = useState(() => load("theme", null) || systemTheme());
  const [profile, setProfile] = useState(() => ({ ...DEFAULT_PROFILE, ...load("profile", {}) }));
  const [menuOpen, setMenuOpen] = useState(false);
  // Aşama 2: kayıtlı içerikler. Her değişiklikte localStorage'a da yazılır.
  const [notes, setNotes] = useState(() => sanitize(load("notes", [])));
  const [draftType, setDraftType] = useState(null);
  const [saveError, setSaveError] = useState(false);

  // Bilinmeyen bir sayfa kaydedilmişse ana sayfaya dön.
  const current = NAV.some((n) => n.id === page) ? page : "home";

  useEffect(() => { save("page", current); }, [current]);
  useEffect(() => { save("theme", theme); }, [theme]);

  function changeNotes(next) {
    setNotes(next);
    setSaveError(!save("notes", next));
  }

  // type: bir özellik sayfasından "taslak yaz" ile gelindiğinde içerik türü.
  function navigate(id, type = null) {
    setDraftType(type);
    setPage(id);
    setMenuOpen(false);
    window.scrollTo?.(0, 0);
  }

  function saveProfile(p) {
    setProfile(p);
    save("profile", p);
  }

  const feature = FEATURES.find((f) => f.id === current);
  let content;
  if (current === "chat") content = <Chat onSave={(d) => changeNotes(addNote(notes, d))} />;
  else if (current === "profile") content = <Profile profile={profile} onSave={saveProfile} />;
  else if (current === "roadmap") content = <Roadmap />;
  else if (current === "kayit") content = (
    <Notes key={draftType || "list"} notes={notes} startType={draftType}
      onAdd={(d) => changeNotes(addNote(notes, d))}
      onUpdate={(id, d) => changeNotes(updateNote(notes, id, d))}
      onDelete={(id) => changeNotes(deleteNote(notes, id))} />
  );
  else if (feature) content = (
    <FeaturePage key={feature.id} feature={feature} onNavigate={navigate}
      notes={notes} profile={profile} onSave={(d) => changeNotes(addNote(notes, d))} />
  );
  else content = <Home profile={profile} onNavigate={navigate} />;

  const dark = theme === "dark";
  return (
    <div className="app" data-mode={theme}>
      <Sidebar active={current} onNavigate={navigate} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setMenuOpen(true)} aria-label="Menüyü aç">
            <Icon name="menu" />
          </button>
          <span className="topbar-title only-mobile">Öğretmen Asistanı</span>
          <span className="spacer" />
          <span className="stage-pill">Aşama 7</span>
          <button className="icon-btn" onClick={() => setTheme(dark ? "light" : "dark")}
            aria-label={dark ? "Açık temaya geç" : "Koyu temaya geç"} title={dark ? "Açık tema" : "Koyu tema"}>
            <Icon name={dark ? "sun" : "moon"} />
          </button>
        </header>
        {saveError && (
          <p className="notice error-bar" role="alert">
            Tarayıcı kaydetmeye izin vermedi; değişikliklerin sayfa kapanınca kaybolabilir.
          </p>
        )}
        <main>{content}</main>
      </div>
    </div>
  );
}
