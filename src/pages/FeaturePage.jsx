// FeaturePage.jsx — Tek bir özelliğin sayfası.
// Şablonu olan özelliklerde formu gösterir (Aşama 3); henüz yapılmamış özellikler için
// dürüstçe "ne gelecek" listesini gösterir.
import Icon from "../components/Icon.jsx";
import Badge from "../components/Badge.jsx";
import TemplateForm from "../components/TemplateForm.jsx";
import { LevelAdapter } from "../components/AiDraft.jsx";
import { EkysTests, EkysExam, EkysTopics } from "../components/ekys/Pages.jsx";
import { EKYS_AREAS, EKYS_SOURCE, statusOf } from "../data.js";
import { NOTE_TYPES } from "../notes.js";
import { TEMPLATES } from "../templates.js";

// Özellik sayfasından açılan taslağın türü.
function noteTypeFor(feature) {
  if (feature.group === "ekys") return "ekys";
  return NOTE_TYPES.some((t) => t.id === feature.id) ? feature.id : "etkinlik";
}

function EkysDistribution() {
  return (
    <div className="panel">
      <h3>Konu dağılımı (resmî)</h3>
      <div className="bars">
        {EKYS_AREAS.map((a) => (
          <div key={a.name} className="bar-row">
            <span className="bar-label">{a.name}</span>
            <span className="bar-track"><span className="bar-fill" style={{ width: a.pct * 2.5 + "%" }} /></span>
            <span className="bar-val">%{a.pct}</span>
          </div>
        ))}
      </div>
      <p className="source">
        Kaynak: <a href={EKYS_SOURCE.url} target="_blank" rel="noreferrer">{EKYS_SOURCE.label}</a>.
        Bu dağılım 15 Mart 2026 sınavı içindi; yeni sınav duyurusu çıkınca güncellenmeli.
        Soru sayısı ve süre ÖSYM kılavuzundan doğrulanmadığı için gösterilmiyor.
      </p>
    </div>
  );
}

export default function FeaturePage({ feature, onNavigate, notes, profile, onSave }) {
  const status = statusOf(feature);
  const isEkys = feature.group === "ekys";
  const template = TEMPLATES[feature.id];

  return (
    <div className="page">
      <button className="back" onClick={() => onNavigate("home")}>← Ana sayfa</button>
      <header className={"feature-head tone-" + feature.group}>
        <span className="card-icon big"><Icon name={feature.icon} size={28} /></span>
        <div>
          <h1>{feature.title}</h1>
          <p className="lead">{feature.desc}</p>
          <div className="card-meta">
            <Badge status={status} />
            <span className="stage">Aşama {feature.stage}</span>
            {feature.ai && (
              <span className="ai-tag">{feature.ready ? "Yapay zekâ destekli" : "Yapay zekâ gerekir"}</span>
            )}
          </div>
        </div>
      </header>

      {template && (
        <TemplateForm feature={feature} template={template} notes={notes} profile={profile}
          onSave={onSave} onNavigate={onNavigate} />
      )}

      {feature.id === "seviye" && <LevelAdapter onSave={onSave} />}
      {feature.id === "ekys-konu" && <EkysTopics />}
      {feature.id === "ekys-test" && <EkysTests />}
      {feature.id === "ekys-deneme" && <EkysExam onNavigate={onNavigate} />}

      {!template && !isEkys && !["kayit", "seviye"].includes(feature.id) && (
        <div className="panel draft-cta">
          <div>
            <h3>Şimdilik elle yaz, kaydet</h3>
            <p className="muted">
              Bu bölümün formu Aşama {feature.stage}'te gelecek. O zamana kadar metnini
              "Kayıtlı içerikler"e yazıp saklayabilirsin.
            </p>
          </div>
          <button className="btn btn-primary" onClick={() => onNavigate("kayit", noteTypeFor(feature))}>
            Taslak yaz
          </button>
        </div>
      )}

      {isEkys && feature.id !== "ekys-test" && <EkysDistribution />}

      <div className={"panel" + (template ? " tpl-about" : "")}>
        <h3>{feature.ready ? "Bu bölümde neler var?" : "Bu sayfada neler olacak?"}</h3>
        <ul className="plan-list">
          {feature.plans.map((p) => <li key={p}>{p}</li>)}
        </ul>
        {feature.ai && (
          <p className="ai-note">
            <Icon name="lock" size={16} />
            {feature.ready
              ? "Yapay zekâ taslakları bilgisayarındaki sunucu üzerinden Claude ile üretilir; API anahtarı tarayıcıya hiç gelmez. Taslaklar doğrulanmamıştır, kullanmadan önce oku."
              : `Bu bölümün yapay zekâ kısmı Aşama ${feature.stage}'te açılacak. Şu an burada içerik üretilmiyor.`}
          </p>
        )}
      </div>
    </div>
  );
}
