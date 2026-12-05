# Law Office Platform — project brief for Claude

Read this first, every session. Then read `CHANGELOG.md` (latest entry) and `docs/open-questions.md`.

## What this is
A case-management and automation system for Israeli law offices that handle National Insurance (ביטוח לאומי, "מל״ל") and personal-injury claims. The first office is **Tali Dayan Law Office (טלי דיין חברת עורכי דין)**, Ashkelon and Sderot. The system must later serve other offices, so nothing office-specific is hard-coded.

Claude is the developer. A person from the office (the "guide") sets priorities, tests with staff, holds every account and approves each release.

## Non-negotiable rules
1. **No real client data** in this repository, in tests, in seed data or in prompts. Use invented names and numbers only.
2. **Lawyer approval** before any substantive legal action: filing a claim, sending a demand letter, submitting a letter at end of temporary disability. The engine enforces this; never bypass it.
3. **Every record belongs to an office** (`office_id`). No query may read across offices.
4. **Office settings are data, not code**: branding, languages, practice areas, questionnaires, document lists, message texts, workflow stages, fee percentages live in `offices/<office>.json`.
5. **Every outside service sits behind a connector** with a `mock` and a `live` implementation (`src/connectors/`). Development and tests use mocks. Switching is configuration.
6. **Never store secrets** (tokens, passwords, smart-card PINs) in the repo. Use environment variables; see `.env.example`.
7. **Hebrew, right-to-left** user interface. Code, identifiers and comments in English.
8. Log every action with who did it: `system`, `nofar` (intake/billing), `tali` (accepts representation, assigns lawyer), `lawyer`, `client`.

## Roles (Tali's office)
- **Tali** — meets clients, accepts representation, assigns the responsible lawyer.
- **Nofar** — leads, scheduling, scanning documents, billing.
- **Lawyer** — legal handling and approvals.
- **System** — automation and tracking.

## Workflow
Tali's spec, version 1.1, 12 stages: `docs/spec/workflow-tali-dayan-v1.1.md`. The work-accident track is encoded in `offices/tali-dayan.json` under `workflows`. General disability, disabled child and standalone road accidents are not specified yet.

## Outside systems
| System | Route | Status |
|---|---|---|
| WhatsApp | Meta WhatsApp Cloud API. Dev: Meta's free test number (up to 5 verified recipients) + mock | webhook and live sender built, not yet run against Meta; setup guide in `docs/setup/whatsapp-test-number.md` |
| National Insurance representatives' site (מייצגים) | No API. An agent on an office PC with the lawyer's smart card reads the site after a morning login | mock built; terms of use to confirm with NII |
| Net HaMishpat | Official SOAP interface, smart-card client certificate. Built for software houses | mock built; ask Courts Administration about approval |
| Outlook calendar/mail | Microsoft Graph | mock built |
| Invoicing | Israeli invoicing service with API | not started |
| Transcription | Azure AI Speech (he-IL) + summary model | not started |

## Tech
- Runtime: Node.js 22, zero dependencies for now (built-in `node:sqlite`, `node:http`, `node:test`). This was chosen because the build session had no package access; it keeps the core portable.
- Planned: PostgreSQL in production (Azure Israel Central is the main recommendation; an Israeli VPS is the cheaper fallback), a web UI in React/Next.js. The storage layer (`src/db.js`) is the only file that should change when moving to PostgreSQL.

## Commands
- `npm test` — run all tests (must pass before every commit)
- `npm start` — API on http://localhost:3000
- `npm run demo` — walk one invented client through stages 1–10 in the terminal

## How we work
- One small feature per session. Write or update a test first.
- End every session by updating `CHANGELOG.md`, adding a file under `docs/decisions/` for any decision, and updating `docs/open-questions.md`.
- Commit messages in English, imperative mood.
