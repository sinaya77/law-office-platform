# Law Office Platform

Case management and automation for Israeli law offices handling National Insurance and personal-injury claims. First office: Tali Dayan Law Office.

**Status:** backend core, development mode. Mock connectors only. No real client data, ever.

## Run it
Needs Node.js 22.13 or newer. No packages to install.

```bash
npm test        # end-to-end tests of stages 1–10 and the WhatsApp webhook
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
| `CLAUDE.md` | Project brief and rules (read first) |
| `docs/spec/` | Tali's 12-stage workflow |
| `docs/decisions/` | Why things are the way they are |
| `docs/open-questions.md` | What we still need to find out |
| `offices/tali-dayan.json` | Everything specific to Tali's office: messages, stages, documents, staff |
| `src/` | Engine, bot, leads, cases, scan, billing, API |
| `src/connectors/` | WhatsApp, calendar, NII representatives' site, Net HaMishpat, invoicing (mock + live) |
| `test/` | Tests |

## Adding another office
Copy `offices/tali-dayan.json` to `offices/<new-id>.json` and change it. Its data is kept separate by `office_id`.
