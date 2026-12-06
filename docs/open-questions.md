# Open questions

Update this list at the end of every session. Remove items once answered and record the answer in `docs/decisions/`.

## Architecture (most important)
- **Mishpatit (משפטית):** the spec names it as the central case system, where documents and decisions are saved. Does the office use it today? If so, this platform should sync with it (case card pop-up, document storage, decisions) rather than replace it. Does Mishpatit offer an API or export?

## For the office
- Who is the guide, and how many hours a week can they give?
- Where are existing leads kept today, and roughly how many?
- Telephony: which provider for the cloud PBX and the central number? Can the same number serve calls and WhatsApp Business?
- Which invoicing system and bank does the office use?
- Fee percentages per case type, and the legal cap to apply.
- Required document lists per case type (current lists in `offices/tali-dayan.json` are placeholders).
- Approval of the message texts the spec marks as suggested drafts, and of the reminder intervals (temporary disability 90/60/30 days, insurer follow-up 30 days).
- Templates for demand letters, counter-demands, statements of claim by case type, and committee argument sheets (examples from past cases, with client facts removed).
- Specs still missing: stage 19 (after the defence), compensation payout and closing, full tracks for employer liability, disabled child, students, private policies, nursing, loss of working capacity.

## For the authorities
- Courts Administration: can an office's own system be approved for the Net HaMishpat interface, including filing and fee payment by the system?
- National Insurance: is automated reading of the representatives' site permitted?

## WhatsApp
- Which phone number will the office use for the real bot? A number registered to the WhatsApp Business Platform cannot be moved to another account later; using the current office number needs Coexistence. The spec wants one central number for calls and WhatsApp.
- Translations: Russian is provided for general-disability opening. Who writes or approves the other Russian texts and the English, Amharic and Arabic ones?
- Message templates to submit to Meta for office-initiated messages after 24 hours (meeting and committee reminders, missing documents, payment and court fee requests, temporary-disability reminders).

## Technical
- Real logo file for the UI (the prototype uses a recreated monogram).
- Choice of invoicing provider and its API.
