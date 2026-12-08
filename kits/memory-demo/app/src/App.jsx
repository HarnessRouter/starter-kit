// Try HarnessRouter Memory: a plain chat box with sample questions about the benchmark's conversations.
//
// The page is framed by the HarnessRouter Memory landing page, and also opens on its own at
// /kits/memory-demo. It looks the same signed in or out: sample questions over a composer, with
// the conversation picked in the composer's own row. What it does:
//   1. Signed out (the console's session): the samples come from samples.js. A click on a sample,
//      or Send, keeps the question in the box and opens a small Sign in card; Sign in opens in a
//      new tab (sign-in never runs inside a frame). Back on the page (focus or visibility), it reads
//      again, and the question is still in the box, one click from Send. Nothing is ever sent for them.
//   2. Signed in: the live list of conversations, and whether their organization can start a
//      turn. Without credit: one button, Add credit, opened in a new tab the same way.
//   3. A question. Nothing is made before the person presses Send: the first Send copies this
//      kit's agent into their own workspace (idempotent), then streams the turn, naming the
//      picked conversation's memory for that turn alone. A sample only fills the box.
import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Button, ChatMessages, ChatMessagesSkeleton, Composer, IcSearch, IcSend,
  withReasoning, withResult, withStep, withText,
} from 'reifyui';
import { ask, ensureAgent, isCreditRefusal, readShowcase, Refused, whoIsHere } from './lib/api.js';
import { memoryTool, recalled, recallQuery } from './lib/recall.js';
import { MAX_SAMPLES, resolvePick, SAMPLES } from './lib/samples.js';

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

/** The small card that asks a signed-out person to sign in, over the composer. The question
 *  stays in the box; Sign in opens in a new tab. */
function SignInCard({ onClose }) {
  const linkRef = useRef(null);
  useEffect(() => {
    linkRef.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="md-signin" role="dialog" aria-modal="false" aria-labelledby="md-signin-t">
      <div className="md-signin-main">
        <div className="md-signin-t" id="md-signin-t">Sign in to ask</div>
        <div className="md-signin-x">Your question stays here. Questions use your credit.</div>
      </div>
      <div className="md-signin-a">
        <Button variant="ghost" onClick={onClose}>Not now</Button>
        <a ref={linkRef} className="uic-btn is-primary is-md md-out" href="/login" target="_blank"
          rel="noopener noreferrer">Sign in</a>
      </div>
    </div>
  );
}

export default function App() {
  const [who, setWho] = useState({ state: 'loading' });
  const [show, setShow] = useState({ state: 'idle', entries: [], standing: 'unknown', error: '' });
  const [pick, setPick] = useState('');                 // signed in: the conversation's memory id
  const [pickTitle, setPickTitle] = useState(SAMPLES[0]?.title || '');   // signed out: its title
  const [threads, setThreads] = useState({});          // memory id -> { sessionId, messages }
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [askSignIn, setAskSignIn] = useState(false);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const busyRef = useRef(false);
  busyRef.current = busy;
  const wantRef = useRef({ draft: '', title: '' });
  wantRef.current = { draft, title: pickTitle };

  const readAll = useCallback(async () => {
    const w = await whoIsHere();
    setWho(w);
    if (w.state !== 'in') return;
    setShow((s) => (s.state === 'ready' ? s : { ...s, state: 'loading' }));
    try {
      const { entries, standing } = await readShowcase();
      setShow({ state: 'ready', entries, standing, error: '' });
      // Keep the conversation already picked; else the one the question in the box belongs to.
      setPick((p) => (p && entries.some((e) => e.id === p) ? p : resolvePick(entries, wantRef.current)));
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

  const signedIn = who.state === 'in';
  useEffect(() => { if (signedIn) setAskSignIn(false); }, [signedIn]);

  const thread = (signedIn && threads[pick]) || { sessionId: '', messages: [] };
  const noCredit = signedIn && show.standing === 'add_credit';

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
    if (!text) return;
    if (!signedIn) { setAskSignIn(true); return; }
    const mid = pick;
    if (!mid || busy || noCredit) return;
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
  }, [draft, signedIn, pick, busy, noCredit, threads, update, lastAsst]);

  // What the box offers: the live list signed in, the samples signed out. A sample only fills the box.
  const list = signedIn
    ? show.entries.map((e) => ({ key: e.id, title: e.title, question: e.question }))
    : SAMPLES.map((e) => ({ key: e.title, title: e.title, question: e.question }));
  const picked = signedIn ? pick : pickTitle;
  const choose = (key) => {
    if (signedIn) setPick(key); else setPickTitle(key);
  };
  const useSample = (s) => {
    choose(s.key);
    setDraft(s.question || '');
    if (!signedIn) { setAskSignIn(true); return; }
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };
  const closeSignIn = useCallback(() => {
    setAskSignIn(false);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const chat = who.state === 'out' || (signedIn && show.state === 'ready' && show.entries.length > 0);
  let body;
  let start = false;
  if (who.state === 'loading' || (signedIn && (show.state === 'idle' || show.state === 'loading'))) {
    body = <ChatMessagesSkeleton />;
  } else if (who.state === 'unknown') {
    body = (
      <Gate title="We couldn’t check whether you’re signed in" action={<Button variant="default" onClick={readAll}>Try again</Button>} />
    );
  } else if (signedIn && show.state === 'error') {
    body = <Gate title="The conversations could not be loaded" action={<Button variant="default" onClick={readAll}>Try again</Button>}>{show.error}</Gate>;
  } else if (signedIn && !show.entries.length) {
    body = <Gate title="No conversations are offered right now">Please check back soon.</Gate>;
  } else if (thread.messages.length) {
    body = (
      <ChatMessages messages={thread.messages} renderMarkdown={md} renderStep={renderStep}
        toolLabels={{ workingLabel: 'Searching the conversation history…' }} />
    );
  } else {
    start = true;
    body = (
      <div className="md-start">
        <div className="md-start-k" id="md-samples">Try a sample question</div>
        <div className="md-samples" role="group" aria-labelledby="md-samples">
          {list.filter((s) => s.question).slice(0, MAX_SAMPLES).map((s) => (
            <button key={s.key} type="button" className="md-suggest" onClick={() => useSample(s)}
              disabled={busy || noCredit} aria-pressed={draft.trim() === String(s.question).trim()}>
              <span className="md-suggest-k">{s.title}</span>
              <span className="md-suggest-q">{s.question}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  let foot = null;
  if (chat && noCredit) {
    foot = (
      <div className="md-bar" role="status">
        <span className="md-bar-x">Add credit to ask questions.</span>
        <OutLink href="/billing">Add credit</OutLink>
      </div>
    );
  } else if (chat) {
    foot = (
      <div className="md-foot">
        {askSignIn && !signedIn ? <SignInCard onClose={closeSignIn} /> : null}
        <Composer
          value={draft}
          onChange={setDraft}
          onSend={send}
          disabled={false}
          sendDisabled={busy || !draft.trim()}
          placeholder="Ask a question about this conversation"
          inputAriaLabel="Your question"
          inputRef={inputRef}
          rows={2}
          autoGrow={false}
          classNames={{ root: 'uic-chat-cmp', input: 'uic-chat-cmp-input', row: 'uic-chat-cmp-row' }}
          accessoriesLeft={(
            <select className="md-conv" aria-label="Conversation" value={picked} disabled={busy}
              onChange={(e) => choose(e.target.value)}>
              {list.map((s) => <option key={s.key} value={s.key}>{s.title}</option>)}
            </select>
          )}
          renderSend={() => (
            <button type="button" className="uic-chat-send" onClick={send}
              disabled={busy || !draft.trim()} aria-label="Send question">
              <IcSend />
            </button>
          )}
        />
      </div>
    );
  }

  return (
    <main className={start ? 'md-app is-start' : 'md-app'}>
      <h1 className="md-vh">Try HarnessRouter Memory</h1>
      <div className="md-body uic-chat-body" ref={bodyRef} role="log" aria-live="polite">{body}</div>
      {foot}
    </main>
  );
}
