// export.js — Aşama 6: içerikleri PDF (yazdır) ve Word (.docx) olarak dışa aktarma.
// Kayıtlar düz metindir. Önce metin "bloklara" ayrılır (başlık, madde, paragraf, sayfa sonu);
// hem yazdırma hem Word aynı blokları kullanır, böylece ikisi aynı görünür.
// Her şey tarayıcıda olur; hiçbir dosya bir sunucuya gönderilmez.

const FONT = "Times New Roman";

function isHeading(line) {
  const t = line.trim();
  if (t.length < 2 || t.length > 120 || !/\p{L}/u.test(t)) return false;
  if (/^[A-E]\)/.test(t)) return false; // "A) ..." seçenekleri başlık değildir
  return t === t.toLocaleUpperCase("tr-TR");
}

// Düz metni bloklara çevirir.
// { type: "title" | "heading" | "para" | "bullet" | "blank" | "pagebreak", text, indent }
export function toBlocks(text) {
  const blocks = [];
  let sawBody = false; // belgenin en üstündeki büyük harfli satırlar (okul adı, sınav adı) ortalı başlık olur
  for (const raw of String(text || "").replace(/\r/g, "").split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const trimmed = line.trim();
    if (!trimmed) { blocks.push({ type: "blank" }); continue; }
    // "──── CEVAP ANAHTARI ────" gibi satırlar: yeni sayfada başlasın (öğrenci kâğıdıyla basılmasın).
    if (/CEVAP ANAHTARI/.test(trimmed)) {
      blocks.push({ type: "pagebreak" });
      blocks.push({ type: "heading", text: trimmed.replace(/[─—-]{2,}/g, "").trim() });
      sawBody = true;
      continue;
    }
    const indent = Math.min(8, Math.floor((line.length - line.trimStart().length) / 2));
    if (!sawBody && isHeading(trimmed)) { blocks.push({ type: "title", text: trimmed }); continue; }
    if (/^[-•]\s+/.test(trimmed)) blocks.push({ type: "bullet", text: trimmed.replace(/^[-•]\s+/, ""), indent });
    else if (isHeading(trimmed)) blocks.push({ type: "heading", text: trimmed });
    else blocks.push({ type: "para", text: trimmed, indent });
    sawBody = true;
  }
  // Baştaki/sondaki ve art arda gelen boş satırları sadeleştir.
  const out = [];
  for (const b of blocks) {
    const prev = out.at(-1);
    if (b.type === "blank" && (!prev || prev.type === "blank" || prev.type === "pagebreak")) continue;
    out.push(b);
  }
  while (out.at(-1)?.type === "blank") out.pop();
  return out;
}

// Dosya adı: Türkçe harfler kalır, Windows'un kabul etmediği işaretler çıkar.
export function fileName(title, ext) {
  const base = String(title || "belge").replace(/[\\/:*?"<>|\n\r\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "belge";
  return `${base}.${ext}`;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function toHtml(title, text) {
  const body = toBlocks(text).map((b) => {
    const pad = b.indent ? ` style="margin-left:${b.indent * 0.6}cm"` : "";
    switch (b.type) {
      case "title": return `<h1>${esc(b.text)}</h1>`;
      case "heading": return `<h2>${esc(b.text)}</h2>`;
      case "bullet": return `<p class="bullet"${pad}>• ${esc(b.text)}</p>`;
      case "blank": return `<p class="blank">&nbsp;</p>`;
      case "pagebreak": return `<div class="pagebreak"></div>`;
      default: return `<p${pad}>${esc(b.text)}</p>`;
    }
  }).join("\n");
  return `<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
@page{size:A4;margin:2cm}
body{font:12pt/1.4 "${FONT}",serif;color:#000;margin:0}
h1{font-size:14pt;text-align:center;margin:0 0 8pt}
h2{font-size:12pt;margin:10pt 0 4pt}
p{margin:0 0 3pt;white-space:pre-wrap}
p.blank{margin:0;line-height:1}
.bullet{padding-left:.5cm;text-indent:-.35cm}
.pagebreak{break-before:page;page-break-before:always}
h1,h2{break-after:avoid}
</style></head><body>${body}</body></html>`;
}

// PDF: görünmez bir çerçevede belgeyi açar ve tarayıcının yazdırma penceresini gösterir.
// Orada "Hedef: PDF olarak kaydet" seçilirse PDF dosyası iner.
export function printDocument(title, text, onError) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  doc.open();
  doc.write(toHtml(title, text));
  doc.close();
  // Bazı tarayıcılar PDF dosya adını ana sayfanın başlığından alır.
  const oldTitle = document.title;
  document.title = fileName(title, "pdf").replace(/\.pdf$/, "");
  const cleanup = () => { document.title = oldTitle; setTimeout(() => frame.remove(), 500); };
  frame.contentWindow.addEventListener("afterprint", cleanup, { once: true });
  setTimeout(() => {
    try { frame.contentWindow.focus(); frame.contentWindow.print(); }
    catch { cleanup(); onError?.("Yazdırma penceresi açılamadı. Metni kopyalayıp başka bir yerden yazdırabilirsin."); }
  }, 50);
  // afterprint gelmezse (bazı tarayıcılar) başlığı yine de geri al.
  setTimeout(() => { document.title = oldTitle; }, 60_000);
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Word: gerçek bir .docx dosyası üretir. "docx" kütüphanesi sadece ilk kullanımda yüklenir.
export async function buildDocx(title, text) {
  const { Document, Packer, Paragraph, TextRun, AlignmentType } = await import("docx");
  const cm = (n) => Math.round(n * 567); // 1 cm = 567 twip
  const children = [];
  let breakNext = false;
  for (const b of toBlocks(text)) {
    if (b.type === "pagebreak") { breakNext = true; continue; }
    const common = { pageBreakBefore: breakNext || undefined, spacing: { after: 60 } };
    breakNext = false;
    if (b.type === "blank") children.push(new Paragraph({ ...common, children: [] }));
    else if (b.type === "title") {
      children.push(new Paragraph({ ...common, alignment: AlignmentType.CENTER, keepNext: true, spacing: { after: 160 },
        children: [new TextRun({ text: b.text, bold: true, size: 28 })] }));
    } else if (b.type === "heading") {
      children.push(new Paragraph({ ...common, keepNext: true, spacing: { before: 200, after: 80 },
        children: [new TextRun({ text: b.text, bold: true })] }));
    } else if (b.type === "bullet") {
      children.push(new Paragraph({ ...common, indent: { left: cm(0.6 + (b.indent || 0) * 0.6), hanging: cm(0.4) },
        children: [new TextRun({ text: "•\t" + b.text })] }));
    } else {
      children.push(new Paragraph({ ...common, indent: b.indent ? { left: cm(b.indent * 0.6) } : undefined,
        children: [new TextRun({ text: b.text })] }));
    }
  }
  const doc = new Document({
    title,
    creator: "Öğretmen Asistanı",
    styles: { default: { document: { run: { font: FONT, size: 24 } } } },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: cm(2), bottom: cm(2), left: cm(2), right: cm(2) } } },
      children,
    }],
  });
  return Packer.toBlob(doc);
}

export async function downloadDocx(title, text) {
  download(await buildDocx(title, text), fileName(title, "docx"));
}
