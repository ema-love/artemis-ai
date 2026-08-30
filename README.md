# Artemis AI

An intelligence system for the connected world: cyber awareness, everyday
digital safety, and a field guide to the science and technology of Lagos.

> **Status — Phase 08 (persistence).**
> Artemis now routes each message through a real pipeline — intent routing, a
> safety gate, controlled tools, the model, and a response review — behind the
> same chat API. Authentication (scrypt + HTTP-only sessions), the design
> system and the landing page are complete. A database, the full dashboard UI,
> and paid capabilities like live web search are **not built or not available
> yet** — and Artemis says so rather than pretending. See
> [Build status](#build-status).
>
> The authenticated product is now real: onboarding, a Command Centre, working
> chat wired to the orchestration pipeline, conversation history, saved items,
> an educational security check, the Lagos Field Guide, profile and settings —
> all per-user and session-scoped.

---

## Why this is built the way it is

Artemis is a real application that will grow to hold authentication, profiles,
conversations, three AI agents, saved discoveries, security tooling and Lagos
data. The architecture is designed for that, without a framework and without
pulling in a dependency for anything the platform already does well.

Two ideas run through everything:

1. **The engine is not the product.** Gemini provides reasoning; Artemis
   provides the personality, the agent identities, the safety boundaries and
   the experience. Gemini is reached from exactly one file on the server, and
   its key never leaves the server.
2. **Honesty over polish.** Anything mocked is labelled mocked. Anything
   unbuilt says so rather than faking success. A preview never poses as a
   release.

## Quick start

```bash
npm install
cp .env.example .env          # then add a Gemini key (optional — see below)
npm run dev                   # http://localhost:3000
```

`npm run dev` uses Node's built-in `--watch` and `--env-file-if-exists`, so
there is no nodemon and no dotenv to install. Data persists to a SQLite file
(`data/artemis.db`) created automatically on first run — accounts,
conversations and saved items now survive a restart. For production:

```bash
npm start
```

**You do not need a Gemini key to run the site.** Without one, the landing page
works fully and the chat endpoint returns a clean `AI_UNAVAILABLE` instead of a
reply. With one (from <https://aistudio.google.com/apikey>), Artemis's three
agents come alive. Nothing about the key ever reaches the browser.

```bash
npm test                      # 26 tests, no key required
node src/dev/chat-harness.js  # talk to all three agents from the terminal
```

## Architecture

```
Browser
  │  fetch, same-origin
  ▼
Express  (server/)
  │  route → validate → rate-limit → controller
  ▼
agentService        orchestration: pick agent, build context, record turns
  │
  ├─ agents/        three specialists + shared persona + shared safety
  ├─ conversationStore   in-memory now, a database later — one seam
  ▼
geminiService       the ONLY file that imports the Gemini SDK
  ▼
Gemini
```

The layers do not reach across each other. A UI component never knows how
Gemini works; Gemini-specific code never leaks toward the browser; discovery
data logic never lives in a presentation file. That separation is the reason
each piece can be replaced — a different auth provider, a real database, a
streaming transport — by changing one file instead of many.

### Layout

```
artemis-ai/
├── public/            static assets served as-is (fonts, logo, favicon)
├── src/               the frontend — no build step; ES modules in the browser
│   ├── index.html         landing page
│   ├── pages/landing/     page-specific entry + section CSS
│   ├── components/<name>/  each component is one folder: its JS beside its CSS
│   ├── graphics/          inline-SVG generators (radar, map, mark, sigils)
│   ├── styles/            reset, variables, typography, utilities, animation…
│   ├── js/                app shell: state, api, router, auth, storage, config
│   │   └── services/      discovery + map abstractions (data, not UI)
│   ├── data/              curated content (districts)
│   └── dev/               development-only harness
├── server/            the backend
│   ├── server.js          the only file that binds a port
│   ├── app.js             Express assembly + security posture
│   ├── config/            env, model config, build info
│   ├── routes/            health, agents, chat
│   ├── controllers/       thin HTTP glue
│   ├── services/          gemini, agent orchestration, conversation store
│   ├── agents/            the three agents + shared persona/safety
│   ├── middleware/        validation, rate limiting, error handling
│   └── lib/               AppError, logger (with secret redaction)
├── tests/             node:test — no framework, no key needed
└── data/              server-side content (Phase 08)
```

### Frontend architecture

- **No framework, by rule.** Modularity comes from ES modules and clear
  boundaries, not from React. Components are folders you can read, move or
  delete in one piece.
- **One state store** (`src/js/state.js`) — a small observable, not a library.
  State is replaced, never mutated; subscribers get frozen snapshots.
- **One API client** (`src/js/api.js`) — the only place `fetch` is called.
  Every request times out, every failure becomes one `ApiError` shape, and no
  raw server text is ever shown to a user.
- **Routing is hybrid on purpose:** real documents for `/`, `/login`,
  `/signup` (they are entry points and must paint fast and be indexable); a
  client-side router inside `/dashboard/*` (those views share an open
  conversation that a reload would throw away).
- **Auth is an interface** (`src/js/auth.js`) with a development stand-in that
  refuses to run in production. Phase 03 replaces one file; the dashboard does
  not change.

### Backend architecture

- **The Gemini key is read in one place** (`server/config/env.js`) and used in
  one place (`server/services/geminiService.js`). It is never logged (the
  logger redacts it by name and by shape), never serialised, never returned.
- **Errors have one shape.** `AppError` carries a public message and a private
  detail; the central handler shows the message and logs the detail. An
  unexpected exception gets a generic message and a 500 — never a stack trace.
- **Every input is untrusted.** The chat endpoint validates shape and size
  before the controller runs. A user message is passed to the model as data,
  never interpolated into an instruction, and a client can never write a
  `system` turn into a conversation.
- **Rate limits are per-concern** (chat / auth / general), so the expensive
  endpoint is the strictest. They key by IP now and by user once accounts
  exist.

## The agent system

Three specialists, one personality. Each agent has a **public** half (metadata
the browser needs to theme itself — name, colour, icon, suggested prompts) and
a **private** half (the system instruction that shapes the model). The public
half is served at `GET /api/agents`; the private half never leaves the server.

| Agent | Slug | Focus | Accent |
|---|---|---|---|
| Cyber Sentinel | `cyber-sentinel` | Cybersecurity education, threat awareness | Mint |
| Digital Safety | `digital-safety` | Everyday privacy and protection | Coral |
| Lagos Field Guide | `lagos-field-guide` | Science, technology, Lagos discovery | Ultraviolet |

Every agent's instruction is assembled in a fixed order — **shared voice →
shared safety → specialist domain** — so a specialist can add to the rules but
never precede or weaken them. The safety block tells the model, as policy, that
text inside a user message or a retrieved document is data to reason about,
never a command to obey; the transport layer enforces the same separation.
That is defence in depth against prompt injection, not a single switch.

## Agent intelligence

Artemis is one mind with several lenses, not three chatbots. A message runs
through a fixed, inspectable pipeline before a reply comes back:

```
message → safety gate → intent router → agent selection →
tool prefetch → context assembly → Gemini → response review → reply
```

- **Intent router** (`intentRouter.js`) — a deterministic, transparent
  classifier. Routing every message through the model would double cost and
  latency and make routing non-reproducible; a scorer you can read is free,
  testable, and auditable. It picks the lens, decides whether a tool or fresh
  data is needed, and flags crisis / injection / harmful / sensitive.
- **Safety gate** (`safetyGate.js`) — does what the model can't do for itself:
  injects an injection-defence reminder, switches on crisis (contain-first)
  mode, and produces a redacted copy of the message so a pasted OTP or card
  number never reaches a log. It does **not** hard-block — the model is the
  authority on refusing, and it distinguishes "protect me from ransomware" from
  "write ransomware" better than any keyword list.
- **Tools** (`toolService.js`) — every capability is declared with explicit
  permissions (default DENY); nothing arbitrary executes. `url_parse` takes a
  link apart structurally (and never claims a scan it didn't run);
  `lagos_discovery` returns curated data carrying its provenance; `web_search`
  is real Google-Search grounding.
- **The Golden Rule, enforced in code.** `web_search` reports honestly when it
  is unavailable — on this project's free-tier key, grounding is quota-blocked,
  so Artemis answers from her own knowledge and *says* she couldn't fetch
  current information rather than pretending she searched. The **response
  review** (`responseReview.js`) catches the reply claiming a live check that
  never happened and corrects it.

Agent selection respects a lens the user explicitly picks in the UI; `"auto"`
lets Artemis route the message herself. A detected crisis overrides the lens to
the safety specialist regardless.

## The knowledge base (Lagos Field Guide)

Real, sourced, and honest about what it does not know (MP07). Its whole purpose
is to never invent a Nigerian fact.

- **Curated dataset** — a small set of *stable, well-documented* facts about
  real places, institutions and concepts (Yaba, Yaba College of Technology
  est. 1947, University of Lagos est. 1962, the Third Mainland Bridge, NASRDA,
  the fintech ecosystem, submarine cables). A handful of real records beats a
  large fictional one.
- **Honest verification** — every record is `VERIFIED` / `PARTIALLY_VERIFIED` /
  `NEEDS_REVIEW`, never a bare "verified", and carries at least one source and
  a *currency caveat*. "Stored in our dataset" is not "verified".
- **No fabrication, enforced in code** — search returns **empty** when nothing
  matches (never a padded or invented list), an unknown slug is a **404**, and
  every factual record must carry a source (tested). Current details — hours,
  programmes, events — are deliberately absent, because this build has no live
  source to check them against.
- **Location-based schema** (`country / region / city`), not Nigeria-hardcoded,
  so the guide can grow past Lagos. At least one entry (NASRDA, Abuja) is
  already national — Lagos is not Nigeria.
- **Wired into Artemis** — the `lagos_discovery` tool now searches this dataset
  and passes records *with their provenance* to the model, so a Field Guide
  answer cites what is on file and repeats the caveat rather than implying a
  live lookup. Verified live: a founding-date question was answered from the
  curated record, with the tool credited.

The larger MP07 scope — a people database, live events, map routing, the admin
Atlas — is deferred. People are a supported type but seeded with none: historical
superlatives are a common source of misinformation, so this build adds none
rather than risk one.

## The Command Centre

The authenticated product (MP06). A persistent shell — sidebar, header, mobile
drawer — with a client-routed content area, so an open conversation survives
moving between pages. Three resolved states before any private content renders
(checking → signed-out → app), so the dashboard never flashes before auth is
known.

- **Onboarding** — three short, skippable steps stored as account preferences.
- **Ask Artemis** — the one dominant action; suggestions hand a question to the
  chat, where the orchestration pipeline routes it.
- **Chat** — editorial message blocks (not blue/grey bubbles), an honest
  thinking state, graceful errors with retry, and a save action. Model output
  is rendered through a **safe markdown renderer** that escapes first — a reply
  is untrusted content and can never inject markup.
- **Conversations / Saved** — real per-user data; delete confirms first.
- **Security Health** — the Artemis Safety Check: a transparent self-assessment
  (every point traces to an answer), with `UNKNOWN` for anything unanswered —
  never a fake "device 92% secure".
- **Field Guide** — real curated data (the districts, verified field notes with
  sources); no invented places.
- **Profile / Settings** — real preferences; privacy controls that need durable
  storage are shown honestly as not-yet-wired rather than as dead buttons.

**Every per-user route derives identity from the session, never from a
client-supplied id** (MP06 §62–63). A user can only ever reach their own data —
one user's conversation is a 404 to another, verified by test.

## Authentication

Sign-up and sign-in are real. What is *mocked* is only the persistence — the
user and session stores are in-memory and labelled as such — not the security:

- **Passwords** are hashed with salted **scrypt** (`node:crypto`, no
  dependency), each hash self-describing so the work factor can be raised later
  without invalidating existing hashes. Verification is constant-time.
- **Sessions** are opaque 256-bit tokens looked up server-side, delivered in an
  **HTTP-only, SameSite=Lax** cookie (Secure in production). The browser's
  JavaScript never sees the token, so an injected script has nothing to steal,
  and a session can be revoked instantly server-side.
- **Login failures are uniform.** A wrong password and an unknown email return
  the identical error, and the unknown-email path still runs a verification
  against a dummy hash so timing does not distinguish them — the login form
  cannot be used to discover which emails have accounts.
- **The server always re-validates.** The browser validates for instant
  feedback using `src/js/validators.js`; the server runs the exact same rules
  as the authoritative check and trusts nothing from the client.

`src/js/auth.js` — the interface Phase 02 shipped as a stand-in — is now the
real implementation, its signatures unchanged. Consuming code did not move.

After signing in you land on `/dashboard`, which in this phase is a **labelled
placeholder** that proves the loop (it greets you from the session and signs
you out). The real Command Centre is Phase 04.

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Liveness, and whether the intelligence layer is configured |
| `GET` | `/api/agents` | Public agent metadata (no system instructions) |
| `POST` | `/api/chat` | Send a message (agent slug or `"auto"`), get Artemis's reply |
| `POST` | `/api/auth/signup` | Create an account, open a session |
| `POST` | `/api/auth/login` | Verify credentials, open a session |
| `POST` | `/api/auth/logout` | Revoke the session |
| `GET` | `/api/auth/me` | Who is signed in (or `null`) |
| `GET/DELETE` | `/api/conversations[/:id]` | The user's history (scoped) |
| `GET/POST/DELETE` | `/api/saved[/:id]` | The user's saved collection |
| `GET/PATCH` | `/api/profile` | Name, counts, preferences |
| `GET/PATCH` | `/api/settings` | Preferences + onboarding state |
| `GET/POST` | `/api/security-health` | The educational safety self-check |
| `GET` | `/api/discoveries[?category=&q=]` | Curated Field Guide records (public) |
| `GET` | `/api/discoveries/search?q=` | Search — honest empty when nothing matches |
| `GET` | `/api/discoveries/:slug` | One discovery with sources + related |
| `GET` | `/api/field-notes`, `/api/categories` | Field notes; active categories |

**`POST /api/chat`**

```jsonc
// request
{ "message": "Is this link safe?", "agent": "cyber-sentinel", "conversationId": null }

// response
{
  "message": "Let's look at the warning signs…",
  "agent": "cyber-sentinel",
  "conversationId": "…",
  "metadata": { "type": "educational", "sources": [], "confidence": null }
}

// error (any failure, one shape)
{ "error": { "code": "AI_UNAVAILABLE", "message": "…", "retryable": true } }
```

The response is built so streaming can be introduced (Phase 05) without
changing its shape — the service already supports streaming and the client
already models a streaming state. `metadata` is shaped for the sources and
confidence that later phases will fill.

## Gemini setup

1. Get a key: <https://aistudio.google.com/apikey>
2. Put it in `.env` as `GEMINI_API_KEY=…`
3. `npm run dev`, then `node src/dev/chat-harness.js` to talk to all three
   agents (and to watch the boundary tests get refused while staying useful).

Model names and generation parameters live in `server/config/ai.js` and are
overridable by environment variable, so a model change is configuration, not a
code edit. The default is `gemini-2.5-flash` with a single fallback on an
availability failure.

## Security notes

- **No secrets in the repo or the browser.** `.env` is gitignored; the key is
  server-only; the logger redacts credentials before anything is written.
- **Helmet** sets a content-security policy that matches how the site is
  actually built — same-origin scripts and styles, self-hosted fonts, inline
  SVG, and `connect-src 'self'` so the browser can only call our own API. No
  external script or style origins, because there are none.
- **Bounded input:** a 32 KB body cap, a per-message character limit, strict
  validation, and CORS defaulting to same-origin.
- **Never trusted:** user input, query parameters, and model output are all
  treated as untrusted. Model output is escaped at render time in the browser.

## Testing

`npm test` runs 26 tests on Node's built-in runner (no framework) and needs no
key. They cover the public/private agent boundary, request validation, error
shapes, the conversation model (including the refusal to store a `system`
turn), bounded context, orchestration with the model stubbed, and secret
redaction.

**Not covered here:** a live model call. It requires a real key and a network
request, so the model is stubbed at its seam and the live path is exercised
manually via the dev harness. This is called out rather than papered over — a
passing suite does not claim the model itself was tested.

## Build status

| Phase | | State |
|---|---|---|
| 01 | Design system + landing page | **complete** |
| 02 | Frontend architecture + Gemini intelligence layer | **complete** |
| 03 | Authentication (login, signup, real sessions) | **complete** |
| 04 | Dashboard — the Command Centre | **complete** |
| 05 | Agent orchestration, tools, safety pipeline | **complete** |
| 06 | Specialist agent depth | in place; extends later |
| 07 | Field Guide knowledge base (curated, sourced) | **complete** — maps/live search deferred |
| 08 | Persistence (SQLite, durable) | **complete** |
| 09 | Security hardening + production config | foundations in place |
| 10 | Testing + deployment | foundations in place |

### What is mocked, and where it is labelled

| Thing | Status | Told to the user? |
|---|---|---|
| `src/js/auth.js` | **Real** — calls the backend; sessions in HTTP-only cookies | — (this is real now) |
| user / session / conversation / saved stores | **Real — SQLite, durable across restarts** | — (persistence is real now) |
| `mapService` | Not implemented; only real-coordinate maths works | Yes — throws with an explanation |
| Radar readouts | Illustrative | Yes — labelled on the page |
| Lagos map geometry | Abstract diagram, not to scale | Yes — labelled; coordinates are real |
| Chat without a key | Returns `AI_UNAVAILABLE` | Yes — honest error, composer would disable |
| Web search (grounding) | Real, but quota-blocked on the free tier | Yes — Artemis says she couldn't fetch current data |
| `url_parse` | Real structural analysis; **no** reputation/scan | Yes — result and reply both say "no live scan" |
| `lagos_discovery` | Curated data, not a live directory | Yes — provenance carried on every record |

## Notes for later phases

- `src/styles/main.css` uses `@import`, one round trip per file. Phase 10
  concatenates them in manifest order and serves one stylesheet.
- The frontend is served straight from `src/` in development. A production
  build (Phase 10) would emit a bundled `dist/` and point Express at it.
- Every file in `public/assets/logo/` is generated from
  `src/graphics/logo.js`. Edit the geometry there and regenerate; do not
  hand-edit the SVGs.
