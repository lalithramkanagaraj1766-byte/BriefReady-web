# BriefReady 2.0 — Local development build

BriefReady turns informal project ideas into structured briefs and requirements, then adds private workspaces, project review/version history, an Agent Smith assistant dock and matching dark/light themes.

## Run locally (Windows)

**Requirement:** Node.js 20 or newer. The local app uses Node.js built-ins and has no npm dependencies.

1. Extract the ZIP.
2. Open the extracted `BriefReady` folder.
3. Double-click `Start-BriefReady.bat`, or run `npm start` in that folder.
4. Open **http://localhost:4000**.
5. Create an account. The name entered during registration is used in the dashboard greeting and profile.

To stop the server, press `Ctrl + C` in the terminal.

### Other operating systems

```bash
node --version
npm start
```

### Development and tests

```bash
npm run dev       # restart on server-file changes
npm test          # built-in Node test runner
npm run check     # syntax-check all runtime modules
npm run backup:local # copy existing JSON runtime data into data/backups/
```

## What is implemented in this local build

### Existing BriefReady workflows
- Project request analysis and Confirmed / Unclear / Missing / Rejected classification.
- Source traceability, feature rejection/restoration and clarification questions.
- Editable brief, deliverables checklist and starter templates.
- English, Tamil and Hindi interface language options.
- Budget, currency and date parsing.
- Project create/list/open/update/delete.
- Copy, print-to-PDF and device sharing.

### Improvement 1 — account and workspace isolation
- Registration and login with password hashing using Node.js `scrypt`.
- Session cookies marked HttpOnly and SameSite=Lax; Secure is enabled in production mode.
- A personal workspace and owner membership are created during local registration.
- Projects are scoped to the active workspace on the server.
- Owner/editor/viewer roles and role checks for write operations.
- Owners can add an already-registered local account to their workspace, and a user can switch between workspaces.
- Login attempt and registration rate limits are applied in-process.

**Local-mode limitation:** The local build does not send email verification or password-reset messages and does not provide Google OAuth. Registration is activated immediately because no mail provider is configured. The JSON account/session store is intended for one local Node process, not a public production authentication service.

### Improvement 2 — requirement intelligence and Agent Smith
- The deterministic analysis engine remains the fallback.
- When an OpenAI-compatible LLM API key is configured, `/api/analyse` requests structured gap detection, questions and 2–5 creative suggestions.
- LLM provider calls are server-side; the key is not sent to the browser.
- Invalid or unavailable LLM analysis falls back to the deterministic engine.
- Agent Smith is docked at the bottom-right and has account/workspace-scoped server-side conversation history.
- Without an LLM key, Agent Smith returns a local fallback response. It is not a locally trained model.

### Improvement 3 — project lifecycle
- Each meaningful project change records an immutable snapshot version with an author/time/summary.
- Submit-for-review and owner approval / change-request workflow.
- Project comments.
- Share links are scoped to one project version and expire; owners/editors can revoke them.
- Restore an earlier project version.
- Q&A records remain in the saved analysis snapshot.

### Design
- Dashboard layout inspired by the two supplied reference images.
- Dark theme: midnight navy/black with purple and electric-blue accents.
- Light theme: white/lavender with matching accent colours.
- The theme switcher applies across the app and persists in the browser.
- Dashboard greeting, avatar initials and profile display name come from the registered user's name, not a hardcoded person.
- Responsive layout includes a mobile sidebar and compact Agent Smith panel.

## Optional LLM setup

1. Copy `.env.example` to `.env` in this folder.
2. Add your provider key and (optionally) model/base URL:

```env
LLM_API_KEY=your_provider_key
LLM_BASE_URL=https://api.openai.com/v1/chat/completions
LLM_MODEL=gpt-4o-mini
```

3. Restart the server.

The configured endpoint must support the OpenAI-compatible Chat Completions request/response format. Provider charges and rate limits depend on your provider account. Without `LLM_API_KEY`, the application still runs in rule-based/local-assistant mode.

## Local data files

Created automatically in `data/`:
- `projects.json` — saved briefs, project snapshots, comments, approvals and share-link records.
- `accounts.json` — local account metadata, scrypt password hashes, workspaces, memberships and session token hashes.
- `assistant.json` — assistant messages scoped to user and workspace.

Run `npm run backup:local` to copy any existing runtime files into a timestamped folder under `data/backups/`. To restore, stop the server and copy the chosen backup files back into `data/` (or the file paths configured in `.env`). These runtime data files and backups are excluded from Git. This is a manual local backup utility, not an automated production database backup. Do not place production customer data in this local JSON mode.

## Production hardening status — important

This ZIP is a runnable local development build, **not a finished production SaaS deployment**. The following still require external service setup and integration before a public launch:

- Supabase Auth email verification / password reset / Google OAuth.
- Connecting the application runtime to managed PostgreSQL (the SQL migration below defines the proposed schema/RLS foundation; it is not wired into the local JSON runtime).
- Running the RLS tests against a real Supabase project with separate user accounts.
- Managed provider backups and tested disaster recovery.
- Production email delivery for invitations and verification.
- HTTPS hosting, production environment variables, monitoring and load testing.
- Formal security review before storing confidential customer data.

The local account layer enforces workspace-scoped access in the application/API and is useful for local testing. Do not describe it as database-enforced RLS. Similarly, encryption at rest depends on the storage/hosting environment; do not claim end-to-end encryption. The server-side LLM receives the project text when enabled.

### Supabase schema foundation

`supabase/migrations/0001_workspace_platform.sql` defines tables for workspaces, members, invites, projects, versions, questions/answers, comments, approvals, activity logs, share links and assistant conversations, with RLS policies and an automatic personal-workspace provisioning trigger. Apply it to a fresh Supabase project only after reviewing it and configuring Supabase Auth. The current server does not yet connect to Supabase.

## API endpoints

Public/local:
- `GET /api/health`
- `GET /api/auth/me`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/templates?language=en|ta|hi`
- `POST /api/analyse` (rule-based by default; LLM-enhanced when configured)
- `GET /api/share/:token` (one version-scoped public share)

Authenticated:
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id`
- `PATCH /api/projects/:id`
- `DELETE /api/projects/:id`
- `GET /api/projects/:id/versions`
- `POST /api/projects/:id/review`
- `POST /api/projects/:id/approval`
- `POST /api/projects/:id/comments`
- `POST /api/projects/:id/share`
- `DELETE /api/projects/:id/share/:token`
- `POST /api/projects/:id/restore`
- `GET /api/workspace`, `GET /api/workspaces`, `POST /api/workspace/switch`, `POST /api/workspace/invites`
- `GET /api/assistant/history`, `POST /api/assistant`, `DELETE /api/assistant/history`

## Project structure

```text
BriefReady/
├── server.mjs
├── package.json
├── .env.example
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/server/
│   ├── accounts.mjs
│   ├── assistant.mjs
│   ├── analysis.mjs
│   ├── parsers.mjs
│   ├── store.mjs
│   └── templates.mjs
├── tests/
├── scripts/backup-local.mjs
├── supabase/migrations/0001_workspace_platform.sql
├── data/ (runtime files created here)
└── reference/ (original frontend/backend reference ZIPs)
```
