# KaryaOS (Karya)

Store operations for a multi-store retail business: delegated tasks, issue tickets and recurring
photo-evidence checklists, with approvals, SLA tracking and org-wide performance reporting.
Live at [karyaos.in](https://karyaos.in).

The point is not only to log work but to prove it was done on site and on time. See
[PRODUCT.md](PRODUCT.md) for users, principles and positioning.

## What it does

- **Delegations (tasks)**: assign work with due dates, priority, attachments, comments and
  recurring series. A board and a list view.
- **Tickets**: structured issues with TAT/SLA, a verification step and attached checklists.
- **Checklists**: one-off templates or recurring store schedules that create runs automatically.
  Items can require a minimum number of photos, and can insist on live camera capture instead of
  gallery uploads.
- **Approvals**: a non-verifier moves work forward with a required remark. A verifier (PC/Admin)
  approves or sends it back with a note. Every step is kept in the audit trail.
- **WhatsApp intake**: a message forwarded to the business number (Meta or DoubleTick webhook) is
  turned into a delegation or ticket by Gemini. Missing fields are asked for in the chat.
- **People**: stores, departments, custom roles, leave and holidays, and access requests.
- **Reporting**: scores, a score explorer, the BI dashboard (`/admin/bi`), audit and compliance
  reports, approval TAT, and system health.
- **Alerts**: an in-app inbox with live updates, web push, store-app push and urgent emails.

## Roles

| Role | Sees |
|---|---|
| `ADMIN`, `PC` | Whole organisation, verify and approve, admin area |
| `SENIOR`, `MANAGER` | Their store or department |
| `AGENT`, `USER` | Their own work |

## Stack

| Part | Folder | Built with |
|---|---|---|
| API | `server/` | Node 22, Express, TypeScript, Drizzle ORM, MariaDB 10.11 (MySQL), Redis, Socket.IO |
| Web app | `client/` | React 19, Vite, Tailwind CSS v4, TanStack Query, Recharts |
| Store app | `client/android`, `client/ios` | Capacitor wrapper around the live site |
| MCP server | `mcp/` | Read-mostly KaryaOS tools for Claude, run as one signed-in person |
| Expo app | `mobile/` | Separate React Native (Expo) app. Not the published store app. |
| Deploy | `deploy/`, `.github/workflows/` | GitHub Actions to a CloudPanel VPS, PM2 |

Production MariaDB has no `LATERAL` joins, so write SQL that works without them.

## Run it locally

You need Node 22, a MySQL or MariaDB database, and Redis (used for presence, the query cache,
rate limits and Socket.IO).

**API** (`server/`)

```bash
cd server && npm install
```

Copy `server/.env.example` to `server/.env` and fill it in. Never commit `.env`.

```bash
npm run db:migrate
```

```bash
npm run seed:admin
```

```bash
npm run dev
```

**Web app** (`client/`)

```bash
cd client && npm install
```

Copy `client/.env.example` to `client/.env` and fill it in.

```bash
npm run dev
```

The web app runs at `http://localhost:5173`.

## Checks

CI runs these on every push and every pull request to `main`. Run them yourself before you push.

| Folder | Commands |
|---|---|
| `server/` | `npx tsc --noEmit`, `npm run build` and `npm test` |
| `client/` | `npm run lint`, `npm test` and `npm run build` (the build includes `tsc -b`) |

`server/` also has `npm run test:integration`. It needs a separate database that it is allowed
to fill.

## Useful server scripts

| Script | Does |
|---|---|
| `db:generate` / `db:migrate` | Create, then apply, a Drizzle migration. Don't edit generated migrations by hand. |
| `seed:admin`, `reset:password` | Create the first admin, or reset someone's password |
| `seed:demo` | Load demo data into a local database |
| `backup:data`, `backup:full`, `backup:uploads` | Nightly offsite copies of data and photos |
| `backup:restore-check` | Prove the latest backup can be restored |

## Deploy

Every merge to `main` starts the Deploy workflow. It runs the same checks as CI, uploads the build
to the VPS, runs database migrations and switches PM2 to the new version. Setup, rollback and day-to-day running are covered in
[docs/CICD_DEPLOYMENT.md](docs/CICD_DEPLOYMENT.md). After each release, go through
[docs/POST_DEPLOY_CHECK.md](docs/POST_DEPLOY_CHECK.md).

## More docs

| Doc | Covers |
|---|---|
| [PRODUCT.md](PRODUCT.md) | Who uses it, why it exists, product principles |
| [docs/CICD_DEPLOYMENT.md](docs/CICD_DEPLOYMENT.md) | VPS, Nginx, SSL, DNS, GitHub Actions, rollback |
| [docs/POST_DEPLOY_CHECK.md](docs/POST_DEPLOY_CHECK.md) | What to check after a release |
| [docs/MOBILE_APP.md](docs/MOBILE_APP.md) | Building the Android and iPhone app, push setup |
| [docs/EMAIL_DELIVERABILITY.md](docs/EMAIL_DELIVERABILITY.md) | SPF, DKIM and DMARC so emails avoid spam |
| [docs/SECURITY_HEADERS.md](docs/SECURITY_HEADERS.md) | Content Security Policy and other headers |
| [docs/quotation-hosting.md](docs/quotation-hosting.md) | Hosting cost comparison |
| [docs/quotation-gemini-whatsapp.md](docs/quotation-gemini-whatsapp.md) | Gemini and WhatsApp running costs |
| [mcp/README.md](mcp/README.md) | The KaryaOS MCP server and its tools |
| [client/CLAUDE.md](client/CLAUDE.md) | UI and Tailwind conventions for the web app |
