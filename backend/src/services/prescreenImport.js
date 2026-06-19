// ------------------------------------------------------------
// Pre-screening question import (CSV / JSON), no extra dependency.
//
// JSON: [{ title, prompt?, options: [{ text, points, feedback? }] }]
// CSV : one row per OPTION, grouped by title. Header required:
//       title,prompt,option_text,points,feedback
//       Rows sharing a title belong to the same question.
//
// Returns normalized questions: { title, prompt, options:[{text,points,feedback}] }[]
// in the same shape the question validator expects.
// ------------------------------------------------------------

const str = (v) => (typeof v === 'string' ? v.trim() : v == null ? '' : String(v).trim());

/** Minimal RFC-4180-ish CSV parser (handles quotes, commas, newlines). */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field); field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.some((f) => f !== '')) rows.push(row); }
  return rows;
}

function fromCsv(content) {
  const rows = parseCsv(content);
  if (rows.length < 2) return { ok: false, error: 'CSV needs a header row and at least one data row.' };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name) => header.indexOf(name);
  const ti = idx('title'), pi = idx('prompt'), oi = idx('option_text'), pti = idx('points'), fi = idx('feedback');
  if (ti < 0 || oi < 0 || pti < 0) {
    return { ok: false, error: 'CSV header must include: title, option_text, points (prompt, feedback optional).' };
  }

  const byTitle = new Map();
  const order = [];
  for (const r of rows.slice(1)) {
    const title = str(r[ti]);
    const text = str(r[oi]);
    const points = Number(r[pti]);
    if (!title || !text) continue;
    if (!byTitle.has(title)) {
      byTitle.set(title, { title, prompt: pi >= 0 ? str(r[pi]) : '', options: [] });
      order.push(title);
    }
    byTitle.get(title).options.push({
      text,
      points: Number.isFinite(points) ? points : 0,
      feedback: fi >= 0 ? str(r[fi]) : '',
    });
  }
  return { ok: true, questions: order.map((t) => byTitle.get(t)) };
}

function fromJson(content) {
  let data;
  try { data = JSON.parse(content); } catch { return { ok: false, error: 'Invalid JSON file.' }; }
  if (!Array.isArray(data)) return { ok: false, error: 'JSON must be an array of questions.' };
  const questions = data.map((q) => ({
    title: str(q.title),
    prompt: str(q.prompt),
    options: Array.isArray(q.options)
      ? q.options.map((o) => ({ text: str(o.text), points: Number(o.points) || 0, feedback: str(o.feedback) }))
      : [],
  }));
  return { ok: true, questions };
}

/** Parse an uploaded question bank. Returns { ok, error?, questions? }. */
export function parseQuestionBank({ format, content }) {
  if (typeof content !== 'string' || !content.trim()) {
    return { ok: false, error: 'The uploaded file is empty.' };
  }
  const fmt = (format || '').toLowerCase();
  if (fmt === 'json') return fromJson(content);
  if (fmt === 'csv') return fromCsv(content);
  return { ok: false, error: 'Unsupported format — upload a .csv or .json file.' };
}
