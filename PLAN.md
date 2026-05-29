# Unified ICS Forms App — Migration & Architecture Plan

This plan merges the two existing projects in this workspace into a single, modular Node.js application with a Preact frontend. Both legacy apps stay intact during the migration; the new app lives in a new top-level folder and absorbs functionality incrementally.

- `icsbuilder/` — generates **ICS-205** (Incident Radio Communications Plan) forms. EJS UI, Postgres, pdf-lib, auth + passkeys, email verification.
- `mobile214/` — mobile-first **ICS-214** (Activity Log) tracker. EJS UI, Postgres, pdf-lib, auth + passkeys, CSRF, helmet, pino logging, fingerprinted Tailwind v4.

The unified app is named **`ics-forms`** and is built so that adding ICS-213, ICS-201, ICS-204, etc. is a drop-in plugin.

---

## 1. Goals & Non-Goals

### Goals
- One repository, one deployable service, one auth system, one database.
- **Backend:** plain JavaScript (Node.js + Express), no TypeScript.
- **Frontend:** **Preact** SPA (with `preact-router` and `@preact/signals`), served as static assets by Express. EJS is removed.
- **Modular forms:** each ICS form is a self-contained module that registers its routes, DB schema, validators, PDF renderer, and Preact UI screens.
- Preserve every feature already shipped in both apps (auth, passkeys, email verification, password reset, soft delete, CSRF, PDF generation, CSV import for 205 channels).
- Single Postgres schema with namespaced tables per form (`ics205_*`, `ics214_*`, …).
- Follow the global stack rules in `~/.claude/CLAUDE.md` (pino logging, no ORM, parameterized `pg` queries, no `console.*`, controllers/services/models split, conventional commits).

### Non-Goals
- No TypeScript, no Next.js, no SSR framework. Preact is shipped as a Vite-built SPA.
- No rewrite of the PDF templates or business logic — port them as-is.
- No data migration tooling for now (legacy DBs stay; new app gets fresh schema). A one-shot import script is optional later.

---

## 2. Target Architecture

```
ics-forms/
├── package.json
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── README.md
│
├── client/                          # Preact SPA (Vite)
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json                 # workspace child OR same package.json (see §6)
│   ├── public/
│   └── src/
│       ├── main.jsx
│       ├── app.jsx                  # Router, layout shell, auth guard
│       ├── api/                     # fetch wrappers (CSRF aware)
│       ├── auth/                    # login, register, forgot, reset, passkeys
│       ├── components/              # shared UI (buttons, modals, tables)
│       ├── layouts/
│       ├── pages/
│       │   ├── Dashboard.jsx
│       │   ├── Account.jsx
│       │   └── NotFound.jsx
│       ├── forms/                   # one folder per ICS form
│       │   ├── index.js             # registry (imports each form module)
│       │   ├── ics205/
│       │   │   ├── manifest.js      # {id, title, description, routes}
│       │   │   ├── List.jsx
│       │   │   ├── Edit.jsx
│       │   │   ├── Import.jsx
│       │   │   └── schema.js
│       │   └── ics214/
│       │       ├── manifest.js
│       │       ├── List.jsx
│       │       ├── Edit.jsx
│       │       └── schema.js
│       ├── signals/                 # @preact/signals stores (auth, toasts)
│       └── styles/
│           └── input.css            # Tailwind entry
│
├── src/                             # Express backend (plain JS)
│   ├── server.js                    # entry — binds port
│   ├── app.js                       # builds Express app, mounts modules
│   ├── logger.js                    # shared pino instance
│   ├── config/
│   │   └── index.js                 # reads process.env once
│   ├── db/
│   │   ├── index.js                 # pg Pool + query helper
│   │   └── migrations/              # numbered .sql files
│   │       ├── 0001_core.sql        # users, sessions, passkeys
│   │       ├── 0002_ics205.sql
│   │       └── 0003_ics214.sql
│   ├── middleware/
│   │   ├── auth.js                  # requireAuth, attachUser
│   │   ├── csrf.js                  # csrf-csrf double submit
│   │   ├── errorHandler.js
│   │   ├── rateLimit.js
│   │   └── security.js              # helmet, compression
│   ├── core/                        # cross-cutting domain (not form-specific)
│   │   ├── auth/
│   │   │   ├── controller.js
│   │   │   ├── service.js
│   │   │   ├── model.js
│   │   │   └── routes.js
│   │   ├── passkeys/
│   │   ├── email/                   # nodemailer wrapper
│   │   └── users/
│   ├── forms/                       # MODULAR ICS FORM PLUGINS (server side)
│   │   ├── registry.js              # discovers & mounts each module
│   │   ├── ics205/
│   │   │   ├── index.js             # exports { id, mount(router), migrations }
│   │   │   ├── controller.js
│   │   │   ├── service.js
│   │   │   ├── model.js
│   │   │   ├── validator.js
│   │   │   ├── pdf.js               # pdf-lib renderer
│   │   │   ├── csv-import.js
│   │   │   └── assets/
│   │   │       └── ics-205.pdf      # fillable template
│   │   └── ics214/
│   │       ├── index.js
│   │       ├── controller.js
│   │       ├── service.js
│   │       ├── model.js
│   │       ├── validator.js
│   │       ├── pdf.js
│   │       └── assets/
│   │           ├── ics-214.pdf
│   │           └── ics-214-page2.pdf
│   └── utils/
│
├── public/                          # built Preact bundle (Vite output) — served by Express
└── scripts/
    ├── migrate.js                   # runs migrations folder in order
    └── dev.js                       # concurrently runs API + Vite
```

### Request flow
1. Browser loads `index.html` (built by Vite, served by Express from `public/`).
2. Preact app calls JSON APIs under `/api/*`.
3. Express dispatches to `core/*` (auth, users, passkeys) or to a form module under `/api/forms/<formId>/*`.
4. PDF endpoints stream `application/pdf` directly; the SPA opens them in a new tab or triggers a download.

---

## 3. Modular Form Contract

Every ICS form ships as a server module **and** a client module that share an `id`.

### Server module (`src/forms/<id>/index.js`)
```js
module.exports = {
  id: 'ics205',
  title: 'ICS-205 Incident Radio Communications Plan',
  // SQL files applied in order; registry runs them after core migrations.
  migrations: [require('path').join(__dirname, 'migrations/0001_init.sql')],
  // Mounts /api/forms/ics205/* on the provided router.
  mount(router, deps) {
    const controller = require('./controller')(deps);
    router.get('/',           deps.requireAuth, controller.list);
    router.post('/',          deps.requireAuth, controller.create);
    router.get('/:id',        deps.requireAuth, controller.get);
    router.put('/:id',        deps.requireAuth, controller.update);
    router.delete('/:id',     deps.requireAuth, controller.remove);
    router.get('/:id/pdf',    deps.requireAuth, controller.pdf);
    router.post('/import',    deps.requireAuth, controller.importCsv);
  },
};
```

`src/forms/registry.js` reads every subfolder, requires `index.js`, runs its migrations, and mounts its router under `/api/forms/<id>`. Adding a new form is: drop a folder, restart.

### Client module (`client/src/forms/<id>/manifest.js`)
```js
import List from './List.jsx';
import Edit from './Edit.jsx';

export default {
  id: 'ics205',
  title: 'ICS-205 Radio Plan',
  icon: 'radio',
  routes: [
    { path: '/forms/ics205',          component: List },
    { path: '/forms/ics205/:id/edit', component: Edit },
  ],
};
```

`client/src/forms/index.js` imports every manifest, builds the router table, and feeds the dashboard a list of available form types.

---

## 4. Database Schema (consolidated)

Single Postgres database, single `pg.Pool`. Migrations are plain `.sql` files run in lexical order by `scripts/migrate.js`.

### Core (from both apps, merged)
- `users` — superset of both schemas (email-verified, reset tokens, current_challenge, created_at).
- `session` — `connect-pg-simple`.
- `passkeys` — unified shape (uses `credential_id TEXT PRIMARY KEY`, `public_key BYTEA`, transports array, counter, device_type, backed_up, name, last_used_at).

### ICS-205 (ported from `icsbuilder/db/init.js`)
- `ics205_forms`
- `ics205_radio_channels`

### ICS-214 (ported from `mobile214/db.js`, renamed for clarity)
- `ics214_forms` (was `events`)
- `ics214_entries` (was `updates`)
- Soft-delete columns preserved.

All form tables get a `user_id` FK and `created_at` / `updated_at` columns plus an `update_updated_at_column()` trigger.

---

## 5. Feature Parity Matrix

| Feature                                  | icsbuilder | mobile214 | Unified app |
|------------------------------------------|:----------:|:---------:|:-----------:|
| Email/password auth                      | ✅         | ✅        | ✅ (core/auth)
| Email verification                       | ✅         | ✅        | ✅
| Password reset                           | ✅         | ✅        | ✅
| WebAuthn passkeys                        | ✅         | ✅        | ✅ (unified table)
| Session store (pg)                       | ✅         | ✅        | ✅
| CSRF (double-submit)                     | ❌         | ✅        | ✅ (applied to all `/api` mutating routes)
| Helmet + CSP                             | ❌         | ✅        | ✅
| Compression                              | ❌         | ✅        | ✅
| Rate limiting                            | ✅         | ✅        | ✅
| Pino structured logging                  | ❌         | ✅        | ✅ (all routes; no `console.*`)
| Soft delete                              | ❌         | ✅        | ✅ (apply to all form tables)
| PDF generation (pdf-lib)                 | ✅ (205)   | ✅ (214)  | ✅ per-form module
| CSV channel import                       | ✅         | —         | ✅ (form module endpoint)
| Channel function presets                 | ✅         | —         | ✅ (form module config)
| Mobile-first UI                          | partial    | ✅        | ✅ (Preact + Tailwind UI)
| Print stylesheet                         | ✅         | —         | optional; PDF is primary output

---

## 6. Frontend (Preact) Details

- **Build tool:** Vite (`@preact/preset-vite`). Output goes to `public/` so Express serves it.
- **Routing:** `preact-router` (hash-free, `history` mode). 404 falls back to `index.html` from Express so SPA routes work on refresh.
- **State:** `@preact/signals` for auth user, toasts, and per-form drafts. No Redux.
- **Styling:** Tailwind CSS v4 + Tailwind UI patterns (matches CLAUDE.md). Single `input.css` → fingerprinted output via Vite (replaces the custom `scripts/fingerprint-css.js`).
- **API client:** thin `fetch` wrapper that:
  - injects CSRF token (read from a non-HttpOnly cookie set by `csrf-csrf`),
  - sends `credentials: 'include'`,
  - returns `{ data }` on success, throws `{ status, message }` on error (matches CLAUDE.md response shape).
- **Auth flow:** SPA calls `POST /api/auth/login`; on success the server sets the session cookie. Passkey ceremonies use `@simplewebauthn/browser` directly from Preact.
- **Forms UI:** Each form module owns its screens. The Dashboard pulls `GET /api/forms` (returns the registry manifest list) so newly added forms appear without frontend code changes — except they still need a manifest entry for routes/components.

### Package layout
A single `package.json` at the repo root is simplest given plain JS on both sides. Scripts:
```json
{
  "scripts": {
    "dev":        "node scripts/dev.js",
    "dev:api":    "node --watch src/server.js",
    "dev:web":    "vite",
    "build":      "vite build",
    "start":      "node src/server.js",
    "migrate":    "node scripts/migrate.js",
    "lint":       "eslint .",
    "test":       "node --test"
  }
}
```

---

## 7. Backend Details

- **Entry split:** `src/app.js` builds the app (testable, no `listen`); `src/server.js` calls `migrate` then `app.listen`.
- **Logging:** shared pino instance in `src/logger.js`; `pino-http` middleware logs every request. No `console.*` anywhere.
- **Error handling:** centralized `middleware/errorHandler.js`. Layers throw `Error` with `.status`; controller `try/catch` and call `next(err)`.
- **Validation:** lightweight hand-rolled validators per form module in `validator.js`. Stick to plain JS; no Zod/Joi unless a clear need arises.
- **Security:**
  - Helmet with CSP that allows the built Preact bundle from `'self'` (no `'unsafe-inline'` for scripts; Vite emits hashed bundles).
  - `csrf-csrf` double-submit cookie strategy applied to all `/api` non-GET routes except WebAuthn endpoints that already use challenge binding.
  - `trust proxy = 1` for correct client IPs.
  - `helmet` HSTS in production only.
- **Rate limits:** global limiter + stricter auth limiter (carry over both apps' numbers).
- **PDF:** `pdf-lib` per form module. Templates ship inside `src/forms/<id>/assets/`. Stream output; never write to disk.
- **Email:** unified `core/email/` wrapper around `nodemailer`, configured from env. Both apps already use nodemailer; pick one set of templates.

---

## 8. Migration Steps (incremental, low-risk)

Each step is a separately mergeable change. Use **conventional commits** (`feat:`, `chore:`, `refactor:`, etc.).

### Phase 0 — Scaffolding
1. Create `ics-forms/` at repo root. Do **not** delete `icsbuilder/` or `mobile214/` yet.
2. `npm init`, add deps: `express`, `pg`, `pino`, `pino-http`, `pino-pretty`, `helmet`, `compression`, `cookie-parser`, `express-session`, `connect-pg-simple`, `csrf-csrf`, `express-rate-limit`, `dotenv`, `nodemailer`, `bcryptjs`, `@simplewebauthn/server`, `pdf-lib`, `multer`, `csv-parse`.
3. Dev deps: `vite`, `@preact/preset-vite`, `preact`, `preact-router`, `@preact/signals`, `@simplewebauthn/browser`, `tailwindcss@^4`, `@tailwindcss/cli`, `eslint`.
4. Wire `src/app.js`, `src/server.js`, `logger.js`, `config/index.js`, `db/index.js`, `scripts/migrate.js`.

### Phase 1 — Core (no forms yet)
1. Port `0001_core.sql` from the two `init` scripts (unified `users` + `passkeys` + `session`).
2. Build `core/auth`, `core/users`, `core/passkeys`, `core/email` from the better of the two existing implementations (mobile214's `routes/auth.js` is closer to the target structure).
3. Add CSRF, helmet, compression, rate-limiters, error handler, request logger.
4. Stand up Preact shell: login/register/forgot/reset/account/dashboard pages. Verify end-to-end auth before touching forms.

### Phase 2 — ICS-214 module (smaller surface)
1. Add `src/forms/ics214/` migration + model + service + controller + pdf.
2. Port `routes/events.js`, `routes/pdf.js`, `middleware/eventOwnership.js`, and `forms/ics-214*.pdf` from `mobile214/`.
3. Add `client/src/forms/ics214/` (List, Edit). Confirm parity with mobile214 UX (mobile-first, soft delete with undo toast).

### Phase 3 — ICS-205 module
1. Add `src/forms/ics205/` migration + model + service + controller + pdf + csv-import.
2. Port `services/ics205-pdf.js`, `config/channel-functions.js`, `db/forms.js`, and `forms/ics-205.pdf` from `icsbuilder/`.
3. Add `client/src/forms/ics205/` (List, Edit, Import). Replace the EJS-driven channel table with a Preact component.
4. Port the JSON-file presets from `icsbuilder/data/*.json` either as seed data or as importable templates exposed through `GET /api/forms/ics205/templates`.

### Phase 4 — Polish & cutover
1. Add `docs/` notes per form (port `ICS-205-PDF-GENERATION.md`).
2. Update `Dockerfile` and `docker-compose.yml` (single service + Postgres).
3. Add minimal smoke tests with `node --test` for: auth happy path, form CRUD per module, PDF status 200.
4. Tag a 1.0.0 release; archive `icsbuilder/` and `mobile214/` (move to `/legacy/` or delete after a grace period — confirm with user before deletion).

---

## 9. Open Questions (confirm before Phase 0)

1. **Repo layout** — should `ics-forms/` replace the two existing folders in place, or live beside them until cutover? (Plan assumes side-by-side.)
2. **Tailwind major version** — v4 (mobile214) or v3 (icsbuilder)? Plan picks **v4**.
3. **Username field** — mobile214's `users` table has `username`; icsbuilder's does not. Plan keeps `username` as nullable for now and only enforces uniqueness on `email`.
4. **Passkey schema** — mobile214 uses `id TEXT PRIMARY KEY` + `BYTEA` public key; icsbuilder uses `SERIAL id` + `credential_id TEXT UNIQUE` + text public key. Plan adopts **mobile214's shape** (closer to `@simplewebauthn` conventions).
5. **Legacy data migration** — write a one-shot import script, or start fresh? Plan starts fresh; a script can be added if needed.
6. **Deployment target** — same Docker image both apps already use, or somewhere new?

---

## 10. Definition of Done

- `npm install && npm run migrate && npm run build && npm start` boots a single service on port 3000 that serves the Preact SPA and `/api/*`.
- Logging in, creating an ICS-205 and an ICS-214, and downloading both PDFs all work.
- Adding a new form requires only: a folder under `src/forms/`, a folder under `client/src/forms/`, and a server restart — no edits to `app.js` or the router table.
- Zero `console.*` calls; all logs go through pino. All SQL is parameterized. No ORM.
