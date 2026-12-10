// ekys.js — Aşama 5: EKYS modülünün "beyni".
// Soru bankası, test/deneme seçimi, puanlama, yanlış listesi, alan istatistikleri ve çalışma planı.
// Ekranla ilgilenmez; listeyi asla doğrudan değiştirmez, her seferinde YENİ liste döndürür.
import { EKYS_AREAS } from "./data.js";

export const LETTERS = "ABCDE";
const AREA_IDS = new Set(EKYS_AREAS.map((a) => a.id));
const MAX_ATTEMPTS = 200; // tarayıcı hafızası dolmasın diye en eski denemeler silinir

export const areaOf = (id) => EKYS_AREAS.find((a) => a.id === id) || { id, short: "Bilinmeyen alan", name: "Bilinmeyen alan", pct: 0 };

function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// ---------- Soru bankası ----------
// Soru: { id, area, q, options[2-5], answer, why, source, check, verified, origin: "manual" | "ai", created }
// Kural: kaynağı yazılmamış soru doğrulanmış sayılamaz.
export function isVerified(q) {
  return Boolean(q.verified && String(q.source || "").trim());
}

function cleanQuestion(q) {
  const options = (q.options || []).map((o) => String(o ?? "").trim());
  return {
    area: q.area,
    q: String(q.q ?? "").trim(),
    options,
    answer: Number(q.answer),
    why: String(q.why ?? "").trim(),
    source: String(q.source ?? "").trim(),
    check: String(q.check ?? "").trim(), // yapay zekânın "neyi kontrol etmelisin" notu
    verified: Boolean(q.verified) && Boolean(String(q.source ?? "").trim()),
    origin: q.origin === "ai" ? "ai" : "manual",
  };
}

// Formdan gelen soruyu kontrol eder; sorun yoksa null, varsa Türkçe açıklama döndürür.
export function questionProblem(q) {
  const c = cleanQuestion(q);
  if (!AREA_IDS.has(c.area)) return "Konu alanı seç.";
  if (!c.q) return "Soru metnini yaz.";
  if (c.options.length < 2 || c.options.length > 5) return "2 ile 5 arasında seçenek olmalı.";
  if (c.options.some((o) => !o)) return "Boş seçenek bırakma.";
  if (new Set(c.options.map((o) => o.toLocaleLowerCase("tr-TR"))).size !== c.options.length) return "Aynı seçenek iki kez yazılmış.";
  if (!Number.isInteger(c.answer) || c.answer < 0 || c.answer >= c.options.length) return "Doğru cevabı seç.";
  if (q.verified && !c.source) return "Doğrulandı diyebilmek için kaynağı yaz.";
  return null;
}

export function addQuestion(bank, q, now = Date.now()) {
  return [{ id: newId("q"), ...cleanQuestion(q), created: now }, ...bank];
}

export function updateQuestion(bank, id, changes) {
  return bank.map((q) => (q.id === id ? { ...q, ...cleanQuestion({ ...q, ...changes }) } : q));
}

export function deleteQuestion(bank, id) {
  return bank.filter((q) => q.id !== id);
}

// Eski ya da bozuk kayıtları güvenle okur.
export function sanitizeBank(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((q) => q && typeof q.id === "string")
    .map((q) => ({ ...cleanQuestion(q), id: q.id, created: Number(q.created) || 0 }))
    .filter((q) => questionProblem(q) === null);
}

// ---------- Seçim ----------
export function shuffle(list, rnd = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const usable = (bank, onlyVerified) => bank.filter((q) => !onlyVerified || isVerified(q));

export function countByArea(bank, onlyVerified = false) {
  const counts = Object.fromEntries(EKYS_AREAS.map((a) => [a.id, 0]));
  for (const q of usable(bank, onlyVerified)) if (q.area in counts) counts[q.area]++;
  return counts;
}

// Toplam soru sayısını alan ağırlıklarına göre böler (en büyük kalan yöntemi; toplam hep tutar).
export function distribute(total, areas = EKYS_AREAS) {
  const sum = areas.reduce((s, a) => s + a.pct, 0) || 1;
  const raw = areas.map((a) => ({ id: a.id, exact: (total * a.pct) / sum }));
  const result = Object.fromEntries(raw.map((r) => [r.id, Math.floor(r.exact)]));
  let left = total - Object.values(result).reduce((s, n) => s + n, 0);
  for (const r of [...raw].sort((x, y) => (y.exact % 1) - (x.exact % 1))) {
    if (left <= 0) break;
    result[r.id]++;
    left--;
  }
  return result;
}

export function pickForTest(bank, { area = "all", count = 10, onlyVerified = false, ids = null }, rnd) {
  let pool = usable(bank, onlyVerified);
  if (ids) pool = pool.filter((q) => ids.includes(q.id));
  if (area !== "all") pool = pool.filter((q) => q.area === area);
  return shuffle(pool, rnd).slice(0, Math.max(1, count));
}

// Deneme: her alandan ağırlığına düşen sayıda soru; yetmeyen alanlar shortages'ta döner.
export function planExam(bank, total, onlyVerified = false) {
  const need = distribute(total);
  const have = countByArea(bank, onlyVerified);
  const shortages = EKYS_AREAS.filter((a) => have[a.id] < need[a.id])
    .map((a) => ({ id: a.id, need: need[a.id], have: have[a.id] }));
  return { need, have, shortages };
}

export function pickForExam(bank, total, onlyVerified = false, rnd) {
  const { need } = planExam(bank, total, onlyVerified);
  const pool = usable(bank, onlyVerified);
  const picked = EKYS_AREAS.flatMap((a) => shuffle(pool.filter((q) => q.area === a.id), rnd).slice(0, need[a.id]));
  return shuffle(picked, rnd);
}

// ---------- Sonuçlar ----------
// answers: { soruId: seçilenŞıkNo }. Boş bırakılan soru answers'ta yoktur.
export function makeAttempt(kind, questions, answers, { durationSec = 0, area = "all", now = Date.now() } = {}) {
  return {
    id: newId("a"),
    kind, // "test" | "deneme" | "tekrar"
    area,
    date: now,
    durationSec,
    items: questions.map((q) => {
      const picked = Number.isInteger(answers[q.id]) ? answers[q.id] : null;
      return { qid: q.id, area: q.area, picked, correct: picked === q.answer };
    }),
  };
}

export function addAttempt(attempts, attempt) {
  return [attempt, ...attempts].slice(0, MAX_ATTEMPTS);
}

export function sanitizeAttempts(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((a) => a && typeof a.id === "string" && Array.isArray(a.items))
    .map((a) => ({ ...a, items: a.items.filter((i) => i && typeof i.qid === "string") }));
}

export function summarize(items) {
  const correct = items.filter((i) => i.correct).length;
  const blank = items.filter((i) => i.picked === null).length;
  return { total: items.length, correct, wrong: items.length - correct - blank, blank };
}

// Alan alan doğru/yanlış/boş tablosu (bir deneme ya da tüm geçmiş için).
export function areaTable(items) {
  return EKYS_AREAS.map((a) => ({ ...a, ...summarize(items.filter((i) => i.area === a.id)) }));
}

// Tüm testler ve denemelerden, cevaplanan sorulara göre alan başarısı (% veya null).
export function areaSuccess(attempts) {
  const all = attempts.flatMap((a) => a.items).filter((i) => i.picked !== null);
  return Object.fromEntries(EKYS_AREAS.map((a) => {
    const mine = all.filter((i) => i.area === a.id);
    return [a.id, mine.length ? { pct: Math.round((100 * mine.filter((i) => i.correct).length) / mine.length), n: mine.length } : null];
  }));
}

// Yanlış listesi: bir soruyu EN SON cevapladığında yanlış yaptıysan listede kalır; doğru yapınca çıkar.
export function wrongIds(attempts, bank) {
  const exists = new Set(bank.map((q) => q.id));
  const last = new Map();
  for (const a of [...attempts].sort((x, y) => x.date - y.date)) {
    for (const i of a.items) if (i.picked !== null) last.set(i.qid, i.correct);
  }
  return [...last].filter(([id, ok]) => !ok && exists.has(id)).map(([id]) => id);
}

// ---------- Konu takibi ----------
export const STUDY_STATUS = [
  { value: "", label: "Başlamadım" },
  { value: "calisiyor", label: "Çalışıyorum" },
  { value: "calistim", label: "Çalıştım" },
  { value: "tekrar", label: "Tekrar etmeliyim" },
];

export function sanitizeProgress(obj) {
  const out = {};
  if (!obj || typeof obj !== "object") return out;
  for (const a of EKYS_AREAS) {
    const p = obj[a.id];
    if (!p || typeof p !== "object") continue;
    out[a.id] = {
      status: STUDY_STATUS.some((s) => s.value === p.status) ? p.status : "",
      note: typeof p.note === "string" ? p.note : "",
    };
  }
  return out;
}

// Haftalık plan: sınava kalan hafta ve haftalık saat, alan ağırlıklarına göre bölünür.
export function weeklyPlan({ examDate, hoursPerWeek, today = new Date() }) {
  const hours = Number(hoursPerWeek);
  const exam = examDate ? new Date(examDate + "T00:00:00") : null;
  if (!exam || Number.isNaN(exam.getTime()) || !(hours > 0)) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const days = Math.round((exam - start) / 86400000);
  if (days <= 0) return { days, weeks: 0, rows: [] };
  const weeks = Math.max(1, Math.ceil(days / 7));
  const rows = EKYS_AREAS.map((a) => {
    const perWeek = Math.round(((hours * a.pct) / 100) * 2) / 2; // yarım saate yuvarla
    return { ...a, perWeek, total: Math.round(perWeek * weeks * 10) / 10 };
  });
  return { days, weeks, rows };
}

export function formatDuration(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
