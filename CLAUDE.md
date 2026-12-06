# Law Office Platform — project brief for Claude

Read this first, every session. Then read `CHANGELOG.md` (latest entry), `docs/roadmap.md` and `docs/open-questions.md`.

## What this is
A case-management and automation system for Israeli law offices that handle National Insurance (ביטוח לאומי, "מל״ל"), personal-injury, insurance and court claims. The first office is **Tali Dayan Law Office (טלי דיין חברת עורכי דין)**, Ashkelon and Sderot. The system must later serve other offices, so nothing office-specific is hard-coded.

This platform **replaces Mishpatit (משפטית)**, the office's current case system, and becomes the system of record for clients, cases, documents, decisions and correspondence (decision 0009).

Claude is the developer. A person from the office (the "guide") sets priorities, tests with staff, holds every account and approves each release.

## Source of truth
Tali's complete spec: `docs/spec/workflow-tali-dayan-complete.md` (stages 0–18, general disability נ״כ 1–13, cross-cutting requirements). Version 1.1 is kept only for history. Build status per stage: `docs/roadmap.md`. Clickable prototype of every stage: https://claude.ai/artifact/6zJNNhogQS9gNWjPbR3CjF (a separate artifact, not in this repo).

## Non-negotiable rules
1. **No real client data** in this repository, in tests, in seed data or in prompts. Invented names and numbers only.
2. **Lawyer approval** before any substantive legal action: filings, appeals, demand letters, counter-demands, settlement documents, statements of claim, court filings, financial demands. The engine enforces this; never bypass it.
3. **The system never agrees to a settlement and never closes a case by itself.** It records amounts, terms, dates and the client's consent; a lawyer decides.
4. **Urgent alerts** (settlement offers, reschedule requests the day before or on the day of a committee, urgent court decisions, failed filings) stay open until someone records what was done. Marking "read" is not enough.
5. **Do not ask a client for a document already on file** that meets the requirement.
6. **Phone confirmation is not lawful service.** Defence deadlines count only after a lawyer verifies service.
7. **Never copy another client's facts** into a document. Past cases are used for method and templates only.
8. **Every record belongs to an office** (`office_id`). No query may read across offices.
9. **Office settings are data, not code**: branding, languages, case types, questionnaires, document lists, message texts, signature, workflow stages, reminder intervals, fee percentages live in `offices/<office>.json`.
10. **Every outside service sits behind a connector** with `mock` and `live` versions (`src/connectors/`). Tests use mocks. Switch per service with `<NAME>_MODE`.
11. **Never store secrets** (tokens, passwords, smart-card PINs) in the repo. Environment variables only; see `.env.example`.
12. **Hebrew, right-to-left** user interface. Every templated client message ends with the office signature in the language of the text. Code, identifiers and comments in English.
13. **Shared mechanisms, no duplicates**: documents, languages, exams, committees, reschedules, billing and alerts are built once and used by every track.
14. Log every action with who did it: `system`, `nofar` (secretary: intake, scheduling, scanning, billing), `tali` (accepts representation, classifies, assigns lawyer), `lawyer`, `client`.

## Roles (Tali's office)
- **Tali** — meets clients, accepts representation, confirms legal classification, assigns the responsible lawyer.
- **Nofar / secretary** — calls and leads, scheduling, scanning, chasing documents, committee reschedules, insurer and defendant phone checks, court fees, billing.
- **Lawyer** — legal handling, approvals, committee representation, negotiations, court.
- **System** — automation, tracking, alerts.
- **Client** — information, signatures, documents, exam dates.

## Tracks
- **Infrastructure and intake (0–4):** central number, bot, leads, meeting, case opening, document collection.
- **Work and road accidents, insurance, courts (5–18):** NII claims and committees, billing, temporary disability, dual track (road / employer liability), damages calculation, insurer follow-up, settlement, releases, statement of claim, court fee and filing, service and court decisions. Engine covers 4–11 (`offices/tali-dayan.json` → `workflows.work_accident`); 12–18 are in the prototype.
- **General disability (נ״כ 1–13):** per-exam tracking, draft and lawyer call, filing, committees per medical field with urgent reschedules, preparation, protocols, weighted disability helper, incapacity, final decision, appeal, fees, end of temporary, closing. Prototype only.
- Not specified yet: stage 19 (after defence), compensation payout and closing, full tracks for employer liability, disabled child, students, private policies, nursing, loss of working capacity.

## Case types (stage 1)
Main: work+road accident, work+employer liability, work accident only, road accident only, general disability. More: work disability, disabled child, sidewalk accident, student accidents, private policy, NII rights, other. The lawyer confirms the classification at opening (`confirmedArea`); the dual track follows it.

## Outside systems
| System | Route | Status |
|---|---|---|
| Mishpatit (משפטית) | The office's current case system (cases, documents, notes, invoices, templates, HR, hours, reports); **this platform replaces it** (decisions 0009). Spec references to Mishpatit mean this platform | migration not started; export to explore with Mishpatit and Nir (office IT) |
| Telephony | Cloud PBX, one central number for calls and WhatsApp | not started |
| WhatsApp | Meta WhatsApp Cloud API. Dev: Meta's free test number (up to 5 verified recipients) + mock | webhook and live sender built, not yet run against Meta; guide in `docs/setup/whatsapp-test-number.md` |
| National Insurance representatives' site (מייצגים) | No API. Agent on an office PC with the lawyer's smart card reads the site after a morning login | mock built; terms of use to confirm with NII |
| Net HaMishpat | Official SOAP interface, smart-card client certificate; written for software houses | mock built; ask Courts Administration about approval |
| Outlook calendar and email | Microsoft Graph | mock built (calendar) |
| Invoicing | Israeli invoicing service with API | mock built |
| Transcription | Azure AI Speech (he-IL) + summary model | not started |

## Tech
- Runtime: Node.js 22, zero dependencies for now (built-in `node:sqlite`, `node:http`, `node:test`), chosen because the build session had no package access.
- Planned: PostgreSQL in production (Azure Israel Central is the main recommendation; an Israeli VPS is the cheaper fallback), web UI in React/Next.js from the prototype. `src/db.js` is the only file that should change when moving to PostgreSQL.

## Commands
- `npm test` — all tests (must pass before every commit)
- `npm start` — API on http://localhost:3000
- `npm run demo` — one invented client through stages 1–10 in the terminal

## How we work
- One small feature per session. Write or update a test first.
- When Tali's spec changes: update `docs/spec/`, the office settings, `docs/roadmap.md`, this file, and the prototype.
- End every session by updating `CHANGELOG.md`, adding a file under `docs/decisions/` for any decision, and updating `docs/open-questions.md` and `docs/roadmap.md`.
- Commit messages in English, imperative mood.

## Environments and accounts (decision 0010)
Development (invented data, mocks) → staging (office Azure, Israel Central, invented data, real services in test mode) → production (real clients, after the security review). Every account belongs to the office, never to a person. Bot development uses the web chat page; no personal Facebook account is required.
