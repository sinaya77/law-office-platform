# 0010 — Three environments, office-owned accounts, WhatsApp without a personal Facebook account

Date: 2026-12-06 · Status: accepted (WhatsApp route for the real number still open)

## Decision
1. **Three environments, one codebase.** Development (invented data, mock connectors), staging (office Azure subscription, Israel Central, invented data, real services in test mode one at a time), production (real clients, only after the outside security review). Only settings differ between them.
2. **Staging comes early**, not at the end: a permanent address for the bot webhook, testing from staff phones, PostgreSQL from the start.
3. **Every account belongs to the office**, not to a person: Microsoft 365 (also staff sign-in via Entra ID and the Azure subscription), Azure, a GitHub organization in the office's name (the repository moves there from a personal account), Meta/WhatsApp, domain, telephony, invoicing. A shared admin mailbox and a password manager hold the access. Least privilege for everyone, the developer included. Clients never log in; they use WhatsApp.
4. **WhatsApp:** development uses a web chat page that talks to the real bot code, so no Meta account is needed now. For the real number, either (A) an office member with Facebook creates the office's Meta business portfolio and adds the guide as admin, or (B) 360dialog's WhatsApp Login (open beta), which needs no Facebook account but adds a monthly reseller fee. Decide before staging. The code supports both through the messaging connector.
5. **Package installs** must be allowed in the Claude settings before moving to PostgreSQL and the web UI (decision 0006 stays in force until then).
