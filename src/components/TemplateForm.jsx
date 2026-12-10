// TemplateForm.jsx — Aşama 3: bir şablonun formu ve canlı önizlemesi.
// Alanları templates.js'teki tanımdan çizer. Yazdıkların bu cihazda taslak olarak saklanır;
// "Kaydet" ile sonuç "Kayıtlı içerikler"e eklenir.
import { useState, useEffect } from "react";
import { privacyWarnings } from "../notes.js";
import { load, save } from "../storage.js";
import { questionBank } from "../templates.js";
import AiDraft from "./AiDraft.jsx";
import ExportButtons from "./ExportButtons.jsx";

const isEmpty = (x) => (Array.isArray(x) ? x.length === 0 : !String(x ?? "").trim());
const resolve = (x, values) => (typeof x === "function" ? x(values) : x);

function initialValues(template, ctx) {
  const values = {};
  for (const f of template.fields) {
    const d = typeof f.default === "function" ? f.default(ctx) : f.default;
    values[f.id] = d ?? (f.type === "questions" ? [] : "");
  }
  return values;
}

// Sınav kâğıdı için: soru bankasından seçim listesi.
function QuestionPicker({ value, notes, onChange, onNavigate }) {
  const [topic, setTopic] = useState("all");
  const bank = questionBank(notes);
  const picked = Array.isArray(value) ? value.filter((id) => bank.some((n) => n.id === id)) : [];

  if (!bank.length) {
    return (
      <p className="notice">
        Soru bankan boş. Önce{" "}
        <button type="button" className="link-btn" onClick={() => onNavigate("soru")}>Soru hazırlama</button>{" "}
        sayfasından soru kaydet.
      </p>
    );
  }

  const topics = [...new Set(bank.map((n) => n.data.konu || "Konusuz"))];
  const shown = bank.filter((n) => topic === "all" || (n.data.konu || "Konusuz") === topic);
  const toggle = (id) => onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);

  return (
    <div className="qpick">
      <div className="qpick-bar">
        <select aria-label="Konuya göre süz" value={topic} onChange={(e) => setTopic(e.target.value)}>
          <option value="all">Tüm konular ({bank.length})</option>
          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <button type="button" className="btn"
          onClick={() => onChange([...picked, ...shown.map((n) => n.id).filter((id) => !picked.includes(id))])}>
          Hepsini seç
        </button>
        {picked.length > 0 && <button type="button" className="btn" onClick={() => onChange([])}>Seçimi temizle</button>}
      </div>
      <p className="muted small">{picked.length} soru seçildi. Sorular seçtiğin sırayla dizilir.</p>
      <ul>
        {shown.map((n) => {
          const order = picked.indexOf(n.id);
          return (
            <li key={n.id}>
              <label className="qpick-item">
                <input type="checkbox" checked={order >= 0} onChange={() => toggle(n.id)} />
                <span>
                  {order >= 0 && <b className="qpick-n">{order + 1}.</b>}
                  <span className="badge badge-muted">{n.data.konu || "Konusuz"}</span> {n.data.soru}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Field({ f, values, set, ctx }) {
  const id = "f-" + f.id;
  const hintId = f.hint ? id + "-hint" : undefined;
  const label = (
    <span>{f.label}{f.required && <span className="req" aria-hidden="true"> *</span>}</span>
  );
  const hint = f.hint && <small className="hint" id={hintId}>{f.hint}</small>;

  if (f.type === "questions") {
    return (
      <fieldset className="qfield">
        <legend>{label}</legend>
        {hint}
        <QuestionPicker value={values[f.id]} notes={ctx.notes} onNavigate={ctx.onNavigate}
          onChange={(v) => set(f.id, v)} />
      </fieldset>
    );
  }

  const common = {
    id,
    value: values[f.id] ?? "",
    onChange: (e) => set(f.id, e.target.value),
    "aria-describedby": hintId,
    "aria-required": f.required || undefined,
  };
  const placeholder = resolve(f.placeholder, values);
  let control;
  if (f.type === "textarea") control = <textarea rows={f.rows || 3} placeholder={placeholder} {...common} />;
  else if (f.type === "select") {
    control = (
      <select {...common}>
        {resolve(f.options, values).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  } else control = <input type={f.type || "text"} placeholder={placeholder} {...common} />;

  return <label htmlFor={id}>{label}{control}{hint}</label>;
}

export default function TemplateForm({ feature, template, notes, profile, onSave, onNavigate }) {
  const ctx = { notes, profile, onNavigate };
  const storeKey = "form:" + feature.id;
  const formId = "tpl-" + feature.id;
  const [values, setValues] = useState(() => ({ ...initialValues(template, ctx), ...load(storeKey, {}) }));
  const [status, setStatus] = useState(null); // "saved" | "copied" | "copy-failed"
  const [askClear, setAskClear] = useState(false);

  // Yarım kalan form kaybolmasın: her değişiklikte bu cihazda taslak olarak sakla.
  useEffect(() => { save(storeKey, values); }, [storeKey, values]);

  const visible = template.fields.filter((f) => !f.showIf || f.showIf(values));
  const missing = visible.filter((f) => f.required && isEmpty(values[f.id]));
  const error = missing.length ? null : template.validate?.(values, ctx) || null;
  const output = template.build(values, ctx);
  const warnings = privacyWarnings(output);
  const canSave = missing.length === 0 && !error;

  function set(id, value) {
    setValues((v) => ({ ...v, [id]: value }));
    setStatus(null);
  }

  function submit(e) {
    e.preventDefault();
    if (!canSave) return;
    onSave({
      type: feature.id,
      title: template.title(values, ctx),
      body: output,
      ...(template.data ? { data: template.data(values, ctx) } : {}),
    });
    if (template.keepAfterSave) {
      const fresh = initialValues(template, ctx);
      for (const k of template.keepAfterSave) fresh[k] = values[k];
      setValues(fresh);
    }
    setStatus("saved");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      setStatus("copied");
    } catch {
      setStatus("copy-failed");
    }
  }

  function clear() {
    setValues(initialValues(template, ctx));
    setAskClear(false);
    setStatus(null);
  }

  return (
    <>
    <div className="tpl">
      <form id={formId} className="panel form" onSubmit={submit} noValidate>
        <h3>Formu doldur</h3>
        {template.intro && <p className="muted small">{template.intro}</p>}
        <p className="muted small"><span className="req">*</span> zorunlu alan</p>
        {visible.map((f) => <Field key={f.id} f={f} values={values} set={set} ctx={ctx} />)}
      </form>

      <section className="panel tpl-preview" aria-labelledby={formId + "-preview"}>
        <h3 id={formId + "-preview"}>Önizleme</h3>
        <pre className="preview">{output}</pre>

        {template.counter?.(values) && (
          <p className="muted small">
            {output.length} karakter. Tek SMS en fazla 160 karakterdir; ş, ğ, ı gibi harfler
            operatöre göre bu sınırı 70'e düşürebilir.
          </p>
        )}
        {warnings.length > 0 && (
          <div className="notice" role="alert">
            <b>Kişisel veri olabilir:</b>
            <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          </div>
        )}
        {missing.length > 0 && (
          <p className="muted small">Kaydetmek için doldur: {missing.map((f) => f.label).join(", ")}.</p>
        )}
        {error && <p className="warn-text">{error}</p>}

        <div className="form-bar">
          <button className="btn btn-primary" type="submit" form={formId} disabled={!canSave}>
            Kayıtlı içeriklere kaydet
          </button>
          <button className="btn" type="button" onClick={copy}>Kopyala</button>
          <ExportButtons title={template.title(values, ctx)} text={output} />
          {askClear ? (
            <>
              <span className="warn-text">Form boşaltılsın mı?</span>
              <button className="btn btn-danger" type="button" onClick={clear}>Evet</button>
              <button className="btn" type="button" onClick={() => setAskClear(false)}>Hayır</button>
            </>
          ) : (
            <button className="btn" type="button" onClick={() => setAskClear(true)}>Formu temizle</button>
          )}
        </div>

        <p className="tpl-status" role="status">
          {status === "saved" && (
            <span className="ok-text">
              Kaydedildi.{" "}
              <button type="button" className="link-btn" onClick={() => onNavigate("kayit")}>Kayıtlı içeriklere git</button>
            </span>
          )}
          {status === "copied" && <span className="ok-text">Kopyalandı.</span>}
          {status === "copy-failed" && <span className="warn-text">Kopyalanamadı; metni seçip kopyalayabilirsin.</span>}
        </p>
      </section>
    </div>
    {feature.ai && <AiDraft feature={feature} template={template} formOutput={output} onSave={onSave} />}
    </>
  );
}
