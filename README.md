# ICS Forms

Unified web app for ICS-205 (Radio Communications Plan) and ICS-214 (Activity Log) forms. Generates fillable PDFs.

---

## Prerequisites

- Node.js 22+
- PostgreSQL 14+

---

## Local setup

**1. Install dependencies**

```bash
npm install
```

**2. Configure environment**

```bash
cp .env.example .env
```

Edit `.env` — at minimum set `DATABASE_URL` and `SESSION_SECRET`:

```
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/ics_forms
SESSION_SECRET=any-long-random-string
```

Leave `SMTP_HOST` blank during development — the app will use [Ethereal](https://ethereal.email) and print email preview URLs to the console instead of sending real mail.

**3. Create the database**

```bash
createdb ics_forms
```

**4. Run migrations**

```bash
npm run migrate
```

**5. Build the frontend**

```bash
npm run build
```

**6. Start the server**

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000).

---

## Development mode

Runs the API with `--watch` and Vite dev server concurrently:

```bash
npm run dev
```

## Dev seed

npm run seed
Defaults to admin@example.com / password123. Override via env vars:


API listens on `:3000`, Vite on `:5173`. The Vite dev server proxies `/api/*` to the Express backend.

---

## Docker

```bash
docker compose up
```

The compose file starts the app and a Postgres container. Set `SESSION_SECRET` (and any SMTP vars) in a `.env` file or as environment variables before running.

---

## Tests

```bash
npm test
```

Smoke tests require `DATABASE_URL` to be set; they skip gracefully without one.
