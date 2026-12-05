# 0005 — WhatsApp through Meta's Cloud API

Date: 2026-12-03 · Status: accepted

## Decision
The bot runs on Meta's WhatsApp Business Platform (Cloud API), connected directly (no reseller fee). Staff can keep answering from the free WhatsApp Business app on the same number (Coexistence).

## Cost
Messages clients send are free. Messages the office sends cost about $0.0053 each in Israel (utility rate); about $15–30/month at 3,000–5,000 messages.

## Development
Meta's test number sends free messages to up to 5 verified phone numbers. Use it for the guide, Nofar and Tali. The `mock` messaging connector is used in tests.
