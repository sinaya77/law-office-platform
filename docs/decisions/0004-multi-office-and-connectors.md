# 0004 — Built for many offices; outside services behind connectors

Date: 2026-12-05 · Status: accepted

## Decision
1. Every table carries `office_id`; every query is scoped to one office.
2. Office settings (branding, languages, practice areas, questionnaires, document lists, message texts, workflow stages, fee percentage, offices, lawyers) live in `offices/<id>.json`. Tali's 12 stages are the first workflow template (`work_accident`).
3. Each outside service has a connector with `mock` and `live` versions, chosen by `CONNECTORS_MODE` (default `mock`).

## Why
So the system can be offered to other offices without rewriting it, and so development and tests never touch real services or real client data.
