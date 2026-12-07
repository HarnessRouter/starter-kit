// Everything this app asks of the console, in one file.
//
// The app is served by the HarnessRouter console on its own origin, so every call here is a plain
// same-origin fetch: the console's session cookie rides along and the console's relay adds what
// the API needs. The app holds no token, reads none, and puts none in a URL or a message.
import { createResponsesDispatcher, readSSEStream } from 'reifyui';
import { API, KIT_ID } from './kit.js';

/** An answer the API refused, with what the page needs to react: the status and the error code. */
export class Refused extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code || '';
  }
}

async function refusal(res) {
  let code = '';
  let message = '';
  try {
    const body = await res.json();
    code = String(body?.error?.code || body?.code || '');
    const m = body?.error?.message ?? body?.detail;
    message = typeof m === 'string' ? m : '';
  } catch { /* not JSON */ }
  return new Refused(res.status, code, message || `The request could not be completed (${res.status}).`);
}

/** Whether the credit an answer refused for is the person's: the page then offers Add credit. */
export function isCreditRefusal(e) {
  return e instanceof Refused && e.status === 402;
}

/** Who is signed in to the console: { state: 'in', name } | { state: 'out' } | { state: 'unknown' }.
 *  A session the console could not check (503) is "unknown", never "signed out". */
export async function whoIsHere() {
  try {
    const r = await fetch('/api/session', { cache: 'no-store', credentials: 'same-origin' });
    if (r.status === 503) return { state: 'unknown' };
    if (!r.ok) return { state: 'unknown' };
    const d = await r.json();
    if (d?.authed === true) return { state: 'in', name: String(d?.member?.name || d?.name || '') };
    return { state: 'out' };
  } catch {
    return { state: 'unknown' };
  }
}

/** The conversations the page offers and whether the person's organization can start a turn now
 *  ('ok' | 'trial' | 'add_credit' | 'unknown'). */
export async function readShowcase() {
  const r = await fetch(`${API}/public-memories/showcase`, { cache: 'no-store' });
  if (!r.ok) throw await refusal(r);
  const d = await r.json();
  const entries = Array.isArray(d?.data) ? d.data.filter((e) => e && typeof e.id === 'string') : [];
  const standing = ['ok', 'trial', 'add_credit', 'unknown'].includes(d?.standing) ? d.standing : 'unknown';
  return { entries, standing };
}

let launched = null;

/** The person's own copy of this kit's agent, in the workspace the page is open in: made by the
 *  first call (the first question they send, never the page load), handed back after that. */
export async function ensureAgent() {
  if (launched) return launched;
  const r = await fetch(`${API}/kits/${KIT_ID}/launch`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: '{}',
  });
  if (!r.ok) throw await refusal(r);
  const d = await r.json();
  const id = String(d?.harnessId || d?.harness?.id || '');
  if (!id) throw new Refused(502, 'no_agent', 'The agent could not be set up. Try again in a moment.');
  launched = id;
  return id;
}

/** One question, streamed: the agent named, the conversation's memory named for this turn alone,
 *  and the earlier turns of this conversation continued when there is a session. Resolves with the
 *  session id the turn ran in. Throws Refused when the turn is refused before it starts. */
export async function ask({ agentId, sessionId, memoryId, text, handlers }) {
  const res = await fetch(`${API}/responses`, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
    body: JSON.stringify({
      input: text,
      metadata: {
        harness_id: agentId,
        ...(sessionId ? { session_id: sessionId } : {}),
        public_memory: memoryId,
      },
      stream: true,
    }),
  });
  if (!res.ok || !res.body) throw await refusal(res);
  let sid = sessionId || '';
  let failed = '';
  const adopt = (s) => {
    if (!s || s === sid) return;
    sid = s;
    handlers.onSession?.(s);
  };
  const d = createResponsesDispatcher({
    ...handlers,
    onSession: adopt,
    onError: (msg) => { failed = msg || 'failed'; handlers.onError?.(msg); },
  });
  await readSSEStream(res.body, (data) => {
    let evt;
    try { evt = JSON.parse(data); } catch { return; }
    adopt(evt?.response?.metadata?.session_id || evt?.metadata?.session_id || '');
    d.dispatch(evt);
  });
  return { sessionId: sid, ok: !failed };
}
