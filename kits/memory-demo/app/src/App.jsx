// Try HarnessRouter Memory: ask an agent about one stored conversation history.
//
// The page is framed by the HarnessRouter Memory landing page, and also opens on its own at
// /kits/memory-demo. What it does, in order:
//   1. Who is here (the console's session). Signed out: one button, Sign in, opened in a new tab
//      (sign-in never runs inside a frame); the page reads again when the person comes back.
//   2. The conversations offered, and whether their organization can start a turn. Without
//      credit: one button, Add credit, opened in a new tab the same way.
//   3. A question. Nothing is made before the person presses Send: the first Send copies this
//      kit's agent into their own workspace (idempotent), then streams the turn, naming the
//      picked conversation's memory for that turn alone. The suggested question only fills the
//      box; sending it takes the person's own click.
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Button, ChatMessages, ChatMessagesSkeleton, Composer, IcSearch, IcSend, Select,
  withReasoning, withResult, withStep, withText,
} from 'reifyui';
import { ask, ensureAgent, isCreditRefusal, readShowcase, Refused, whoIsHere } from './lib/api.js';
import { memoryTool, recalled, recallQuery } from './lib/recall.js';

const KIND = {
  'single-session-user': 'a detail they shared',
  'single-session-assistant': 'something the assistant said',
  'single-session-preference': 'their preferences',
  'multi-session': 'across many sessions',
  'knowledge-update': 'a fact that changed',
  'temporal-reasoning': 'dates and time',
};

function kindLabel(kind) {
  const k = String(kind || '').replace(/_abs$/, '');
  return KIND[k] || '';
}

/** "2023/11/10" as "Nov 10, 2023"; anything else as written. */
function dayLabel(d) {
  const m = /^(\d{4})\/(\d{2})\/(\d{2})/.exec(String(d || ''));
  if (!m) return String(d || '');
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return Number.isNaN(t.getTime()) ? String(d)
    : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

const md = (t) => <ReactMarkdown remarkPlugins={[remarkGfm]}>{t}</ReactMarkdown>;

/** A memory step, said in the person's words: what was searched for and what came back. Any
 *  other step is drawn the shared way (undefined). */
function renderStep(step) {
  const tool = memoryTool(step.name);
  if (!tool) return undefined;
  if (tool !== 'memory_recall') {
    return (
      <div className="wbx-act">
        <span className="wbx-act-ic-t"><IcSearch /></span>
        <div className="wbx-act-main"><div className="wbx-act-k">Looked up the conversation history</div></div>
      </div>
    );
  }
  const q = recallQuery(step.args);
  const found = step.result === undefined ? null : recalled(step.result);
  return (
    <div className="wbx-act">
      <span className="wbx-act-ic-t"><IcSearch /></span>
      <div className="wbx-act-main">
        <div className="wbx-act-k">Searched the conversation history</div>
        {q ? <div className="md-step-q">“{q}”</div> : null}
        {step.result === undefined ? <div className="md-step-note">Searching…</div> : null}
        {found && found.count === 0 ? <div className="md-step-note">Nothing found</div> : null}
        {found && found.count > 0 ? (
          <>
            <div className="md-step-note">{found.count === 1 ? '1 memory found' : `${found.count} memories found`}</div>
            <ul className="md-found">
              {found.items.map((x, i) => (
                <li key={i}>
                  {x.title ? <span className="md-found-t">{x.title}</span> : null}
                  {x.text ? <span className="md-found-x">{x.text}</span> : null}
                  {x.time ? <span className="md-found-d">{x.time}</span> : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </div>
  );
}

function Gate({ title, children, action }) {
  return (
    <div className="md-gate" role="status">
      <div className="md-gate-t">{title}</div>
      {children ? <div className="md-gate-x">{children}</div> : null}
      {action ? <div className="md-gate-a">{action}</div> : null}
    </div>
  );
}

/** A link that opens a console page in a new tab: sign-in and payment never run inside a frame. */
function OutLink({ href, children }) {
  return (
    <a className="uic-btn is-primary is-md md-out" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
  );
}

export default function App() {
  const [who, setWho] = useState({ state: 'loading' });
  const [show, setShow] = useState({ state: 'idle', entries: [], standing: 'unknown', error: '' });
  const [pick, setPick] = useState('');
  const [threads, setThreads] = useState({});          // memory id -> { sessionId, messages }
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const busyRef = useRef(false);
  busyRef.current = busy;

  const readAll = useCallback(async () => {
    const w = await whoIsHere();
    setWho(w);
    if (w.state !== 'in') return;
    setShow((s) => (s.state === 'ready' ? s : { ...s, state: 'loading' }));
    try {
      const { entries, standing } = await readShowcase();
      setShow({ state: 'ready', entries, standing, error: '' });
      setPick((p) => (p && entries.some((e) => e.id === p) ? p : entries[0]?.id || ''));
    } catch (e) {
      if (e instanceof Refused && (e.status === 401 || e.status === 403)) {
        setWho({ state: 'out' });
        return;
      }
      setShow((s) => ({ ...s, state: 'error', error: e?.message || 'The conversations could not be loaded.' }));
    }
  }, []);

  useEffect(() => { readAll(); }, [readAll]);

  // Back from the sign-in or billing tab: read again, so the page reflects what they just did.
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible' && !busyRef.current) readAll(); };
    window.addEventListener('focus', again);
    document.addEventListener('visibilitychange', again);
    return () => {
      window.removeEventListener('focus', again);
      document.removeEventListener('visibilitychange', again);
    };
  }, [readAll]);

  const entry = show.entries.find((e) => e.id === pick) || null;
  const thread = threads[pick] || { sessionId: '', messages: [] };
  const noCredit = show.standing === 'add_credit';

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight });
  }, [thread.messages]);

  const update = useCallback((mid, fn) => {
    setThreads((all) => {
      const t = all[mid] || { sessionId: '', messages: [] };
      return { ...all, [mid]: fn(t) };
    });
  }, []);

  const lastAsst = useCallback((mid, fn) => update(mid, (t) => {
    const messages = t.messages.slice();
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') { messages[i] = fn({ ...messages[i] }); break; }
    }
    return { ...t, messages };
  }), [update]);

  const send = useCallback(async () => {
    const text = draft.trim();
    const mid = pick;
    if (!text || !mid || busy || noCredit) return;
    setDraft('');
    setBusy(true);
    update(mid, (t) => ({ ...t, messages: [...t.messages, { role: 'user', text },
      { role: 'assistant', blocks: [], status: 'running' }] }));
    const fail = (message) => lastAsst(mid, (a) => ({
      ...a, status: 'failed', blocks: a.blocks.length ? a.blocks : withText([], message),
    }));
    try {
      const agentId = await ensureAgent();
      const out = await ask({
        agentId,
        sessionId: (threads[mid] || {}).sessionId || '',
        memoryId: mid,
        text,
        handlers: {
          onSession: (sid) => update(mid, (t) => ({ ...t, sessionId: sid })),
          onReasoningDelta: (d) => lastAsst(mid, (a) => ({ ...a, blocks: withReasoning(a.blocks, d) })),
          onToolCall: (name, args, callId) => lastAsst(mid, (a) => ({ ...a, blocks: withStep(a.blocks, { name, args, callId }) })),
          onToolResult: (callId, output) => lastAsst(mid, (a) => ({ ...a, blocks: withResult(a.blocks, callId, output) })),
          onTextDelta: (d) => lastAsst(mid, (a) => ({ ...a, blocks: withText(a.blocks, d) })),
          onDone: (status) => lastAsst(mid, (a) => ({ ...a, status: status === 'completed' ? 'done' : status })),
          onError: () => fail('Something went wrong. Please try again.'),
        },
      });
      if (out.sessionId) update(mid, (t) => ({ ...t, sessionId: out.sessionId }));
      lastAsst(mid, (a) => (a.status === 'running' ? { ...a, status: 'done' } : a));
    } catch (e) {
      if (isCreditRefusal(e)) setShow((s) => ({ ...s, standing: 'add_credit' }));
      if (e instanceof Refused && e.status === 401) setWho({ state: 'out' });
      fail(e?.message || 'The question could not be sent. Please try again.');
    } finally {
      setBusy(false);
    }
  }, [draft, pick, busy, noCredit, threads, update, lastAsst]);

  const suggest = () => {
    if (!entry?.question) return;
    setDraft(entry.question);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  let body;
  let foot = null;
  if (who.state === 'loading' || (who.state === 'in' && (show.state === 'idle' || show.state === 'loading'))) {
    body = <ChatMessagesSkeleton />;
  } else if (who.state === 'out') {
    body = (
      <Gate title="Sign in to ask" action={<OutLink href="/login">Sign in</OutLink>}>
        Ask an agent about one of the benchmark’s conversations: a fact that changed, dates and time,
        or a detail someone shared. Each question runs on your own copy of the agent and uses your
        credit. New here? You can create an account on the sign-in page.
      </Gate>
    );
  } else if (who.state === 'unknown') {
    body = (
      <Gate title="We couldn’t check whether you’re signed in" action={<Button variant="default" onClick={readAll}>Try again</Button>} />
    );
  } else if (show.state === 'error') {
    body = <Gate title="The conversations could not be loaded" action={<Button variant="default" onClick={readAll}>Try again</Button>}>{show.error}</Gate>;
  } else if (!show.entries.length) {
    body = <Gate title="No conversations are offered right now">Please check back soon.</Gate>;
  } else {
    body = thread.messages.length ? (
      <ChatMessages messages={thread.messages} renderMarkdown={md} renderStep={renderStep}
        toolLabels={{ workingLabel: 'Searching the conversation history…' }} />
    ) : (
      <div className="uic-chat-empty md-empty">
        <div className="uic-chat-empty-t">Ask about this conversation history</div>
        <div>The agent searches it before it answers. Open its steps to see what it searched for.</div>
        {entry?.question ? (
          <button type="button" className="md-suggest" onClick={suggest} disabled={noCredit}>
            <span className="md-suggest-k">Try</span>
            <span className="md-suggest-q">{entry.question}</span>
          </button>
        ) : null}
      </div>
    );
    foot = noCredit ? (
      <div className="md-bar" role="status">
        <span className="md-bar-x">Add credit to ask questions.</span>
        <OutLink href="/billing">Add credit</OutLink>
      </div>
    ) : (
      <>
        <Composer
          value={draft}
          onChange={setDraft}
          onSend={send}
          disabled={false}
          sendDisabled={busy || !draft.trim()}
          placeholder="Ask about this conversation history"
          inputAriaLabel="Your question"
          inputRef={inputRef}
          rows={2}
          autoGrow={false}
          classNames={{ root: 'uic-chat-cmp', input: 'uic-chat-cmp-input', row: 'uic-chat-cmp-row' }}
          renderSend={() => (
            <button type="button" className="uic-chat-send" onClick={send}
              disabled={busy || !draft.trim()} aria-label="Send question">
              <IcSend />
            </button>
          )}
        />
        <p className="md-note">Runs on your own copy of this agent and uses your credit.</p>
      </>
    );
  }

  const ready = who.state === 'in' && show.state === 'ready' && show.entries.length > 0;
  return (
    <main className="md-app">
      <header className="md-h"><h1 className="md-title">Try HarnessRouter Memory</h1></header>
      {ready ? (
        <div className="md-pick">
          <Select
            label="Conversation"
            value={pick}
            disabled={busy}
            onChange={(e) => { setPick(e.target.value); setDraft(''); }}
            options={show.entries.map((e) => ({
              value: e.id,
              label: kindLabel(e.kind) ? `${e.title} · ${kindLabel(e.kind)}` : e.title,
            }))}
            hint={entry?.question_date ? `Asked as of ${dayLabel(entry.question_date)}. Read only.` : 'Read only.'}
          />
        </div>
      ) : null}
      <div className="md-body uic-chat-body" ref={bodyRef} role="log" aria-live="polite">{body}</div>
      {foot}
    </main>
  );
}
