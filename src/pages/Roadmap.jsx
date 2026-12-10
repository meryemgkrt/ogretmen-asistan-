// Roadmap.jsx — Proje yol haritası ve "bu sayfa nasıl yapıldı" notları.
import { ROADMAP } from "../data.js";

const LEARN = [
  ["React", "Ekranı küçük parçalardan (bileşen) kurmamızı sağlayan kütüphane. Sol menü, kart, sohbet hepsi ayrı bileşen."],
  ["Bileşen (component)", "Kendi HTML'ini üreten bir fonksiyon. Ör. FeatureCard bir kart çizer; 12 kart için aynı bileşeni 12 kez kullanırız."],
  ["State (durum)", "Ekranda değişen bilgi: açık sayfa, tema, sohbet mesajları. State değişince React ekranı kendisi yeniler."],
  ["Props", "Bir bileşene dışarıdan verilen bilgi. Ör. karta hangi özelliği çizeceğini props ile söyleriz."],
  ["localStorage", "Tarayıcının küçük hafızası. Profilin ve tema seçimin burada, sadece bu cihazda durur."],
  ["CSS değişkenleri", "Renkleri tek yerde tanımlarız; koyu temada sadece bu değişkenler değişir."],
  ["Sunucu ve API anahtarı", "Yapay zekâ anahtarı bir şifre gibidir. Tarayıcıya konursa herkes görebilir; bu yüzden server/ai.js içinde, sadece bilgisayarındaki sunucuda kullanılır."],
  ["Akış (streaming)", "Cevap bitmesini beklemeden parça parça gelir; bu yüzden sohbette metin yazılıyormuş gibi akar."],
];

export default function Roadmap() {
  return (
    <div className="page narrow">
      <h1>Yol haritası</h1>
      <p className="lead">Her aşama küçük, test edilir ve senin onayınla bir sonrakine geçilir.</p>
      <ol className="road">
        {ROADMAP.map((s) => (
          <li key={s.n} className={s.now ? "is-now" : s.done ? "is-done" : ""}>
            <span className="road-n">{s.n}</span>
            <div>
              <strong>{s.title}</strong>
              {s.now && <span className="badge badge-info">Şu an: onayını bekliyor</span>}
              {s.done && <span className="badge badge-ok">Tamamlandı</span>}
              <p>{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2>Bu sayfa nasıl yapıldı?</h2>
      <dl className="learn">
        {LEARN.map(([t, d]) => (
          <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
        ))}
      </dl>
    </div>
  );
}
