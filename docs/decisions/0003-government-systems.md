# 0003 — Government systems: one office PC agent, official interface where one exists

Date: 2026-12-03 · Status: accepted, pending answers from the authorities

## Decision
- **Net HaMishpat**: use the Courts Administration's official SOAP interface. It authenticates with the lawyer's smart card (client certificate from Comsign or Personal ID) and returns decisions, documents, proceedings, pleadings, protocols and hearings for the lawyer's cases.
- **National Insurance representatives' site**: there is no API. A small agent (Playwright) runs on an office computer with the card reader and reads new items after a staff member logs in each morning.
- Both use the same smart card, so one agent on one PC serves both after one login.
- The system never stores the card PIN.

## Open
- Ask the Courts Administration whether an office's own system can be approved for the interface (the spec is written for software houses).
- Ask National Insurance in writing whether automated reading is permitted. The NII sync is not built until the answer is yes.
- Fallback for Net HaMishpat: read the site after login, as with NII.

## In code
`src/connectors/mezaytzim.js` and `src/connectors/netHamishpat.js` expose the same `fetchNewItems()` shape; only mocks exist today.
