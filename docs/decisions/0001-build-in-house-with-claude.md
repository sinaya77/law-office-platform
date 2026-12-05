# 0001 — Build in-house, with Claude as the developer

Date: 2026-12-03 · Status: accepted

## Decision
The office builds its own system instead of buying the JubaDigital proposal. Claude writes the code; a person from the office guides the work (priorities, testing with staff, accounts, release approval).

## Why
The office owns the code and data, pays no license, and can change the system at any time. Estimated build cost becomes a Claude subscription ($100–200/month), an outside security review before launch (approx. ₪8,000–15,000) and the guide's time (about 10–15 hours a week). Fallback if a human developer is preferred later: about 900–1,300 hours.

## Consequences
An outside security review is required before real client data enters the system. All work is recorded in this repository so nothing depends on chat history.
