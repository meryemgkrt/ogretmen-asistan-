// FeatureCard.jsx — Ana sayfadaki her özellik kartı ve durum etiketi.
import Icon from "./Icon.jsx";
import Badge from "./Badge.jsx";
import { statusOf } from "../data.js";

export default function FeatureCard({ feature, onOpen }) {
  const status = statusOf(feature);
  return (
    <button className={"card tone-" + feature.group} onClick={() => onOpen(feature.id)}>
      <span className="card-icon"><Icon name={feature.icon} size={22} /></span>
      <span className="card-body">
        <strong>{feature.title}</strong>
        <span>{feature.desc}</span>
      </span>
      <span className="card-meta">
        <Badge status={status} />
        <span className="stage">Aşama {feature.stage}</span>
        {feature.ai && (
          <span className="ai-tag">{feature.ready ? "Yapay zekâ destekli" : "Yapay zekâ gerekir"}</span>
        )}
      </span>
    </button>
  );
}
