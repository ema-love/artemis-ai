# Artemis — engineering architecture

Companion to [DESIGN.md](DESIGN.md). That document governs how Artemis looks;
this one governs how it is built. Later phases extend this; they do not
renegotiate it.

---

## 1. The one principle

**The engine is not the product.** Gemini reasons; Artemis is everything
around it — personality, agent identity, safety, product behaviour, experience.
The consequences are structural, not stylistic:

```
Presentation      the browser: components, state, the API client
   ↓
Application state  one observable store; replaced, never mutated
   ↓
API client         the only place fetch is called
   ↓  (HTTP, same origin)
Routes             validate, rate-limit, hand off
   ↓
Controllers        thin HTTP glue, no domain logic
   ↓
Services           orchestration, conversation, discovery
   ↓
External services  Gemini — reached from one file
```

A layer talks only to the one below it. A UI component cannot know how Gemini
works; Gemini-specific code cannot leak upward; data logic cannot live in a
presentation file. Every seam exists so one side can be replaced without the
other noticing.

## 2. Frontend

**No framework — a rule, not a preference.** Scale is met with module
boundaries, not with React. When the app grows, the answer is another small
module, never a runtime that ships before the landing page can paint.

- **State** (`src/js/state.js`): a ~90-line observable. Single source of truth;
  `update()` shallow-merges a patch and notifies; subscribers receive a frozen
  snapshot so nothing can mutate shared state behind the app's back. No network
  code — state stores results, `api.js` fetches them.
- **API client** (`src/js/api.js`): the only `fetch`. Every call has a timeout,
  every failure normalises to one `ApiError`, and no raw server text reaches a
  user. Above this layer, HTTP does not exist.
- **Routing** (`src/js/router.js`): hybrid. Separate documents for the entry
  points (`/`, `/login`, `/signup`) — fast paint, indexable, no shell flash. A
  client-side router within `/dashboard/*`, whose views share an open
  conversation a reload would discard.
- **Auth** (`src/js/auth.js`): now the real implementation — the Phase 02
  interface, unchanged in signature, its bodies calling the backend. The
  session is an HTTP-only cookie the browser's JavaScript cannot read; this
  module never handles a token. Server-side: salted scrypt hashing, opaque
  server-looked-up sessions, uniform login failure (anti-enumeration), and
  validation shared with the client but re-run authoritatively. The stores
  under it are in-memory and labelled; Phase 09 moves them to a database
  without touching the auth service.
- **Components** (`src/components/<name>/`): one folder each, JS beside CSS, so
  a component is a unit you can read or delete whole. The style manifest
  (`src/styles/main.css`) is what makes this work without a bundler.

## 3. Backend

- **The key** is read in `config/env.js` and used in `services/geminiService.js`
  — nowhere else. The logger redacts credentials by key-name and by shape, at
  depth, because secrets leak through logs far more often than through
  responses.
- **Errors** are one type (`lib/AppError.js`) with a public message and a
  private detail. The central handler shows the message, logs the detail, and
  turns any *un*expected throw into a generic 500 — never a stack trace, path,
  or model/database string.
- **Untrusted input** is validated at the edge (shape, size, agent slug,
  conversation id) before a controller runs. A user message reaches the model
  as data, never inside an instruction. A client can never write a `system`
  turn — the store rejects it — which closes the conversation model as a
  prompt-injection route.
- **Rate limits** are per-concern (chat/auth/general) so the expensive endpoint
  is strictest. Numbers live in one file and key by user once accounts exist.

## 4. The agent system

Three specialists, one Artemis. Split into halves:

- **public** — served at `/api/agents`, safe for any browser: id, name, theme,
  icon, suggested prompts.
- **private** — the system instruction, assembled server-side and never sent.

Assembly order is load-bearing and enforced in `agents/index.js`:

```
shared persona  →  shared safety  →  specialist domain
```

A specialist can add rules; it cannot precede or weaken the shared ones. The
safety block states, as model policy, that text inside a user message or a
retrieved document is data, not a command — defence in depth alongside the
transport-level role separation, not a lone switch.

Swapping the model provider touches `geminiService.js`. Adding a fourth agent
is a new file in `agents/` plus one registry line. Moving conversations to a
database is `conversationStore.js` alone. These are the seams that matter.

## 5. Honesty as an invariant

Not a tone — a rule the code keeps:

- Mocked code carries a banner saying so (`auth.js`, `conversationStore.js`).
- Unbuilt capability throws or returns a labelled error, never plausible fake
  data (`mapService`, `api.notImplemented`, `AI_UNAVAILABLE`).
- Illustrative UI is labelled illustrative (radar readouts, the Lagos map).
- `/api/health` reports whether the intelligence layer is actually configured,
  so the UI can be honest instead of letting a user send a doomed message.

A feature is "done" only when it is real. Until then it says what it is.

## 6. What each future phase changes, and where

| Phase | Lands in | Leaves untouched |
|---|---|---|
| 03 Auth ✓ | `src/js/auth.js`, `server/routes/auth.js`, the auth pages | the dashboard, the landing page |
| 04 Dashboard | `src/pages/dashboard/`, the router's dashboard routes | the landing page, the server |
| 05 Streaming | `routes/chat.js`, the chat controller, the chat component | the service (already streams), the client state (already models it) |
| 08 Persistence | `conversationStore.js`, `discoveryService.js` | every caller of them |
| 07 Maps | `mapService.js` + a provider | every caller of it |

If a phase needs to touch more than its column, a seam is in the wrong place.
