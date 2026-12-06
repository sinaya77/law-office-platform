# 0008 — Scope follows Tali's complete spec; shared mechanisms first

Date: 2026-12-06 · Status: accepted

## Decision
- Tali's complete spec (stages 0–18, general disability נ״כ 1–13, cross-cutting requirements) replaces version 1.1 as the source of truth: `docs/spec/workflow-tali-dayan-complete.md`.
- Case classification follows the spec: five main types and seven additional ones. The lawyer confirms the legal classification at opening; the dual track (road or employer liability) follows the confirmed type.
- Every templated client message ends with the office signature in the language of the text. Russian is provided for general-disability opening; other texts fall back to Hebrew.
- The spec asks not to duplicate mechanisms across tracks. Documents, languages, exams, committees, reschedules, billing and alerts are built once and used by every workflow. General disability and insurance/court become new workflows in the office settings, built on those shared mechanisms.
- Rules added to `CLAUDE.md`: no automatic settlement, no automatic case closing, do not request documents already on file, urgent alerts stay open until handling is recorded, phone confirmation is not lawful service.

## Open
The spec names "משפטית" as the central case system. Whether this platform integrates with it or replaces it decides the architecture; see `docs/open-questions.md`.
