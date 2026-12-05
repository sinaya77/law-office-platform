# Open questions

Update this list at the end of every session. Remove items once answered and record the answer in `docs/decisions/`.

## For the office
- Who is the guide, and how many hours a week can they give?
- Where are existing leads kept today (Excel, Outlook, another system), and roughly how many?
- Which phone system does the office use, and can it record calls?
- Which invoicing system and bank does the office use?
- What is "משפטית" (named in the spec as the central system)? Is it an existing legal case-management product the office uses? If so, this system may need to sync with it rather than replace it.
- Fee percentages per case type, and the legal cap to apply.
- Required document lists per case type (current lists in `offices/tali-dayan.json` are placeholders).
- Specs for general disability, disabled child and standalone road-accident tracks.

## For the authorities
- Courts Administration: can an office's own system be approved for the Net HaMishpat interface?
- National Insurance: is automated reading of the representatives' site permitted?

## WhatsApp
- Which phone number will the office use for the real bot? A number registered to the WhatsApp Business Platform cannot be moved to another account later; using the current office number needs Coexistence.
- Bot texts in Russian, English, Amharic and Arabic: who writes or approves the translations?
- Message templates to submit to Meta for meeting reminders, missing-document reminders and payment requests.

## Technical
- Real logo file for the UI (the prototype uses a recreated monogram).
- Choice of invoicing provider and its API.
