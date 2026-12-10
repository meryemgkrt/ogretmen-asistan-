// templates.js — Aşama 3: şablonlu formlar (yapay zekâsız).
// Her özellik için iki şey tanımlanır:
//   fields: formdaki alanlar (etiket, tür, zorunlu mu, ne zaman görünür)
//   build:  bu alanlardan düz metin üreten fonksiyon
// Buradaki fonksiyonlar ekranla ilgilenmez ve aynı girdiye hep aynı metni verir.
// Önemli kural: uygulama içerik UYDURMAZ. Kazanım, yönetmelik maddesi, soru... hepsini öğretmen yazar;
// şablon sadece düzenler, numaralar ve biçimlendirir.

const LETTERS = "ABCDEFGHIJKLMNOPRSTUVYZ";
const BLANK = "______________";
const ANSWER_LINES = "\n" + Array(3).fill("     " + ".".repeat(70)).join("\n"); // açık uçlu cevap yeri

// ---------- Küçük yardımcılar ----------
const str = (v) => (v == null ? "" : String(v)).trim();
export const lines = (v) => str(v).split("\n").map((l) => l.trim()).filter(Boolean);
const upper = (v) => str(v).toLocaleUpperCase("tr-TR");
const cap = (v) => { const s = str(v); return s ? s[0].toLocaleUpperCase("tr-TR") + s.slice(1) : ""; };
const short = (v, n = 60) => { const s = str(v).replace(/\s+/g, " "); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
const labelOf = (options, value) => (options.find((o) => o.value === value) || {}).label || "";
const field = (label, value) => (str(value) ? `${label}: ${str(value)}` : null);
const section = (title, body) => (str(body) ? `\n${upper(title)}\n${str(body)}` : null);
const bullets = (v) => lines(v).map((l) => "- " + l).join("\n");
const numbered = (v) => lines(v).map((l, i) => `${i + 1}. ${l}`).join("\n");

// Parçaları satır satır birleştirir. null/false atlanır, "" boş satır olarak kalır.
function join(...parts) {
  return parts.flat(Infinity).filter((p) => p != null && p !== false).join("\n")
    .replace(/\n{3,}/g, "\n\n").trim();
}

// "2026-12-10" → "10.12.2026"
export function trDate(iso) {
  const [y, m, d] = str(iso).split("-");
  return y && m && d ? `${d}.${m}.${y}` : str(iso);
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Karıştırma her seferinde aynı sonucu versin diye metinden üretilen sabit bir tohum kullanılır.
// Böylece önizleme yazarken zıplamaz, kaydedilen ile görülen aynı olur.
function hash(s) {
  let h = 2166136261;
  for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0 || 1;
}
export function shuffledOrder(n, seedText) {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = hash(seedText);
  const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // Karışık sıra doğru sırayla aynı çıkarsa etkinlik anlamsız olur: bir kaydır.
  if (n > 1 && order.every((x, i) => x === i)) order.push(order.shift());
  return order;
}

// 100 puanı soru sayısına böler; artan puanlar ilk sorulara eklenir.
export function distributePoints(n, total = 100) {
  if (!n) return [];
  const base = Math.floor(total / n);
  const extra = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0));
}

// ---------- Ders planı ----------
const PLAN_KINDS = [
  { value: "gunluk", label: "Günlük plan" },
  { value: "haftalik", label: "Haftalık plan" },
  { value: "yillik", label: "Yıllık plan" },
];
const PLAN_HEAD = { gunluk: "GÜNLÜK DERS PLANI", haftalik: "HAFTALIK DERS PLANI", yillik: "YILLIK DERS PLANI" };
const notYearly = (v) => v.kind !== "yillik";

const plan = {
  intro: "Kazanımı MEB öğretim programından kopyalayıp yapıştır. Uygulama kazanım yazmaz.",
  aiPlaceholder: "Ör. Gelişme bölümünü 80 dakikalık uygulamalı ders için adım adım yaz.",
  aiNote: "Yapay zekâya kazanım uydurmaması, formdaki kazanımı kullanması söylendi; yine de kontrol et.",
  fields: [
    { id: "kind", label: "Plan türü", type: "select", options: PLAN_KINDS, default: "gunluk" },
    { id: "ders", label: "Ders", required: true, placeholder: "Dersin adı" },
    { id: "sinif", label: "Sınıf", placeholder: "Ör. 12-B" },
    { id: "yil", label: "Eğitim-öğretim yılı", placeholder: "Ör. 2026-2027", showIf: (v) => v.kind === "yillik" },
    { id: "tarih", label: "Tarih", type: "date", default: today, showIf: (v) => v.kind === "gunluk" },
    { id: "hafta", label: "Hafta", placeholder: "Ör. 14. hafta (7-11 Aralık)", showIf: (v) => v.kind === "haftalik" },
    { id: "sure", label: "Süre", placeholder: "Ör. 2 ders saati", showIf: notYearly },
    { id: "konu", label: "Konu", required: true, showIf: notYearly },
    { id: "kazanim", label: "Kazanım(lar)", type: "textarea", rows: 3, required: true, showIf: notYearly,
      hint: "MEB öğretim programından kopyala. Birden fazlaysa her satıra bir tane." },
    { id: "arac", label: "Araç-gereç", type: "textarea", rows: 2, placeholder: "Her satıra bir araç", showIf: notYearly },
    { id: "hijyen", label: "Hijyen ve iş güvenliği", type: "textarea", rows: 2, placeholder: "Her satıra bir önlem", showIf: notYearly },
    { id: "giris", label: "Giriş", type: "textarea", rows: 2, placeholder: "Dikkat çekme, ön bilgileri yoklama",
      showIf: (v) => v.kind === "gunluk" },
    { id: "gelisme", label: "Gelişme (uygulama)", type: "textarea", rows: 4, placeholder: "Gösterip yaptırma adımları",
      showIf: (v) => v.kind === "gunluk" },
    { id: "sonuc", label: "Sonuç", type: "textarea", rows: 2, placeholder: "Özetleme, temizlik ve toparlanma",
      showIf: (v) => v.kind === "gunluk" },
    { id: "akis", label: "Günlere göre akış", type: "textarea", rows: 5, placeholder: "Her satıra bir gün: Pazartesi – …",
      showIf: (v) => v.kind === "haftalik" },
    { id: "haftalar", label: "Haftalara göre konular", type: "textarea", rows: 10, required: true,
      hint: "Her satıra bir hafta. Ör. 1. hafta (8-12 Eylül) – Konu – Kazanım no",
      showIf: (v) => v.kind === "yillik" },
    { id: "olcme", label: "Ölçme ve değerlendirme", type: "textarea", rows: 2, showIf: notYearly },
    { id: "not", label: "Notlar", type: "textarea", rows: 2 },
  ],
  title: (v) => `${labelOf(PLAN_KINDS, v.kind)}: ${str(v.kind === "yillik" ? v.ders : v.konu) || str(v.ders) || "başlıksız"}`,
  build(v) {
    const head = [PLAN_HEAD[v.kind] || PLAN_HEAD.gunluk, "", field("Ders", v.ders), field("Sınıf", v.sinif)];
    if (v.kind === "yillik") {
      return join(head, field("Eğitim-öğretim yılı", v.yil),
        section("Haftalara göre konular", lines(v.haftalar).join("\n")), section("Notlar", v.not));
    }
    return join(head,
      v.kind === "gunluk" ? field("Tarih", trDate(v.tarih)) : field("Hafta", v.hafta),
      field("Süre", v.sure), field("Konu", v.konu),
      section("Kazanım(lar)", bullets(v.kazanim)),
      section("Araç-gereç", bullets(v.arac)),
      section("Hijyen ve iş güvenliği", bullets(v.hijyen)),
      v.kind === "gunluk"
        ? [section("Giriş", v.giris), section("Gelişme", v.gelisme), section("Sonuç", v.sonuc)]
        : section("Günlere göre akış", lines(v.akis).join("\n")),
      section("Ölçme ve değerlendirme", v.olcme),
      section("Notlar", v.not));
  },
};

// ---------- Soru hazırlama ----------
const Q_TYPES = [
  { value: "coktan", label: "Çoktan seçmeli" },
  { value: "dy", label: "Doğru-yanlış" },
  { value: "acik", label: "Açık uçlu" },
];
const isMC = (v) => v.qtype === "coktan";
const optionLetters = (v) => LETTERS.slice(0, v.secenek === "5" ? 5 : 4).split("");

// Bir soruyu kâğıttaki haliyle yazar. Hem soru sayfası hem sınav kâğıdı kullanır.
export function formatQuestion(q, n, points) {
  const head = `${n ? n + ") " : ""}${q.qtype === "dy" ? "(   ) " : ""}${q.soru}${points ? ` (${points} puan)` : ""}`;
  if (q.qtype === "coktan") return join(head, q.options.map((o, i) => `     ${LETTERS[i]}) ${o}`));
  return head;
}
export function answerText(q) {
  if (q.qtype === "acik") return q.answer || "(beklenen cevap yazılmamış)";
  return q.answer || "?";
}

function questionData(v) {
  return {
    qtype: v.qtype,
    konu: str(v.konu),
    soru: str(v.soru),
    options: isMC(v) ? optionLetters(v).map((L) => str(v["opt" + L])) : [],
    answer: isMC(v) ? v.dogru : v.qtype === "dy" ? v.dyCevap : str(v.beklenen),
  };
}

const soru = {
  intro: "Kaydettiğin her soru soru bankana girer. \"Sınav kâğıdı\" sayfasında bunlardan seçerek sınav hazırlarsın.",
  aiPlaceholder: "Ör. Fön konusunda 5 çoktan seçmeli soru öner, doğru cevaplarıyla.",
  aiNote: "Önerilen sorular soru bankasına kendiliğinden girmez: beğendiğini kontrol edip yukarıdaki forma yazarsın.",
  fields: [
    { id: "qtype", label: "Soru tipi", type: "select", options: Q_TYPES, default: "coktan" },
    { id: "konu", label: "Konu etiketi", required: true, placeholder: "Ör. Fön",
      hint: "Sınav hazırlarken soruları konuya göre bulmanı sağlar." },
    { id: "soru", label: "Soru", type: "textarea", rows: 3, required: true },
    { id: "secenek", label: "Seçenek sayısı", type: "select", default: "4", showIf: isMC,
      options: [{ value: "4", label: "4 seçenek (A-D)" }, { value: "5", label: "5 seçenek (A-E)" }] },
    ...["A", "B", "C", "D", "E"].map((L) => ({
      id: "opt" + L, label: `${L} seçeneği`, required: true,
      showIf: (v) => isMC(v) && optionLetters(v).includes(L),
    })),
    { id: "dogru", label: "Doğru cevap", type: "select", required: true, showIf: isMC,
      options: (v) => [{ value: "", label: "Seç" }, ...optionLetters(v).map((L) => ({ value: L, label: L }))] },
    { id: "dyCevap", label: "Doğru cevap", type: "select", default: "Doğru", showIf: (v) => v.qtype === "dy",
      options: [{ value: "Doğru", label: "Doğru" }, { value: "Yanlış", label: "Yanlış" }] },
    { id: "beklenen", label: "Beklenen cevap / puanlama notu", type: "textarea", rows: 3,
      showIf: (v) => v.qtype === "acik" },
  ],
  // Kaydedince form temizlenir ama tip ve konu kalır: aynı konudan art arda soru yazmak kolaylaşır.
  keepAfterSave: ["qtype", "konu", "secenek"],
  validate: (v) => (isMC(v) && v.dogru && !optionLetters(v).includes(v.dogru)
    ? "Doğru cevap seçeneklerin arasında değil." : null),
  data: questionData,
  title: (v) => `${str(v.konu) || "Soru"}: ${short(v.soru, 50) || "…"}`,
  build(v) {
    const q = questionData(v);
    return join(`${labelOf(Q_TYPES, q.qtype)} · Konu: ${q.konu || "-"}`, "",
      formatQuestion(q), "", `Cevap: ${answerText(q)}`);
  },
};

// ---------- Sınav kâğıdı ----------
// Soru bankası: soru formundan kaydedilmiş (yapısı bilinen) sorular.
export function questionBank(notes) {
  return (notes || []).filter((n) => n.type === "soru" && n.data && str(n.data.soru));
}
function pickedQuestions(v, ctx) {
  const bank = questionBank(ctx.notes);
  return (v.secili || []).map((id) => bank.find((n) => n.id === id)).filter(Boolean).map((n) => n.data);
}

const sinav = {
  intro: "Soruları soru bankandan seç. Sorular seçtiğin sırayla dizilir, 100 puan eşit dağıtılır.",
  fields: [
    { id: "okul", label: "Okul adı", placeholder: "Ör. … Mesleki Eğitim Merkezi" },
    { id: "yil", label: "Eğitim-öğretim yılı", placeholder: "Ör. 2026-2027" },
    { id: "donem", label: "Dönem", type: "select", default: "1. dönem",
      options: [{ value: "1. dönem", label: "1. dönem" }, { value: "2. dönem", label: "2. dönem" }] },
    { id: "sinavNo", label: "Sınav", placeholder: "Ör. 1. yazılı" },
    { id: "ders", label: "Ders", required: true },
    { id: "sinif", label: "Sınıf", placeholder: "Ör. 12-B" },
    { id: "tarih", label: "Tarih", type: "date" },
    { id: "sure", label: "Süre", placeholder: "Ör. 40 dakika" },
    { id: "yonerge", label: "Yönerge", type: "textarea", rows: 2, default: "Soruları dikkatle okuyunuz. Başarılar dilerim." },
    { id: "secili", label: "Sorular", type: "questions", required: true },
  ],
  validate: (v, ctx) => (pickedQuestions(v, ctx).length ? null : "En az bir soru seç."),
  title: (v) => [str(v.ders) || "Sınav", str(v.sinavNo), str(v.sinif) && `(${str(v.sinif)})`].filter(Boolean).join(" "),
  build(v, ctx) {
    const qs = pickedQuestions(v, ctx);
    const pts = distributePoints(qs.length);
    const titleLine = upper([
      str(v.yil) && `${str(v.yil)} eğitim-öğretim yılı`, v.donem,
      str(v.ders) && `${str(v.ders)} dersi`, str(v.sinavNo), "sınavı",
    ].filter(Boolean).join(" "));
    const info = [field("Sınıf", v.sinif), field("Tarih", trDate(v.tarih)), field("Süre", v.sure)].filter(Boolean).join("     ");
    return join(
      str(v.okul) ? upper(v.okul) : null, titleLine, "", info || null,
      `Adı Soyadı: ${BLANK}${BLANK}     Numarası: ${BLANK}`, "",
      str(v.yonerge) || null, "",
      qs.length ? qs.map((q, i) => formatQuestion(q, i + 1, pts[i]) + (q.qtype === "acik" ? ANSWER_LINES : "")).join("\n\n") : "(Henüz soru seçilmedi)",
      "", "",
      "──────── CEVAP ANAHTARI (öğrenciye verilmez) ────────",
      qs.map((q, i) => `${i + 1}) ${answerText(q)}   [${pts[i]} puan]`),
      qs.length ? "Toplam: 100 puan" : null,
    );
  },
};

// ---------- Çalışma kâğıdı ----------
const ACTIVITIES = [
  { value: "eslestirme", label: "Eşleştirme" },
  { value: "bosluk", label: "Boşluk doldurma" },
  { value: "siralama", label: "Uygulama adımlarını sıralama" },
  { value: "kart", label: "Sınıf içi etkinlik kartı" },
];
const DEFAULT_INSTRUCTION = {
  eslestirme: "Soldaki kavramları sağdaki açıklamalarla eşleştiriniz.",
  bosluk: "Boşlukları uygun kelimelerle doldurunuz.",
  siralama: "Uygulama adımlarını doğru sıraya göre numaralandırınız.",
};
const is = (tur) => (v) => v.tur === tur;

function parsePairs(text) {
  return lines(text).map((l) => {
    const i = l.indexOf("=");
    return i < 0 ? null : [l.slice(0, i).trim(), l.slice(i + 1).trim()];
  });
}

function buildActivity(v) {
  if (v.tur === "eslestirme") {
    const pairs = parsePairs(v.ciftler).filter((p) => p && p[0] && p[1]);
    const order = shuffledOrder(pairs.length, pairs.map((p) => p.join("=")).join("|"));
    return {
      body: join(
        pairs.map((p, i) => `${i + 1}. ${p[0]}   (   )`), "",
        order.map((pi, k) => `${LETTERS[k]}) ${pairs[pi][1]}`)),
      key: pairs.map((_, i) => `${i + 1}-${LETTERS[order.indexOf(i)]}`).join(", "),
    };
  }
  if (v.tur === "bosluk") {
    const words = [];
    const text = str(v.metin).replace(/\[([^\]]+)\]/g, (_, w) => { words.push(w.trim()); return `(${words.length}) __________`; });
    const box = v.kutu === "evet" && words.length
      ? "Kelime kutusu: " + shuffledOrder(words.length, words.join("|")).map((i) => words[i]).join("  –  ")
      : null;
    return { body: join(box, box ? "" : null, text), key: words.map((w, i) => `(${i + 1}) ${w}`).join("\n") };
  }
  // sıralama
  const steps = lines(v.adimlar);
  const order = shuffledOrder(steps.length, steps.join("|"));
  return {
    body: order.map((si) => `(   ) ${steps[si]}`).join("\n"),
    key: order.map((si) => `(${si + 1}) ${steps[si]}`).join("\n"),
  };
}

const etkinlik = {
  intro: "Karışık sıralar her seferinde aynı çıkar; cevap anahtarı en altta otomatik oluşur.",
  aiPlaceholder: "Ör. Saç kesim aletleri için 8 çiftlik eşleştirme öner (Kavram = Açıklama biçiminde).",
  aiNote: "Beğendiğin satırları yukarıdaki forma kopyalarsan cevap anahtarı otomatik oluşur.",
  fields: [
    { id: "tur", label: "Etkinlik türü", type: "select", options: ACTIVITIES, default: "eslestirme" },
    { id: "baslik", label: "Başlık", required: true, placeholder: "Ör. Fön uygulaması" },
    { id: "sinif", label: "Sınıf", placeholder: "Ör. 12-B" },
    { id: "yonerge", label: "Yönerge", type: "textarea", rows: 2, showIf: (v) => v.tur !== "kart",
      placeholder: (v) => DEFAULT_INSTRUCTION[v.tur] || "", hint: "Boş bırakırsan gri yazan hazır yönerge kullanılır." },
    { id: "ciftler", label: "Eşleştirilecek çiftler", type: "textarea", rows: 6, required: true, showIf: is("eslestirme"),
      placeholder: "Kavram = Açıklama", hint: "Her satıra bir çift, araya = koy. Sağ taraf kâğıtta karışık çıkar." },
    { id: "metin", label: "Metin", type: "textarea", rows: 6, required: true, showIf: is("bosluk"),
      hint: "Boş bırakılacak kelimeyi köşeli paranteze al. Ör. Fönden önce saç [havlu] ile kurulanır." },
    { id: "kutu", label: "Kelime kutusu", type: "select", default: "evet", showIf: is("bosluk"),
      options: [{ value: "evet", label: "Kelimeleri karışık olarak üstte ver" }, { value: "hayir", label: "Verme" }] },
    { id: "adimlar", label: "Adımlar (doğru sırayla)", type: "textarea", rows: 6, required: true, showIf: is("siralama"),
      hint: "Her satıra bir adım, doğru sırayla. Kâğıtta karışık çıkar." },
    { id: "sure", label: "Süre", placeholder: "Ör. 20 dakika", showIf: is("kart") },
    { id: "amac", label: "Amaç / kazanım", type: "textarea", rows: 2, showIf: is("kart") },
    { id: "malzeme", label: "Malzemeler", type: "textarea", rows: 3, placeholder: "Her satıra bir malzeme", showIf: is("kart") },
    { id: "kartAdimlar", label: "Adımlar", type: "textarea", rows: 5, required: true, placeholder: "Her satıra bir adım", showIf: is("kart") },
    { id: "degerlendirme", label: "Değerlendirme", type: "textarea", rows: 2, showIf: is("kart") },
  ],
  validate(v) {
    if (v.tur === "eslestirme") {
      const pairs = parsePairs(v.ciftler);
      const bad = pairs.findIndex((p) => !p || !p[0] || !p[1]);
      if (bad >= 0) return `${bad + 1}. satırda "sol = sağ" biçimi yok.`;
      if (pairs.length < 2) return "En az iki çift yaz.";
      if (pairs.length > LETTERS.length) return `En fazla ${LETTERS.length} çift olabilir.`;
    }
    if (v.tur === "bosluk" && !/\[[^\]]*\S[^\]]*\]/.test(str(v.metin))) return "Köşeli parantez içinde en az bir kelime olmalı.";
    if (v.tur === "siralama" && lines(v.adimlar).length < 2) return "En az iki adım yaz.";
    return null;
  },
  title: (v) => `${labelOf(ACTIVITIES, v.tur)}: ${str(v.baslik) || "başlıksız"}`,
  build(v) {
    if (v.tur === "kart") {
      return join(`${upper(v.baslik)} – ETKİNLİK KARTI`, "", field("Sınıf", v.sinif), field("Süre", v.sure),
        section("Amaç", v.amac), section("Malzemeler", bullets(v.malzeme)),
        section("Adımlar", numbered(v.kartAdimlar)), section("Değerlendirme", v.degerlendirme));
    }
    const { body, key } = buildActivity(v);
    return join(upper(v.baslik), field("Sınıf", v.sinif), `Adı Soyadı: ${BLANK}${BLANK}     Tarih: ${BLANK}`, "",
      str(v.yonerge) || DEFAULT_INSTRUCTION[v.tur], "", body, "", "",
      "──────── CEVAP ANAHTARI ────────", key);
  },
};

// ---------- Rubrik ve değerlendirme ----------
const RUBRIC_KINDS = [
  { value: "rubrik", label: "Dereceli puanlama anahtarı (rubrik)" },
  { value: "kontrol", label: "Kontrol listesi (Evet / Hayır)" },
];
const levelsOf = (v) => str(v.seviyeler).split(",").map((s) => s.trim()).filter(Boolean);

const rubrik = {
  intro: "Öğrenci adları uygulamada saklanmaz. Form boş çıkar; adı kâğıda elle yazarsın.",
  fields: [
    { id: "tur", label: "Form türü", type: "select", options: RUBRIC_KINDS, default: "rubrik" },
    { id: "baslik", label: "Uygulama / beceri", required: true, placeholder: "Ör. Fön uygulaması" },
    { id: "sinif", label: "Sınıf", placeholder: "Ör. 12-B" },
    { id: "seviyeler", label: "Seviyeler", default: "Yetersiz, Geliştirilmeli, İyi, Çok iyi",
      hint: "Virgülle ayır. Soldan sağa 1 puandan başlar.", showIf: (v) => v.tur === "rubrik" },
    { id: "olcutler", label: "Ölçütler", type: "textarea", rows: 6, required: true,
      hint: "Her satıra bir ölçüt. Ör. Saçı bölümlere ayırma" },
    { id: "not", label: "Açıklama", type: "textarea", rows: 2 },
  ],
  validate: (v) => (v.tur === "rubrik" && levelsOf(v).length < 2 ? "En az iki seviye yaz (virgülle ayırarak)." : null),
  title: (v) => `${v.tur === "kontrol" ? "Kontrol listesi" : "Rubrik"}: ${str(v.baslik) || "başlıksız"}`,
  build(v) {
    const crit = lines(v.olcutler);
    const head = [field("Sınıf", v.sinif), `Öğrenci: ${BLANK}${BLANK}     Tarih: ${BLANK}`, str(v.not) || null, ""];
    if (v.tur === "kontrol") {
      return join(`${upper(v.baslik)} – KONTROL LİSTESİ`, head,
        crit.map((c, i) => `${i + 1}. ${c}\n     Evet (   )     Hayır (   )`), "",
        `Evet sayısı: ______ / ${crit.length}`);
    }
    const levels = levelsOf(v);
    return join(`${upper(v.baslik)} – DERECELİ PUANLAMA ANAHTARI`, head,
      "Puanlar: " + levels.map((l, j) => `${j + 1} = ${l}`).join(",  "), "",
      crit.map((c, i) => `${i + 1}. ${c}\n     ` + levels.map((_, j) => `${j + 1} (   )`).join("     ")), "",
      `Toplam: ______ / ${crit.length * levels.length}`);
  },
};

// ---------- Veli bilgilendirme ----------
const VELI_KINDS = [
  { value: "toplanti", label: "Veli toplantısı daveti" },
  { value: "duyuru", label: "Genel duyuru" },
  { value: "devamsizlik", label: "Devamsızlık bilgilendirme" },
  { value: "tesekkur", label: "Teşekkür" },
];

function veliText(v) {
  const kisa = v.surum === "kisa";
  const okul = str(v.okul);
  const sinif = str(v.sinif) ? `${str(v.sinif)} sınıfı ` : "";
  const tail = okul ? " " + okul : "";
  const closing = ["", "Saygılarımızla,", str(v.imza) || null, okul || null];
  switch (v.tur) {
    case "toplanti":
      return kisa
        ? `Sayın Veli, ${sinif}veli toplantısı: ${trDate(v.tarih)}, saat ${str(v.saat)}, ${str(v.yer)}. Katılımınızı rica ederiz.${tail}`
        : join("Sayın Veli,", "",
          `Öğrencimizin eğitim sürecini birlikte değerlendirmek amacıyla ${sinif}veli toplantısı düzenlenecektir.`, "",
          field("Tarih", trDate(v.tarih)), field("Saat", v.saat), field("Yer", v.yer),
          lines(v.gundem).length ? ["", "Gündem:", bullets(v.gundem)] : null, "",
          "Katılımınız öğrencimizin başarısı için önemlidir.", closing);
    case "duyuru":
      return kisa
        ? `Sayın Veli, ${str(v.konu)}: ${str(v.metin).replace(/\s*\n\s*/g, " ")}${tail}`
        : join("Sayın Veli,", "", field("Konu", v.konu), "", str(v.metin), closing);
    case "devamsizlik":
      return kisa
        ? `Sayın Veli, öğrenciniz [Öğrenci adı] okula gelmemiştir (${str(v.aralik)}). Bilginize sunar, okulumuzla iletişime geçmenizi rica ederiz.${tail}`
        : join("Sayın Veli,", "",
          `${sinif ? cap(sinif) + " öğrencimiz" : "Öğrencimiz"} [Öğrenci adı] aşağıdaki tarih(ler)de okula gelmemiştir:`,
          str(v.aralik), "",
          "Öğrencimizin devam durumunu birlikte takip edebilmemiz için okulumuzla iletişime geçmenizi rica ederiz.", closing);
    default: // teşekkür
      return kisa
        ? `Sayın Veli, ${str(v.neden)} için teşekkür ederiz.${tail}`
        : join("Sayın Veli,", "",
          `${cap(v.neden)} için içtenlikle teşekkür ederiz. Okul-aile iş birliğinin öğrencilerimiz için en güzel örnek olduğuna inanıyoruz.`,
          closing);
  }
}

const veli = {
  intro: "Mesajda öğrenci adı yerine [Öğrenci adı] yazılır; adı gönderirken sen eklersin.",
  aiPlaceholder: "Ör. Bu mesajı daha sıcak bir dille yeniden yaz.",
  fields: [
    { id: "tur", label: "Mesaj türü", type: "select", options: VELI_KINDS, default: "toplanti" },
    { id: "surum", label: "Sürüm", type: "select", default: "kisa",
      options: [{ value: "kisa", label: "Kısa (SMS)" }, { value: "uzun", label: "Uzun (yazılı)" }] },
    { id: "okul", label: "Okul adı", placeholder: "Mesajın sonuna eklenir" },
    { id: "sinif", label: "Sınıf", placeholder: "Ör. 12-B" },
    { id: "tarih", label: "Toplantı tarihi", type: "date", required: true, showIf: is("toplanti") },
    { id: "saat", label: "Saat", required: true, placeholder: "Ör. 14.00", showIf: is("toplanti") },
    { id: "yer", label: "Yer", required: true, placeholder: "Ör. 12-B sınıfı", showIf: is("toplanti") },
    { id: "gundem", label: "Gündem", type: "textarea", rows: 3, placeholder: "Her satıra bir madde",
      showIf: (v) => v.tur === "toplanti" && v.surum === "uzun" },
    { id: "konu", label: "Konu", required: true, showIf: is("duyuru") },
    { id: "metin", label: "Duyuru metni", type: "textarea", rows: 4, required: true, showIf: is("duyuru") },
    { id: "aralik", label: "Devamsız olduğu tarih(ler)", required: true, placeholder: "Ör. 3-5 Aralık 2026", showIf: is("devamsizlik") },
    { id: "neden", label: "Neye teşekkür ediyorsun?", type: "textarea", rows: 2, required: true,
      placeholder: "Ör. okul kermesimize verdiğiniz destek", showIf: is("tesekkur") },
    { id: "imza", label: "İmza", default: (ctx) => [ctx.profile?.name, ctx.profile?.role].filter(Boolean).join(", "),
      showIf: (v) => v.surum === "uzun" },
  ],
  counter: (v) => v.surum === "kisa",
  title: (v) => `${labelOf(VELI_KINDS, v.tur)} (${v.surum === "kisa" ? "kısa" : "uzun"})${str(v.sinif) ? " – " + str(v.sinif) : ""}`,
  build: veliText,
};

// ---------- İdari yazışma ----------
const IDARI_KINDS = [
  { value: "resmi", label: "Resmî yazı" },
  { value: "duyuru", label: "İç duyuru" },
  { value: "tutanak", label: "Toplantı tutanağı" },
];
const CLOSINGS = ["Bilgilerinize arz ederim.", "Bilgilerinizi ve gereğini arz ederim.", "Bilgilerinizi rica ederim.", "Gereğini rica ederim."]
  .map((c) => ({ value: c, label: c }));

const idari = {
  intro: "Biçim ve mevzuat kontrolü sende: uygulama yönetmelik maddesi eklemez, sadece düzenler.",
  aiPlaceholder: "Ör. Metin kısmını resmî yazışma diliyle, kısa ve net olarak yeniden yaz.",
  aiNote: "Yapay zekâya madde numarası uydurmaması ve emin olmadığı yerleri [KONTROL ET] diye işaretlemesi söylendi; her atfı yine de kontrol et.",
  fields: [
    { id: "tur", label: "Belge türü", type: "select", options: IDARI_KINDS, default: "resmi" },
    { id: "kurum", label: "Kurum başlığı", type: "textarea", rows: 3, showIf: is("resmi"),
      placeholder: "T.C.\n… KAYMAKAMLIĞI\n… Müdürlüğü", hint: "Her satır ayrı yazılır." },
    { id: "sayi", label: "Sayı", showIf: is("resmi"), hint: "Belge yönetim sisteminden alınır; boş bırakabilirsin." },
    { id: "tarih", label: "Tarih", type: "date", default: today },
    { id: "konu", label: "Konu", required: true, showIf: is("resmi") },
    { id: "muhatap", label: "Muhatap", type: "textarea", rows: 2, required: true, showIf: is("resmi"),
      placeholder: "Ör. İLÇE MİLLÎ EĞİTİM MÜDÜRLÜĞÜNE" },
    { id: "ilgi", label: "İlgi", type: "textarea", rows: 2, showIf: is("resmi"),
      hint: "Her satıra bir ilgi; a), b) harfleri otomatik eklenir." },
    { id: "baslik", label: "Duyuru başlığı", required: true, showIf: is("duyuru") },
    { id: "metin", label: "Metin", type: "textarea", rows: 6, required: true, showIf: (v) => v.tur !== "tutanak" },
    { id: "kapanis", label: "Kapanış", type: "select", options: CLOSINGS, default: CLOSINGS[0].value, showIf: is("resmi") },
    { id: "ekler", label: "Ekler", type: "textarea", rows: 2, placeholder: "Her satıra bir ek", showIf: is("resmi") },
    { id: "saat", label: "Saat", placeholder: "Ör. 15.30", showIf: is("tutanak") },
    { id: "yer", label: "Yer", placeholder: "Ör. Müdür odası", showIf: is("tutanak") },
    { id: "katilimcilar", label: "Katılımcılar", type: "textarea", rows: 4, required: true, showIf: is("tutanak"),
      hint: "Her satıra bir kişi: Ad Soyad – Unvan. İmza satırları bunlardan oluşur." },
    { id: "gundem", label: "Gündem", type: "textarea", rows: 3, required: true, placeholder: "Her satıra bir madde", showIf: is("tutanak") },
    { id: "gorusmeler", label: "Görüşmeler", type: "textarea", rows: 4, showIf: is("tutanak") },
    { id: "kararlar", label: "Kararlar", type: "textarea", rows: 3, placeholder: "Her satıra bir karar", showIf: is("tutanak") },
    { id: "imzaAd", label: "İmza: ad soyad", default: (ctx) => ctx.profile?.name || "", showIf: (v) => v.tur !== "tutanak" },
    { id: "imzaUnvan", label: "İmza: unvan", default: (ctx) => ctx.profile?.role || "", showIf: (v) => v.tur !== "tutanak" },
  ],
  title(v) {
    if (v.tur === "duyuru") return `İç duyuru: ${str(v.baslik) || "başlıksız"}`;
    if (v.tur === "tutanak") return `Toplantı tutanağı${v.tarih ? " – " + trDate(v.tarih) : ""}`;
    return `Resmî yazı: ${str(v.konu) || "konusuz"}`;
  },
  build(v) {
    const sign = ["", "", str(v.imzaAd) || null, str(v.imzaUnvan) || null];
    if (v.tur === "duyuru") {
      return join("DUYURU", "", upper(v.baslik), "", str(v.metin), "", field("Tarih", trDate(v.tarih)), sign);
    }
    if (v.tur === "tutanak") {
      return join("TOPLANTI TUTANAĞI", "", field("Tarih", trDate(v.tarih)), field("Saat", v.saat), field("Yer", v.yer),
        section("Katılımcılar", bullets(v.katilimcilar)),
        section("Gündem", numbered(v.gundem)),
        section("Görüşmeler", v.gorusmeler),
        section("Kararlar", numbered(v.kararlar)),
        "", "İMZALAR", lines(v.katilimcilar).map((p) => `${p}\nİmza: ${BLANK}`).join("\n\n"));
    }
    const ilgi = lines(v.ilgi).map((l, i) => `${i === 0 ? "İlgi  : " : "        "}${"abcçdefgğh"[i] || "-"}) ${l}`);
    return join(
      lines(v.kurum).length ? lines(v.kurum).join("\n") : null, "",
      `Sayı  : ${str(v.sayi) || BLANK}`, `Tarih : ${trDate(v.tarih) || BLANK}`, `Konu  : ${str(v.konu)}`, "",
      lines(v.muhatap).map(upper).join("\n"), "",
      ilgi.length ? [...ilgi, ""] : null,
      str(v.metin), "", v.kapanis, sign,
      lines(v.ekler).length ? ["", "Ekler:", lines(v.ekler).map((e, i) => `${i + 1}- ${e}`)] : null,
    );
  },
};

// Hangi özelliğin hangi şablonu kullandığı. Burada olmayan özellikler (ör. EKYS) henüz form içermez.
export const TEMPLATES = { plan, soru, sinav, etkinlik, rubrik, veli, idari };
