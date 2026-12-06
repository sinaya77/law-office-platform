# Changelog

Newest first. One entry per working session.

## 2026-12-06 — Session 3c: architecture decisions and Tali's Mishpatit answers
- Decision 0010: three environments (development, staging on the office Azure early, production after the security review); all accounts owned by the office (GitHub organization, Microsoft 365 sign-in, Azure); web chat page for bot development; real WhatsApp number via an office member's Meta account or 360dialog (open).
- Decision 0009 updated with Tali's answers: Mishpatit holds case management, documents, communication notes, invoices and receipts, templates, HR documents, working hours and reports; all current and past clients are there; monthly payment, notice terms to check; closed cases kept 7+ years, nothing deleted in practice.
- Decision 0010 extended: admin account on Microsoft 365, Claude Team plan for development, Claude in Phase II only (API, per-use).
- Roadmap and open questions updated (export questions for Mishpatit and Nir, volumes, reports in use, HR and hours).

## 2026-12-06 — Session 3b: replacing Mishpatit
- Decision 0009: this platform replaces Mishpatit as the office's system of record. Spec references to Mishpatit now mean this platform.
- Roadmap: document storage, backups and migration from Mishpatit added. Open questions: what the office uses in Mishpatit, export options, volumes, contract notice period, retention rules.

## 2026-12-06 — Session 3: Tali's complete spec
**Changed**
- Source of truth is now Tali's complete spec (64 pages): `docs/spec/workflow-tali-dayan-complete.md`. Version 1.1 marked superseded.
- Office settings: 12 case types (5 main + 7 more) with dual-track flags; all client messages replaced with Tali's final wording; office signature in Hebrew and Russian; new texts for missed calls, committees (with the representing lawyer), reschedules, temporary disability, insurer, releases, court fee, court case, general disability (Hebrew + Russian), appeal and closing; reminder intervals.
- Engine: signature appended to every templated client message in the text's language; two-tier case-type menu in the bot; lawyer confirms the legal classification at opening and the dual track follows it; reschedule request sends the acknowledgement message.
- `CLAUDE.md` rewritten for the complete scope, with new rules (no automatic settlement or closing, urgent alerts stay open until handled, no requests for documents on file, phone confirmation is not service, no copying other clients' facts). New `docs/roadmap.md`. Decision 0008. README and open questions updated.
- Prototype updated separately: stage 0 calls panel, new classification, final texts, stages 12–18 screen, general disability 1–13 screen, urgent alerts on the dashboard.
- 21 tests passing.

**Not yet**
- Stages 0, 12–18 and general disability exist only in the prototype; see `docs/roadmap.md` for the suggested order.

**Next session (suggested)**
- Run WhatsApp against Meta's test number, then build the shared mechanisms (urgent alerts with a handled state, per-exam tracking, committees per medical field, reminder scheduler).

## 2026-12-05 — Session 2: real WhatsApp through Meta's test number
**Built**
- Meta webhook at `/webhooks/whatsapp`: subscription handshake (verify token), signature check (`X-Hub-Signature-256`), parsing of text, buttons, documents, images, audio and video; delivery statuses ignored.
- Office chosen by the receiving phone number id (`WHATSAPP_ROUTES`), ready for more offices.
- Each message id handled once (Meta retries). WhatsApp profile name kept on the lead.
- Per-service switch: `MESSAGING_MODE=live` with everything else on stand-ins. `.env` loaded automatically.
- Live sender checked against a fake Meta server in tests. 18 tests passing.
- Setup guide for the office: `docs/setup/whatsapp-test-number.md`. Decision 0007.

**Not yet**
- Downloading media from Meta; message templates for office-initiated messages after 24 hours.
- Tested against the real Meta service (waits for the guide to run the setup).

**Next session (suggested)**
- Run the setup guide together and fix whatever the real service shows; then start the web screens.

## 2026-12-05 — Session 1: project memory and backend core
**Built**
- Project memory: `CLAUDE.md`, Tali's 12-stage spec, decisions 0001–0006, open questions.
- Multi-office storage (every record has `office_id`), Tali's office settings in `offices/tali-dayan.json`.
- Workflow engine driven by settings; work-accident track covers stages 4–11 plus the entry to stage 12. Lawyer approval enforced for filings and legal letters.
- WhatsApp intake bot (stage 1): greeting, 5 languages, 7 practice areas, area questionnaires, hand-off to a person, alert to Nofar.
- Leads and meetings (stages 2–3): call log, meeting booking with Tali's message, reminders the day before, accept/decline, opening a case with missing-document list and lawyer assignment.
- Document intake (stage 4): basic matching of incoming files; unknown files go to a person.
- Government scan (stages 6, 8, 9): routes recognition, rejection, document requests, committee summonses, reschedules and protocols to the case; anything that doesn't fit goes to a lawyer.
- Billing (stage 10): fee from the agreement, VAT, Nofar's review, payment request, reminders with escalation, tax invoice-receipt.
- Mock connectors for WhatsApp, calendar, NII representatives' site, Net HaMishpat, invoicing. Live WhatsApp sender written, untested.
- HTTP API, demo script, 10 passing tests.

**Not yet**
- Web interface (the clickable prototype exists separately as an artifact).
- Real sign-in and permissions (header-based actor for development).
- Stage 12 damages calculation and demand letter content; stage 11 monthly reminder scheduler.
- Translations of bot messages beyond Hebrew (falls back to Hebrew).
- PostgreSQL, hosting, live connectors.

**Next session (suggested)**
- Connect Meta's WhatsApp test number so the guide, Nofar and Tali can try the bot on their phones.
