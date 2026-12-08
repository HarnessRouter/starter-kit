# Memory demo

The agent behind **Try it** on the HarnessRouter Memory page.

A plain chat box with sample questions about the benchmark's conversations. Ask a question about
one of them, and the agent answers from that conversation history alone; before it answers it
searches the history, and the agent's steps show what it searched for.

- **Signed out, it looks the same.** The sample questions come from `app/src/lib/samples.js`
  (the same text as the live list). A sample, or Send, keeps the question in the box and opens a
  small Sign in card; sign-in opens in a new tab, and back on the page the question is still in the
  box, one click from Send. Nothing is ever sent for the person.

- **Read only.** The conversation histories live in a shared memory that any signed-in
  HarnessRouter user can read and nobody can change through this kit. The agent holds no memory
  of its own.
- **Yours to run.** Nothing is created when the page opens. The first question you send copies
  this agent into your own workspace; every question after that runs there, on your credit, like
  any other task.
- **Unlisted.** `"listed": false` keeps it out of the kit catalog until you have launched it.

The app is a single page (`app/`): React, Vite and `reifyui`. It talks only to the console it is
served by, on the same origin: `GET /public-memories/showcase` for the conversations offered,
`POST /kits/memory-demo/launch` on the first question, then `POST /responses` with
`metadata.public_memory` naming the conversation for that turn.

```bash
cd app && npm ci && npm test && npm run build
```
