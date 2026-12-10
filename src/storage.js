// storage.js — Tarayıcının küçük hafızası (localStorage) için güvenli yardımcılar.
// Veriler SADECE bu cihazdaki tarayıcıda kalır, hiçbir sunucuya gitmez.
// Bazı ortamlarda localStorage kapalı olabilir; o yüzden try/catch kullanıyoruz.

import { useState, useCallback } from "react";

const PREFIX = "meryem-ai:";

export function load(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// ---------- Yedekleme (Aşama 7) ----------
// Bütün kayıtları tek bir dosyaya alır; başka bir tarayıcıda ya da internetteki sürümde geri yüklenir.
const BACKUP_APP = "ogretmen-asistani";
const NOT_IN_BACKUP = new Set(["ai-password"]); // şifre yedek dosyasına girmez
const KEY_OK = /^[\w:-]{1,80}$/;

export function exportAll() {
  const data = {};
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const full = window.localStorage.key(i);
      if (!full?.startsWith(PREFIX)) continue;
      const key = full.slice(PREFIX.length);
      if (NOT_IN_BACKUP.has(key) || !KEY_OK.test(key)) continue;
      try { data[key] = JSON.parse(window.localStorage.getItem(full)); } catch { /* bozuk kayıt atlanır */ }
    }
  } catch { /* localStorage kapalı */ }
  return { app: BACKUP_APP, version: 1, created: new Date().toISOString(), data };
}

// Yedek dosyasının metnini kontrol eder. { ok, backup, keys } ya da { ok: false, error }
export function parseBackup(text) {
  let obj;
  try { obj = JSON.parse(text); } catch { return { ok: false, error: "Dosya okunamadı. Doğru yedek dosyasını seçtiğinden emin ol." }; }
  if (!obj || obj.app !== BACKUP_APP || typeof obj.data !== "object" || obj.data === null || Array.isArray(obj.data)) {
    return { ok: false, error: "Bu dosya Öğretmen Asistanı yedeği değil." };
  }
  const keys = Object.keys(obj.data).filter((k) => KEY_OK.test(k) && !NOT_IN_BACKUP.has(k));
  if (!keys.length) return { ok: false, error: "Yedek dosyası boş." };
  return { ok: true, backup: obj, keys };
}

// Yedekteki kayıtları bu tarayıcıya yazar (aynı adlı kayıtların üzerine yazar).
export function importAll(backup) {
  let ok = true;
  for (const [key, value] of Object.entries(backup.data)) {
    if (!KEY_OK.test(key) || NOT_IN_BACKUP.has(key)) continue;
    ok = save(key, value) && ok;
  }
  return ok;
}

// useState gibi çalışır ama değer her değiştiğinde tarayıcı hafızasına da yazılır.
// clean: bozuk ya da eski kayıtları düzelten fonksiyon. ok: son kayıt başarılı mı?
export function useStored(key, fallback, clean = (x) => x) {
  const [state, setState] = useState(() => ({ value: clean(load(key, fallback)), ok: true }));
  // Yeni değer hesaplandığı anda kaydedilir. (Aynı değeri iki kez yazmak zararsızdır.)
  const set = useCallback((next) => {
    setState((s) => {
      const value = typeof next === "function" ? next(s.value) : next;
      return { value, ok: save(key, value) };
    });
  }, [key]);
  return [state.value, set, state.ok];
}
