# 0007 — WhatsApp webhook: one address for all offices, signed, once per message

Date: 2026-12-05 · Status: accepted

## Decision
- Meta calls one address, `/webhooks/whatsapp`. The office is chosen by the receiving phone number id (`WHATSAPP_ROUTES`); with a single office no table is needed.
- Every POST must carry a valid `X-Hub-Signature-256` made with the app secret; anything else is refused with 401.
- Each WhatsApp message id is acted on once (Meta retries deliveries). After a valid signature the webhook always answers 200, so a failed message is logged instead of retried endlessly.
- Services can be switched one at a time (`MESSAGING_MODE=live`), so real WhatsApp can be tried while the government systems, calendar and invoicing stay on stand-ins.
- Local testing reaches the computer through a free tunnel (Cloudflare quick tunnel or ngrok).

## Not yet
Downloading media files from Meta (files are recorded by name and caption). Message templates for office-initiated messages outside the 24-hour window.
