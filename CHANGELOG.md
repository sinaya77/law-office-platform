# Changelog

Newest first. One entry per working session.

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
