// api/ai.js — Vercel'de /api/ai adresinde çalışan sunucu fonksiyonu (Aşama 7).
// Asıl iş server/ai.js'te; bu dosya sadece onu Vercel'e bağlar.
// Vercel ayarlarında (Environment Variables) şu iki değişken tanımlı olmalı:
//   ANTHROPIC_API_KEY  yapay zekâ anahtarı
//   APP_PASSWORD       yapay zekâyı kullanmak için şifre (yoksa yapay zekâ kapalı kalır)
import { handleAI } from "../server/ai.js";

export default function handler(req, res) {
  return handleAI(req, res, {
    apiKey: process.env.ANTHROPIC_API_KEY,
    password: process.env.APP_PASSWORD,
    requirePassword: true, // internette şifresiz çalışmasın
  });
}
