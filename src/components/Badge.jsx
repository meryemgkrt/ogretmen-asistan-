// Badge.jsx — Küçük durum etiketi ("Çalışıyor", "Planlandı" gibi).
export default function Badge({ status }) {
  return <span className={"badge badge-" + status.tone}>{status.label}</span>;
}
