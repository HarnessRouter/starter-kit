# Memory demo

The agent behind **Try it** on the HarnessRouter Memory page.

Pick a stored conversation history, ask a question about it, and the agent answers from that
history alone. Before it answers it searches the history, and the page shows what it searched for
and what it found.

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
