# Law Office Platform

Case management and automation for Israeli law offices handling National Insurance, personal-injury, insurance and court claims. First office: Tali Dayan Law Office.

**Status:** backend core in development mode, following Tali's complete spec (stages 0–18 and general disability 1–13). The engine covers intake through fee collection (stages 1–11); the other stages exist in the clickable prototype. Mock connectors only. No real client data, ever.

- What is built, stage by stage: `docs/roadmap.md`
- The spec: `docs/spec/workflow-tali-dayan-complete.md`
- Clickable prototype: https://claude.ai/artifact/6zJNNhogQS9gNWjPbR3CjF

## Run it
Needs Node.js 22.13 or newer. No packages to install.

```bash
npm test        # end-to-end tests: intake, stages 1–10, classification, signature, WhatsApp webhook
npm run demo    # one invented client, stages 1–10, printed in the terminal
npm start       # API on http://localhost:3000
```

Try the WhatsApp bot against the running API:
```bash
curl -X POST localhost:3000/tali-dayan/webhooks/whatsapp \
  -H 'Content-Type: application/json' -d '{"from":"+972500000001","text":"שלום"}'
```
Staff actions pass the acting person in a header for now, e.g. `-H 'X-Actor: nofar:nofar'`.

To talk to the bot from a real phone through Meta's free test number, follow `docs/setup/whatsapp-test-number.md`.

## Layout
| Path | What |
|---|---|
| `CLAUDE.md` | Project brief and rules for Claude (read first) |
| `docs/spec/` | Tali's spec (complete version is the source of truth) |
| `docs/roadmap.md` | Build status per stage and suggested order |
| `docs/decisions/` | Why things are the way they are |
| `docs/open-questions.md` | What we still need to find out |
| `docs/setup/` | Step-by-step guides for the office |
| `offices/tali-dayan.json` | Everything specific to Tali's office: case types, messages, signature, stages, documents, staff, reminders |
| `src/` | Engine, bot, leads, cases, scan, billing, API |
| `src/connectors/` | WhatsApp, calendar, NII representatives' site, Net HaMishpat, invoicing (mock + live) |
| `test/` | Tests |

## Adding another office
Copy `offices/tali-dayan.json` to `offices/<new-id>.json` and change it. Its data is kept separate by `office_id`; incoming WhatsApp messages are routed by phone number (`WHATSAPP_ROUTES`).
