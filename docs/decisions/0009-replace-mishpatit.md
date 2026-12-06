# 0009 — This platform replaces Mishpatit as the central case system

Date: 2026-12-06 · Status: accepted

## Decision
The office uses Mishpatit (משפטית) today and wants to replace it: it is outdated, costly, and does part of what this platform does. This platform becomes the office's **system of record**: client and case cards, documents, decisions, correspondence and the action log.

Wherever Tali's spec says "save in Mishpatit" or "pop up the client card in Mishpatit", read it as this platform.

## Consequences
- **Document storage** becomes a core part of the platform, not an add-on: every file kept per case, encrypted, versioned, searchable, with retention under the law and daily backups.
- **Caller and sender recognition** (stage 0, WhatsApp) looks up clients in this platform.
- **Migration** from Mishpatit is a project of its own: clients, cases, documents, history, deadlines and open tasks. It needs an export from Mishpatit, a mapping to our model, test imports with checks, and a cut-over date.
- **Parallel run**: Mishpatit stays read-only for a period after cut-over, so nothing is lost while staff move over.
- **Everything Mishpatit does today that the office still needs** must exist here before cut-over. That list has to come from the office (see open questions).
- Data protection obligations move to us: access control by role, encryption, backups, audit log, secure deletion. The outside security review (decision 0001) must happen before migration.

## Update — Tali's answers (2026-12-06)
**What the office uses in Mishpatit today** — all of it must exist here, or in a connected service, before cut-over:
- Case management, with all client documents stored there.
- Notes recording communication with clients.
- Accounting: issuing invoices and receipts.
- Document templates.
- HR documents (employee files).
- Staff working-hours tracking.
- Periodic reports, office-management reports and client-management reports.

**Data:** all current and past clients are in Mishpatit. Import is possible; options are to consult Mishpatit and to work with the office's IT person, Nir, on the transfer.

**Contract:** paid monthly, possibly renewed yearly; the notice terms need checking.

**Retention:** closed cases are kept at least 7 years (to Tali's recollection), and in practice nothing is deleted. The migration therefore includes every past client and document, and the platform's default is to keep, with deletion only by an explicit, logged office decision.

**Consequences of the answers**
- Invoices and receipts stay with a licensed Israeli invoicing service behind the invoicing connector (it handles tax-authority allocation numbers and numbering), not hand-rolled.
- Working hours and HR documents are new modules not in Tali's spec; they come after the case workflow, and an off-the-shelf HR/attendance service behind a connector is an option to weigh.
- Reports become a module built on the action log and billing data.
