// What the agent recalled, read out of its tool steps for the page to show.
//
// A step's arguments and result arrive as the agent's runtime wrote them: the result is the memory
// tool's text (JSON), sometimes wrapped once more in the runtime's own content blocks. Read both
// shapes; anything else is shown as "no details" rather than guessed at.

/** The memory tool a step called, by its bare name ('memory_recall'), whatever prefix the runtime
 *  gave it (mcp__memories__memory_recall); '' for any other tool. */
export function memoryTool(name) {
  const m = /(?:^|__)(memory_[a-z_]+)$/.exec(String(name || ''));
  return m ? m[1] : '';
}

function parse(text) {
  if (text && typeof text === 'object') return text;
  const s = String(text ?? '').trim();
  if (!s) return null;
  try { return JSON.parse(s); } catch { /* fall through */ }
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a >= 0 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch { /* not JSON */ }
  }
  return null;
}

/** The memory tool's own answer inside a step result, unwrapped from content blocks. */
export function toolAnswer(result) {
  let v = parse(result);
  for (let i = 0; i < 3 && v; i += 1) {
    const blocks = Array.isArray(v) ? v : Array.isArray(v.content) && !v.results ? v.content : null;
    if (!blocks) break;
    const text = blocks.filter((b) => b && b.type === 'text').map((b) => b.text).join('');
    v = parse(text);
  }
  return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
}

function plain(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((c) => (typeof c === 'string' ? c : c?.text || '')).join(' ');
  if (content && typeof content.text === 'string') return content.text;
  return '';
}

function clip(s, n) {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}

/** What one recall found: { count, items: [{ title, text, time }] }, at most `max` items; null
 *  when the result could not be read. */
export function recalled(result, max = 3) {
  const a = toolAnswer(result);
  if (!a || !Array.isArray(a.results)) return null;
  const items = a.results.slice(0, max).map((r) => {
    const rec = r?.record || r || {};
    const title = clip(rec.title, 80);
    const text = clip(plain(rec.content), 180);
    return { title, text: text && text !== title ? text : '', time: String(rec.time || rec.valid_from || '').slice(0, 10) };
  }).filter((x) => x.title || x.text);
  return { count: a.results.length, items };
}

/** The question a recall step asked, from its arguments. */
export function recallQuery(args) {
  const a = parse(args);
  return a && typeof a.query === 'string' ? clip(a.query, 120) : '';
}
