// Sidebar.jsx — Sol gezinme menüsü.
// Telefonda gizlenir, üstteki menü düğmesiyle açılır.
import Icon from "./Icon.jsx";
import { NAV, GROUPS } from "../data.js";

export default function Sidebar({ active, onNavigate, open, onClose }) {
  const top = NAV.filter((n) => !n.group && ["home", "chat"].includes(n.id));
  const bottom = NAV.filter((n) => ["profile", "roadmap"].includes(n.id));

  const Item = ({ item }) => (
    <button
      className={"nav-item" + (active === item.id ? " is-active" : "")}
      aria-current={active === item.id ? "page" : undefined}
      onClick={() => onNavigate(item.id)}
    >
      <Icon name={item.icon} size={18} />
      <span>{item.label}</span>
    </button>
  );

  return (
    <>
      <div className={"scrim" + (open ? " is-open" : "")} onClick={onClose} />
      <nav className={"sidebar" + (open ? " is-open" : "")} aria-label="Ana menü">
        <div className="brand">
          <span className="brand-mark">Ö</span>
          <span className="brand-text">
            <strong>Öğretmen Asistanı</strong>
            <small>Ders, idari işler ve EKYS</small>
          </span>
          <button className="icon-btn only-mobile" onClick={onClose} aria-label="Menüyü kapat">
            <Icon name="close" />
          </button>
        </div>

        {top.map((item) => <Item key={item.id} item={item} />)}

        {GROUPS.map((g) => (
          <div key={g.id} className={"nav-group tone-" + g.id}>
            <p className="nav-title">{g.title}</p>
            {NAV.filter((n) => n.group === g.id).map((item) => <Item key={item.id} item={item} />)}
          </div>
        ))}

        <div className="nav-group">
          {bottom.map((item) => <Item key={item.id} item={item} />)}
        </div>

        <p className="privacy">
          <Icon name="lock" size={16} />
          Bu prototip öğrenci adı, numarası veya notu saklamaz.
        </p>
      </nav>
    </>
  );
}
