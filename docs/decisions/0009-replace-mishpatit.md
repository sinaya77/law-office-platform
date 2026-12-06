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
