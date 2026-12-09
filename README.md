# BriefReady

BriefReady turns a project description into a structured project brief, requirement review, checklist and clarification questions. It includes a dashboard, project saving, starter templates, English/Tamil/Hindi interface labels, print-to-PDF and share actions.

## Quick start

**Requirement:** Node.js 20 or newer. No npm packages are required for the server or UI.

1. Extract the `BriefReady.zip` archive.
2. On Windows, double-click `Start-BriefReady.bat`, or open PowerShell and use `Start-BriefReady.ps1`. On other systems, use the terminal instructions below.
3. Open a terminal in the extracted `BriefReady` folder.
4. Run:

   ```bash
   npm start
   ```

5. Open **http://localhost:4000** in your browser.

The backend API and frontend are served by the same local Node.js process. Projects are stored in `data/projects.json` and created automatically when the first project is saved.

## Windows PowerShell

```powershell
cd path\to\BriefReady
node --version
npm start
```

To stop the app, press `Ctrl + C` in the terminal.

## Development and tests

```bash
npm run dev       # restart server when files change (Node --watch)
npm test          # built-in Node test runner; no test dependency
npm run check     # syntax checks for app modules
```

## Main features

- Analyse project descriptions and classify detected information as Confirmed, Unclear, Missing or Rejected.
- Keep a rejected feature separate from other accepted requirements.
- Generate an editable brief, deliverables checklist and clarification questions.
- Answer or dismiss questions one at a time.
- Parse common budget formats (₹, Rs, USD, thousands, lakhs and crores) and date expressions in English, Tamil and Hindi.
- Save, list, open and delete projects using the local JSON repository.
- Use website, e-commerce, portfolio, SaaS, student app, booking, learning, restaurant and brand-identity templates.
- Select English, Tamil or Hindi for application labels and generated clarification questions.
- Print the brief or choose “Save as PDF” in the browser print dialog; share using the device share sheet or WhatsApp fallback.

## API endpoints

- `GET /api/health`
- `POST /api/analyse`
- `GET /api/templates?language=en|ta|hi`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id`
- `PATCH /api/projects/:id`
- `DELETE /api/projects/:id`

## Data and limitations

- This is a local-first MVP with a rule-based classifier. It is not an AI/LLM service and does not guarantee complete detection of every nuance.
- Tamil and Hindi classification uses a limited native-script keyword dictionary. Ambiguous or complex statements should be reviewed by a person.
- Relative date parsing uses the server's local timezone. The Hindi word “कल” is interpreted as tomorrow; ambiguous contexts need manual confirmation.
- The JSON repository serializes writes inside one Node process. It is intended for local use and a single server instance, not multi-instance production hosting.
- There is no user authentication, authorization, team sharing, database backup or encryption at rest. Do not store passwords, payment credentials or other secrets in project descriptions.
- The PDF action uses the browser's print dialog. Choose “Save as PDF” to create a PDF file.
- The two original ZIPs are included under `reference/` as read-only reference archives; the new application does not modify them.

## Project structure

```text
BriefReady/
├── server.mjs
├── package.json
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/server/
│   ├── analysis.mjs
│   ├── parsers.mjs
│   ├── store.mjs
│   └── templates.mjs
├── tests/
│   ├── analysis.test.mjs
│   ├── parsers.test.mjs
│   └── store.test.mjs
├── data/
│   └── projects.json (created at runtime)
└── reference/
    ├── frontend-reference.zip
    └── backend-reference.zip
```
