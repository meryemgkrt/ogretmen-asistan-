// Home.jsx — Ana sayfa: karşılama ve rollere göre gruplanmış özellik kartları.
import FeatureCard from "../components/FeatureCard.jsx";
import Icon from "../components/Icon.jsx";
import { FEATURES, GROUPS } from "../data.js";

export default function Home({ profile, onNavigate }) {
  return (
    <div className="page">
      <section className="hero">
        <div>
          <h1>Merhaba {profile.name} Hocam</h1>
          <p className="lead">
            {profile.role} · {profile.classes} · {profile.goal}
          </p>
        </div>
        <button className="hero-chat" onClick={() => onNavigate("chat")}>
          <Icon name="chat" size={22} />
          <span>
            <strong>Asistana sor</strong>
            <small>Claude ile çalışır; cevapları kontrol ederek kullan</small>
          </span>
          <Icon name="arrow" size={18} />
        </button>
      </section>

      <p className="notice">
        Bu, uygulamanın <b>Aşama 7</b> sürümü. Kartlardaki etiketler her özelliğin gerçek durumunu gösterir:
        "Çalışıyor" olanları kullanabilirsin; "Planlandı" olanlar henüz çalışmıyor, sadece ne yapacakları anlatılıyor.
      </p>

      {GROUPS.map((g) => {
        const items = FEATURES.filter((f) => f.group === g.id);
        if (!items.length) return null;
        return (
          <section key={g.id} className="group">
            <h2>{g.title} <small>{g.note}</small></h2>
            <div className="grid">
              {items.map((f) => <FeatureCard key={f.id} feature={f} onOpen={onNavigate} />)}
            </div>
          </section>
        );
      })}
    </div>
  );
}
