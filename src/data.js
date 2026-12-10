// data.js — Uygulamanın "içerik" kısmı burada durur.
// Menüdeki başlıklar, özellik kartları ve yol haritası birer listedir.
// Yeni bir özellik eklemek için çoğu zaman sadece bu dosyaya bir satır eklemek yeter.

// Her özelliğin durumu. Çalışmayan bir şeyi "çalışıyor" diye göstermemek için
// her kartta bu etiketlerden biri görünür.
export const STATUS = {
  ready: { label: "Çalışıyor", tone: "ok" },
  preview: { label: "Önizleme", tone: "info" },
  planned: { label: "Planlandı", tone: "muted" },
};

// Bir özelliğin şu anki durumunu hesaplar.
// ready: çalışıyor, demo: çalışan bir örneği var, diğerleri henüz planlı.
export function statusOf(feature) {
  if (feature.ready) return STATUS.ready;
  if (feature.demo) return STATUS.preview;
  return STATUS.planned;
}

// Özellik grupları: Meryem'in üç rolüne göre.
export const GROUPS = [
  { id: "kuafor", title: "Kuaförlük dersleri", note: "MESEM 12. sınıf" },
  { id: "idari", title: "Müdür yardımcılığı", note: "Veli ve idari yazışmalar" },
  { id: "ekys", title: "EKYS hazırlığı", note: "Kendi sınav çalışman" },
  { id: "genel", title: "Genel araçlar", note: "Sohbet, kayıt, profil" },
];

export const FEATURES = [
  {
    id: "plan", group: "kuafor", icon: "book", title: "Ders planı", ready: true,
    desc: "Günlük, haftalık ve yıllık plan hazırla.",
    stage: 3, ai: true,
    plans: [
      "Günlük, haftalık ya da yıllık plan seçimi",
      "Kazanım alanı: kazanımı sen MEB öğretim programından kopyalayıp girersin. Uygulama kazanım uydurmaz.",
      "Uygulamalı dersler için süre, araç-gereç, hijyen ve iş güvenliği bölümleri",
      "Yapay zekâdan taslak isteme (Aşama 4, sen onaylamadan kaydedilmez)",
    ],
  },
  {
    id: "soru", group: "kuafor", icon: "check", title: "Soru hazırlama", ready: true,
    desc: "Çoktan seçmeli, açık uçlu ve doğru-yanlış sorular.",
    stage: 3, ai: true,
    plans: [
      "Üç soru tipi için ayrı giriş formları",
      "Kendi soru bankan: soruları konuya göre etiketleme",
      "Yapay zekâ ile soru önerisi (Aşama 4), her soru senin kontrolünden geçer",
    ],
  },
  {
    id: "sinav", group: "kuafor", icon: "file", title: "Sınav kâğıdı", ready: true,
    desc: "Soru bankasından sınav ve cevap anahtarı oluştur.",
    stage: 3, ai: false,
    plans: [
      "Okul adı, ders, sınıf ve tarih başlığı",
      "Soru bankasından seçerek sınav dizme",
      "Otomatik cevap anahtarı ve puan dağılımı",
    ],
  },
  {
    id: "etkinlik", group: "kuafor", icon: "pencil", title: "Çalışma kâğıdı", ready: true,
    desc: "Çalışma kâğıdı ve sınıf içi etkinlikler.",
    stage: 3, ai: true,
    plans: [
      "Hazır şablonlar: eşleştirme, boşluk doldurma, uygulama adımları sıralama",
      "Sınıf içi etkinlik kartı: süre, malzeme, adımlar",
    ],
  },
  {
    id: "seviye", group: "kuafor", icon: "layers", title: "Seviyeye uygun materyal", ready: true,
    desc: "Aynı konuyu farklı öğrenme seviyelerine göre uyarla.",
    stage: 4, ai: true,
    plans: [
      "Bir metni ya da etkinliği temel, orta ve ileri seviyeye uyarlama",
      "Bu özellik gerçek yapay zekâ bağlantısı gerektirir (Aşama 4)",
    ],
  },
  {
    id: "rubrik", group: "kuafor", icon: "clipboard", title: "Rubrik ve değerlendirme", ready: true,
    desc: "Uygulama becerileri için rubrik ve kontrol listesi.",
    stage: 3, ai: false,
    plans: [
      "Ölçüt ve puan basamaklarını kendin yazdığın rubrik tablosu",
      "Uygulama sınavları için gözlem formu",
      "Öğrenci adları uygulamada saklanmaz (KVKK). Form boş çıktı olarak hazırlanır.",
    ],
  },
  {
    id: "veli", group: "idari", icon: "message", title: "Veli bilgilendirme", ready: true,
    desc: "Toplantı, devamsızlık, etkinlik duyurusu mesajları.",
    stage: 3, ai: true,
    plans: [
      "Hazır mesaj şablonları: toplantı daveti, genel duyuru, teşekkür",
      "Kısa (SMS) ve uzun (yazılı) sürüm",
      "Öğrenci adı yerine boşluk bırakılır, adı sen eklersin",
    ],
  },
  {
    id: "idari", group: "idari", icon: "mail", title: "İdari yazışma", ready: true,
    desc: "Resmî yazı, duyuru ve toplantı tutanağı taslakları.",
    stage: 3, ai: true,
    plans: [
      "Resmî yazı, iç duyuru ve toplantı tutanağı taslakları",
      "Biçim kontrolü sende kalır: uygulama yönetmelik maddesi uydurmaz",
    ],
  },
  {
    id: "ekys-konu", group: "ekys", icon: "target", title: "EKYS konu takibi", ready: true,
    desc: "Resmî konu dağılımı ve çalışma ilerlemen.",
    stage: 5, ai: false,
    plans: [
      "Konu alanları ve ağırlıkları MEB duyurusundan alınır (aşağıda)",
      "Alt başlıklar ancak resmî kaynaktan doğrulanınca eklenir",
      "Her alan için çalışma durumu, not ve test başarı yüzdesi",
      "Sınav tarihine ve haftalık saatine göre ağırlıklı çalışma planı",
    ],
  },
  {
    id: "ekys-test", group: "ekys", icon: "spark", title: "EKYS konu testleri", ready: true,
    desc: "Alan alan kısa testler, anında sonuç ve açıklama.",
    stage: 5, ai: true,
    plans: [
      "Soru bankası: soruyu kaynağıyla sen eklersin; kaynağı olmayan soru 'doğrulanmadı' sayılır",
      "Yapay zekâdan alıştırma sorusu önerisi: 'doğrulanmadı' etiketiyle gelir, sen kontrol edince doğrulanır",
      "Her konu alanı için kısa testler, doğru-yanlış sayısı ve açıklama",
      "Yanlış yaptığın soruların tekrar listesi",
    ],
  },
  {
    id: "ekys-deneme", group: "ekys", icon: "clock", title: "EKYS deneme sınavı", ready: true,
    desc: "Resmî dağılıma göre karışık, süreli deneme.",
    stage: 5, ai: false,
    plans: [
      "Soruları konu ağırlıklarına göre karıştıran deneme (ör. Maarif Modeli %30)",
      "Süre sayacı; soru sayısını ve süreyi sen ayarlarsın. Gerçek sınavın değerlerini ÖSYM kılavuzundan kontrol et",
      "Deneme sonunda alan bazında başarı tablosu ve geçmiş denemelerin",
      "ÖSYM'nin yayımladığı geçmiş soru kitapçıkları kaynak gösterilerek soru bankasına eklenebilir",
    ],
  },
  {
    id: "kayit", group: "genel", icon: "folder", title: "Kayıtlı içerikler",
    desc: "Hazırladıklarını yaz, kaydet, ara, düzenle.",
    stage: 2, ai: false, ready: true,
    plans: [
      "Aşama 2 (çalışıyor): içerik ekleme, düzenleme, silme, arama ve türe göre süzme",
      "Kaydedilenler yalnızca bu cihazdaki tarayıcıda durur",
      "Her içerik PDF (yazdır) ya da Word (.docx) olarak indirilebilir; cevap anahtarları ayrı sayfaya geçer",
    ],
  },
];

// Sol menü. "feature" türündekiler FEATURES listesinden gelir.
export const NAV = [
  { id: "home", label: "Ana sayfa", icon: "home" },
  { id: "chat", label: "Yapay zekâ sohbet", icon: "chat" },
  ...FEATURES.map((f) => ({ id: f.id, label: f.title, icon: f.icon, group: f.group })),
  { id: "profile", label: "Profilim", icon: "user" },
  { id: "roadmap", label: "Yol haritası", icon: "map" },
];

export const DEFAULT_PROFILE = {
  name: "Meryem",
  branch: "Muhasebe ve Finansman",
  role: "Müdür yardımcısı",
  classes: "MESEM 12. sınıf kuaförlük dersleri",
  goal: "EKYS (Eğitim Kurumu Yöneticiliği Sınavı) hazırlığı",
};

export const ROADMAP = [
  { n: 1, title: "Arayüz iskeleti", done: true,
    text: "Sol menü, özellik kartları, sohbet alanı, açık/koyu tema, profil kartı. Onaylandı." },
  { n: 2, title: "Kaydetme ve kişiselleştirme", done: true,
    text: "Hazırladığın içerikleri bu cihazda kaydetme, listeleme, düzenleme ve silme." },
  { n: 3, title: "Şablonlu formlar (yapay zekâsız)", done: true,
    text: "Ders planı, soru bankası, sınav kâğıdı, çalışma kâğıdı, rubrik, veli ve idari yazı şablonları elle doldurularak çalışır." },
  { n: 4, title: "Güvenli yapay zekâ bağlantısı", done: true,
    text: "Küçük bir sunucu fonksiyonu; API anahtarı yalnızca sunucuda durur. Sohbet ve taslak üretimi açılır, KVKK uyarıları eklenir." },
  { n: 5, title: "EKYS modülü: testler ve denemeler", done: true,
    text: "Konu testleri, resmî ağırlıklara göre süreli deneme sınavları, yanlış tekrar listesi ve ilerleme takibi. Sorular kaynağı belli olmadan eklenmez." },
  { n: 6, title: "PDF ve Word dışa aktarma", done: true,
    text: "Sınav kâğıdı, plan ve yazıları yazdırılabilir dosya olarak indirme." },
  { n: 7, title: "Gerçek projeye taşıma", now: true,
    text: "Vite + React proje yapısı, şifreli yapay zekâ, yedekleme, GitHub'a yükleme ve Vercel'de yayına alma." },
];

// EKYS konu dağılımı. Kaynak: MEB duyurusu (5 Aralık 2025), 15 Mart 2026 sınavı için.
// Bir sonraki sınavın duyurusu çıkınca burası güncellenmeli.
export const EKYS_SOURCE = {
  label: "MEB duyurusu, 5 Aralık 2025 (2026 MEB-EKYS)",
  url: "https://www.meb.gov.tr/2026-yili-meb-ekys-yazili-sinavinin-konu-dagilimi-belli-oldu/haber/39201/tr",
};
// id: kayıtlı soru ve sonuçlarda kullanılan sabit kimlik (değiştirme). short: tablolarda kısa ad.
export const EKYS_AREAS = [
  { id: "maarif", short: "Maarif Modeli", name: "Türkiye Yüzyılı Maarif Modeli", pct: 30 },
  { id: "genel", short: "Genel kültür", name: "Genel kültür", pct: 20 },
  { id: "mevzuat", short: "Mevzuat", name: "Mevzuat (Anayasa, ilgili kanunlar, MEB'e ilişkin CB Kararnamesi)", pct: 20 },
  { id: "inkilap", short: "İnkılap Tarihi", name: "T.C. İnkılap Tarihi ve Atatürkçülük", pct: 15 },
  { id: "egitim", short: "Eğitim bilimleri", name: "Eğitim bilimleri", pct: 15 },
];

// Örnek test: test motorunun çalıştığını görmek için. Sorular yalnızca
// yukarıdaki resmî duyurudaki bilgilerden yazıldı, sınav içeriği DEĞİLDİR.
export const DEMO_QUIZ = [
  { q: "2026 MEB-EKYS'de en yüksek ağırlığa sahip konu alanı hangisidir?",
    options: ["Mevzuat", "Türkiye Yüzyılı Maarif Modeli", "Eğitim bilimleri", "Genel kültür"], answer: 1,
    why: "Duyuruya göre Maarif Modeli %30 ile en yüksek paya sahip." },
  { q: "2026 MEB-EKYS'de mevzuat alanının ağırlığı yüzde kaçtır?",
    options: ["%15", "%20", "%25", "%30"], answer: 1,
    why: "Mevzuat %20: Anayasa, ilgili kanunlar ve MEB'e ilişkin Cumhurbaşkanlığı Kararnamesi." },
  { q: "Aşağıdaki alanlardan hangisinin ağırlığı %15'tir?",
    options: ["Genel kültür", "Mevzuat", "Eğitim bilimleri", "Maarif Modeli"], answer: 2,
    why: "%15 olan iki alan var: Eğitim bilimleri ile İnkılap Tarihi ve Atatürkçülük." },
  { q: "2026 MEB-EKYS yazılı sınavı hangi tarihte uygulandı?",
    options: ["15 Mart 2026", "9 Nisan 2026", "29 Ocak 2026", "5 Şubat 2026"], answer: 0,
    why: "Yazılı sınav 15 Mart 2026'da; başvurular 29 Ocak-5 Şubat, sonuçlar 9 Nisan 2026." },
];
