// server/ai.js — Aşama 4: güvenli yapay zekâ bağlantısı (sunucu tarafı).
// Bu dosya TARAYICIDA ÇALIŞMAZ; bilgisayarındaki Node.js sunucusunda çalışır.
// API anahtarı sadece burada kullanılır ve tarayıcıya hiç gönderilmez.
//
// Tarayıcı POST /api/ai adresine { mode, messages } gönderir. Bu dosya:
//   1. isteği kontrol eder (mod, mesaj sayısı, uzunluk, kişisel veri),
//   2. sistem talimatını KENDİSİ ekler (tarayıcı talimatı değiştiremez),
//   3. Claude'dan gelen cevabı parça parça (akış) tarayıcıya iletir.
import Anthropic from "@anthropic-ai/sdk";
import { betaJSONSchemaOutputFormat } from "@anthropic-ai/sdk/helpers/beta/json-schema";
import { createHash, timingSafeEqual } from "node:crypto";
import { privacyWarnings } from "../src/notes.js";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGES = 40;          // bir sohbette gönderilecek en fazla mesaj
const MAX_CHARS = 60_000;         // tüm mesajların toplam uzunluğu
const MAX_BODY_BYTES = 300_000;   // ham istek boyutu

const BASE_RULES = `Sen "Öğretmen Asistanı" adlı bir yapay zekâ asistanısın. Kullanıcı, Türkiye'de bir Mesleki Eğitim Merkezinde (MESEM) 12. sınıflara kuaförlük dersleri veren, aynı zamanda müdür yardımcılığı yapan ve EKYS'ye (Eğitim Kurumu Yöneticiliği Sınavı) hazırlanan bir öğretmendir.

Nasıl yazacaksın:
- Türkçe, sade ve doğrudan yaz. İstenen işi yap; gereksiz giriş ve kapanış cümleleri ekleme.
- Düz metin yaz. Markdown işaretleri (**, ##, tablo) kullanma; ekranda olduğu gibi görünür. Liste için "-" ya da "1." kullan.

Doğruluk kuralları (çok önemli):
- MEB öğretim programı kazanım kodları ve metinleri, yönetmelik ya da kanun madde numaraları, resmî tarihler, sınavların soru sayısı ve süresi gibi doğrulanması gereken bilgileri uydurma. Emin olmadığın her bilgiyi [KONTROL ET: ...] şeklinde işaretle; öğretmen bunu resmî kaynaktan doğrulayacak.
- Bilmediğin bir şeyi biliyormuş gibi yazma. "Emin değilim" demek doğru bir cevaptır.
- Kuaförlük uygulamalarında kimyasal ürün, ısı ve kesici aletlerle ilgili güvenlik uyarılarını atlama.

Kişisel veriler (KVKK):
- Öğrencilerin adını, numarasını, T.C. kimlik numarasını, notlarını, sağlık ya da aile bilgilerini isteme ve üretme. Gerekirse [Öğrenci adı] gibi yer tutucu kullan.`;

// Her mod için sistem talimatı. Tarayıcı sadece mod adını seçebilir.
const MODES = {
  chat: BASE_RULES,
  draft: BASE_RULES + `

Görev: Öğretmen bir form şablonunda belge hazırlıyor ve senden taslak istiyor. Mesajda formun şu anki hali ve öğretmenin isteği var.
- Formdaki bilgileri temel al ve onlara sadık kal. Formda olmayan resmî bilgiyi (kazanım, madde numarası, tarih) ekleme; yerine [doldur: ...] ya da [KONTROL ET: ...] bırak.
- Sonucu doğrudan kullanılabilecek tam metin olarak yaz; metnin dışına açıklama ya da yorum ekleme.`,
  level: BASE_RULES + `

Görev: Öğretmenin verdiği metni ya da etkinliği istenen öğrenme seviyelerine göre uyarla.
- Bilgiyi değiştirme ve yeni olgu ekleme; sadece dili, uzunluğu, adım sayısını, örnekleri ve desteğin miktarını seviyeye göre ayarla.
- Temel: kısa cümleler, günlük kelimeler, adım adım yönerge, bol örnek. Orta: asıl metne yakın, terimler kısaca açıklanmış. İleri: terimler korunur, bir düşünme ya da uygulama sorusu eklenebilir.
- Her seviyeyi büyük harfli başlıkla ayır (TEMEL SEVİYE, ORTA SEVİYE, İLERİ SEVİYE) ve sadece istenen seviyeleri yaz.`,
};

// Aşama 5: cevabı düz metin değil, belirli bir JSON biçiminde isteyen modlar.
const MAX_AI_QUESTIONS = 10;
const QUESTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["questions"],
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["question", "options", "answer_index", "explanation", "check", "confidence"],
        properties: {
          question: { type: "string" },
          options: { type: "array", items: { type: "string" } },
          answer_index: { type: "integer" },
          explanation: { type: "string" },
          check: { type: "string" },
          confidence: { type: "string", enum: ["yüksek", "orta", "düşük"] },
        },
      },
    },
  },
};

const SCHEMA_MODES = {
  "ekys-questions": {
    system: BASE_RULES + `

Görev: Öğretmen EKYS'ye hazırlanıyor ve bir konu alanında alıştırma sorusu istiyor. Bunlar gerçek sınav sorusu değil; öğretmen her soruyu kontrol edip doğrulayacak.
- Her soru 4 seçenekli olsun ve tek bir doğru cevabı olsun (answer_index 0'dan başlar). Çeldiriciler makul ama kesin olarak yanlış olsun.
- Doğruluğundan emin olmadığın bilgiyle soru yazma. Çok emin değilsen kanun ya da yönetmelik madde numarası, kesin tarih veya sayı gerektiren sorulardan kaçın.
- explanation: doğru cevabın neden doğru olduğunu 1-2 cümleyle açıkla.
- check: öğretmenin bu soruyu doğrulamak için neye bakması gerektiğini yaz (ör. ilgili kanun ya da resmî belge). Kaynak uydurma; belgenin tam adını bilmiyorsan genel olarak tarif et.
- confidence: bu sorunun doğruluğundan ne kadar emin olduğun.
- İstenen sayıdan fazla soru yazma (en fazla ${MAX_AI_QUESTIONS}).`,
    schema: QUESTION_SCHEMA,
    // Modelin döndürdüğünü bir kez daha kontrol et: bozuk soru öğretmene gitmesin.
    clean(out) {
      const list = Array.isArray(out?.questions) ? out.questions : [];
      return {
        questions: list.slice(0, MAX_AI_QUESTIONS).map((q) => ({
          question: String(q.question || "").trim(),
          options: (Array.isArray(q.options) ? q.options : []).map((o) => String(o || "").trim()),
          answer: q.answer_index,
          explanation: String(q.explanation || "").trim(),
          check: String(q.check || "").trim(),
          confidence: q.confidence,
        })).filter((q) => q.question && q.options.length >= 2 && q.options.length <= 5 && q.options.every(Boolean)
          && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length),
      };
    },
  },
};

class HttpError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

let cached = { key: undefined, client: null };
function getClient(apiKey) {
  if (cached.client && cached.key === apiKey) return cached.client;
  // Anahtar yoksa SDK ortam değişkenlerine ve "ant auth login" girişine bakar.
  cached = { key: apiKey, client: new Anthropic(apiKey ? { apiKey } : undefined) };
  return cached.client;
}

async function readJson(req) {
  // Vercel gövdeyi kendisi okuyup req.body'ye koyabilir; Vite'ta req.body yoktur, akıştan okunur.
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "object" && !Buffer.isBuffer(req.body)) return req.body;
    try { return JSON.parse(String(req.body)); }
    catch { throw new HttpError(400, "bad-request", "İstek okunamadı."); }
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "too-big", "İstek çok büyük. Metni kısaltıp tekrar dene.");
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw new HttpError(400, "bad-request", "İstek okunamadı."); }
}

function validate(body) {
  const { mode, messages } = body || {};
  if (!Object.hasOwn(MODES, mode) && !Object.hasOwn(SCHEMA_MODES, mode)) throw new HttpError(400, "bad-request", "Bilinmeyen istek türü.");
  if (Object.hasOwn(SCHEMA_MODES, mode) && messages?.length !== 1) throw new HttpError(400, "bad-request", "Bu istek tek mesaj olmalı.");
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    throw new HttpError(400, "bad-request", `Sohbet en fazla ${MAX_MESSAGES} mesaj olabilir. Yeni sohbet başlat.`);
  }
  let total = 0;
  const clean = messages.map((m, i) => {
    const role = m?.role;
    const content = typeof m?.content === "string" ? m.content : "";
    if ((role !== "user" && role !== "assistant") || !content.trim()) {
      throw new HttpError(400, "bad-request", "Mesaj biçimi geçersiz.");
    }
    if (role === (i % 2 === 0 ? "assistant" : "user")) throw new HttpError(400, "bad-request", "Mesaj sırası geçersiz.");
    total += content.length;
    return { role, content };
  });
  if (clean.at(-1).role !== "user") throw new HttpError(400, "bad-request", "Son mesaj senin olmalı.");
  if (total > MAX_CHARS) throw new HttpError(413, "too-big", "Metin çok uzun. Kısaltıp ya da yeni sohbet başlatıp tekrar dene.");
  // Tarayıcı da kontrol ediyor; burada ikinci kez bakıyoruz ki kişisel veri hiçbir yoldan gitmesin.
  const warnings = privacyWarnings(clean.filter((m) => m.role === "user").map((m) => m.content).join("\n"));
  if (warnings.length) throw new HttpError(422, "privacy", "Kişisel veri olabilir, gönderilmedi: " + warnings.join(" "));
  return { mode, messages: clean };
}

function errorInfo(err) {
  if (err instanceof HttpError) return { code: err.code, message: err.message };
  if (err instanceof Anthropic.CredentialsError || err instanceof Anthropic.AuthenticationError) {
    return { code: "no-key", message: "Yapay zekâ anahtarı tanımlı değil ya da geçersiz. Kurulum adımları için KURULUM.md dosyasına bak." };
  }
  if (err instanceof Anthropic.PermissionDeniedError) return { code: "denied", message: "Bu anahtarın bu modeli kullanma izni yok." };
  if (err instanceof Anthropic.RateLimitError) return { code: "rate", message: "Çok sık istek gönderildi. Biraz bekleyip tekrar dene." };
  if (err instanceof Anthropic.BadRequestError) return { code: "bad-request", message: "İstek kabul edilmedi: " + err.message };
  if (err instanceof Anthropic.APIConnectionError) return { code: "network", message: "Yapay zekâ servisine ulaşılamadı. İnternet bağlantını kontrol et." };
  if (err instanceof Anthropic.APIError) return { code: "api", message: `Yapay zekâ servisi hata verdi (${err.status ?? "?"}). Biraz sonra tekrar dene.` };
  return { code: "server", message: "Sunucuda beklenmeyen bir hata oldu." };
}

function sendJson(res, status, data) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}

// Şifre karşılaştırması: süre farkından şifre tahmin edilemesin diye sabit sürede karşılaştırılır.
const digest = (s) => createHash("sha256").update(String(s)).digest();
function passwordMatches(given, expected) {
  return Boolean(given) && timingSafeEqual(digest(given), digest(expected));
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

// Vite (npm run dev) ve Vercel (api/ai.js) bu fonksiyonu /api/ai adresine bağlar.
//   password: APP_PASSWORD. Tanımlıysa her istekte "X-App-Password" başlığı bu şifreyle aynı olmalı.
//   requirePassword: true ise (internette) şifre tanımlı değilken yapay zekâ tamamen kapalı kalır.
export async function handleAI(req, res, { apiKey, password, requirePassword = false } = {}) {
  // Başka bir web sitesi bu sunucuya istek gönderip kotanı harcayamasın.
  const origin = req.headers.origin;
  if (origin) {
    let sameHost = false;
    try { sameHost = new URL(origin).host === req.headers.host; } catch { /* geçersiz origin */ }
    if (!sameHost) return sendJson(res, 403, { code: "forbidden", message: "İzin verilmeyen kaynak." });
  }

  // Tarayıcı şifreyi encodeURIComponent ile gönderir (Türkçe harfler başlıkta sorun çıkarmasın).
  let given = req.headers["x-app-password"] || "";
  try { given = decodeURIComponent(given); } catch { given = ""; }
  const passwordOk = !password || passwordMatches(given, password);

  if (req.method === "GET") {
    if (password && given && !passwordOk) await pause(800);
    return sendJson(res, 200, {
      model: MODEL,
      configured: Boolean(apiKey || process.env.ANTHROPIC_AUTH_TOKEN),
      passwordRequired: Boolean(password) || requirePassword,
      passwordOk: passwordOk && !(requirePassword && !password),
    });
  }

  if (requirePassword && !password) {
    return sendJson(res, 503, { code: "no-password", message: "Sunucuda APP_PASSWORD tanımlı değil; güvenlik için yapay zekâ kapalı. Vercel ayarlarından ekle." });
  }
  if (!passwordOk) {
    await pause(800); // tahmin denemelerini yavaşlat
    return sendJson(res, 401, { code: "password", message: "Yapay zekâ şifresi yanlış ya da girilmedi. Profilim sayfasından şifreyi gir." });
  }
  if (req.method !== "POST") return sendJson(res, 405, { code: "method", message: "Sadece POST." });
  if (!String(req.headers["content-type"] || "").includes("application/json")) {
    return sendJson(res, 415, { code: "bad-request", message: "JSON bekleniyordu." });
  }

  let input;
  try { input = validate(await readJson(req)); }
  catch (err) { const e = errorInfo(err); return sendJson(res, err.status || 400, e); }

  // Cevabı Server-Sent Events olarak parça parça gönder.
  res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive" });
  const send = (data) => { if (!res.writableEnded) res.write(`data: ${JSON.stringify(data)}\n\n`); };

  let stream;
  const aborter = new AbortController();
  // Kullanıcı "Durdur"a basar ya da sayfayı kapatırsa Claude isteğini de durdur.
  res.on("close", () => { if (!res.writableFinished) { stream?.abort(); aborter.abort(); } });

  try {
    const schemaMode = SCHEMA_MODES[input.mode];
    if (schemaMode) {
      // Yapılı cevap: akış yok, cevap bitince tek parça JSON olarak gönderilir.
      const msg = await getClient(apiKey).beta.messages.parse({
        model: MODEL,
        max_tokens: 16000,
        output_config: { effort: "medium", format: betaJSONSchemaOutputFormat(schemaMode.schema) },
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: schemaMode.system,
        messages: input.messages,
      }, { signal: aborter.signal });
      if (msg.stop_reason !== "refusal") {
        if (!msg.parsed_output) throw new HttpError(502, "api", "Yapay zekânın cevabı okunamadı. Tekrar dene.");
        send({ type: "json", data: schemaMode.clean(msg.parsed_output) });
      }
      send({ type: "done", stopReason: msg.stop_reason });
      return res.end();
    }

    stream = getClient(apiKey).beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      output_config: { effort: "medium" },
      // Güvenlik sınıflandırıcısı bir isteği reddederse sunucu uygun bir modelle tekrar dener.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: MODES[input.mode],
      messages: input.messages,
    });
    stream.on("text", (text) => send({ type: "text", text }));
    const final = await stream.finalMessage();
    send({ type: "done", stopReason: final.stop_reason });
  } catch (err) {
    if (res.writableEnded || res.destroyed) return; // kullanıcı zaten ayrıldı
    console.error("[ogretmen-asistani] yapay zekâ isteği başarısız:", err?.message || err);
    send({ type: "error", ...errorInfo(err) });
  }
  res.end();
}
