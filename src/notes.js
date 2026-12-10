// notes.js — Kayıtlı içeriklerin "beyni" (Aşama 2).
// Buradaki fonksiyonlar ekranla ilgilenmez; sadece listeyi değiştirir.
// Böylece ekrandan bağımsız olarak kolayca test edilebilirler.
// Önemli kural: Listeyi asla doğrudan değiştirmeyiz, her seferinde YENİ bir liste döndürürüz.
// React, değişikliği ancak böyle fark eder.

export const NOTE_TYPES = [
  { id: "plan", label: "Ders planı" },
  { id: "soru", label: "Soru" },
  { id: "sinav", label: "Sınav kâğıdı" },
  { id: "etkinlik", label: "Çalışma kâğıdı / etkinlik" },
  { id: "rubrik", label: "Rubrik / değerlendirme" },
  { id: "veli", label: "Veli mesajı" },
  { id: "idari", label: "İdari yazı" },
  { id: "ekys", label: "EKYS notu" },
  { id: "diger", label: "Diğer" },
];

export function typeLabel(id) {
  return (NOTE_TYPES.find((t) => t.id === id) || NOTE_TYPES[NOTE_TYPES.length - 1]).label;
}

// Benzersiz kimlik: zaman + rastgele parça.
function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Yeni not ekler, en yenisi en üstte olur.
// data: formdan gelen yapılı bilgi (ör. sorunun seçenekleri ve cevabı). Sınav kâğıdı bunu kullanır.
export function addNote(notes, { title, type, body, data }, now = Date.now()) {
  const note = { id: newId(), title: title.trim(), type, body, created: now, updated: now };
  if (data) note.data = data;
  return [note, ...notes];
}

// Var olan notu günceller ve listenin en üstüne taşır.
// Metin elle değiştirilirse formdan gelen yapılı bilgi artık metne uymaz, o yüzden silinir.
export function updateNote(notes, id, changes, now = Date.now()) {
  const old = notes.find((n) => n.id === id);
  if (!old) return notes;
  const fresh = { ...old, ...changes, title: (changes.title ?? old.title).trim(), updated: now };
  if (changes.body !== undefined && changes.body !== old.body) delete fresh.data;
  return [fresh, ...notes.filter((n) => n.id !== id)];
}

export function deleteNote(notes, id) {
  return notes.filter((n) => n.id !== id);
}

// Arama (başlık ve metinde) ve türe göre süzme. Türkçe büyük/küçük harfe duyarsız.
export function filterNotes(notes, { query = "", type = "all" } = {}) {
  const q = query.trim().toLocaleLowerCase("tr-TR");
  return notes.filter((n) =>
    (type === "all" || n.type === type) &&
    (!q || (n.title + " " + n.body).toLocaleLowerCase("tr-TR").includes(q))
  );
}

// KVKK yardımcısı: metinde kişisel veri olabilecek kalıpları arar.
// Kesin değildir; sadece öğretmeni uyarmak içindir.
export function privacyWarnings(text) {
  const w = [];
  if (/(^|\D)\d{11}(\D|$)/.test(text)) w.push("11 haneli bir sayı var: T.C. kimlik numarası olabilir.");
  if (/(^|\D)0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}(\D|$)/.test(text)) w.push("Bir cep telefonu numarası olabilir.");
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) w.push("Bir e-posta adresi var.");
  if (/(öğrenci\s*no|okul\s*no|numaras[ıi])\s*[:=]?\s*\d+/i.test(text)) w.push("Öğrenci numarası olabilir.");
  return w;
}

// Eski ya da bozuk kayıtları güvenle okur (ör. elle değiştirilmiş localStorage).
export function sanitize(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((n) => n && typeof n.id === "string" && typeof n.title === "string")
    .map((n) => ({ body: "", type: "diger", created: 0, updated: 0, ...n }));
}
