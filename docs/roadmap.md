# Roadmap: what is built, per spec stage

Source: `docs/spec/workflow-tali-dayan-complete.md`. Update this table whenever a stage changes status.

Status: **built** (in the engine, tested) · **partial** · **prototype** (clickable mockup only) · **not started**

## Infrastructure and intake
| Stage | What | Status |
|---|---|---|
| 0 | Central number, cloud PBX, caller recognition, missed-call message and callback task | prototype; message text in settings; telephony connector not started |
| 1 | WhatsApp bot, 5 languages, 12 case types (5 main + 7 more), questionnaires, hand-off to a person | built (texts beyond Hebrew/Russian missing) |
| 2 | Call log, meeting booking, document upload before meeting, reminder | built |
| 3 | Accept/decline, signatures, missing documents, lawyer assignment, classification confirmed by lawyer | built |
| 4 | Lawyer intro, missing-document tracking, document matching, human review | built (matching is a placeholder) |

## Work and road accidents, insurance, courts
| Stage | What | Status |
|---|---|---|
| 5 | Injury-benefit claim, lawyer approval, filing, client message | built |
| 6 | NII scan, decisions, document requests | built (mock connector) |
| 7 | Work-disability claim | built |
| 8 | Committee summons, calendar, reschedule (original date stays valid), reminders | built (day-before reminder job not scheduled yet) |
| 9 | Protocol, decision, appeal flag, billing | built |
| 10 | Fee collection, Nofar review, reminders, tax invoice-receipt | built |
| 11 | Temporary disability follow-up, end-of-temporary letter | partial (monthly reminder and 90/60/30 schedule not scheduled) |
| 12 | Dual track, damages calculation, demand letter | partial (track flag and lawyer approval built; calculation and letter in prototype) |
| 13 | Follow-up with the insurer | prototype |
| 14 | Settlement offers, urgent alert until handled, counter-demand | prototype |
| 15 | Release documents for signature | prototype |
| 16 | Statement of claim by case type | prototype |
| 17 | Court fee and filing in Net HaMishpat | prototype |
| 18 | Service on defendants, Net HaMishpat decisions | prototype |

## General disability
| Stage | What | Status |
|---|---|---|
| נ״כ 1 | Documents and per-exam tracking from WhatsApp updates (Hebrew + Russian) | prototype; messages in settings |
| נ״כ 2–3 | Draft, lawyer call, filing, NII letters | prototype |
| נ״כ 4 | Committees per medical field, urgent reschedule alert | prototype |
| נ״כ 5–8 | Preparation, protocols, weighted disability helper, incapacity | prototype |
| נ״כ 9–13 | Final decision, appeal, fees, end of temporary, closing | prototype |

## Cross-cutting
| Item | Status |
|---|---|
| Office signature on every client message, language-matched | built |
| Urgent alerts that stay open until handled | prototype (engine alerts are plain) |
| Role-based sign-in | not started (header-based actor for development) |
| System of record replacing Mishpatit: client and case cards, document storage (encrypted, versioned, searchable, retained under the law), backups | partial (cases and documents in the engine; real file storage not started) |
| Migration from Mishpatit: export, mapping, test imports, cut-over, read-only parallel run | not started |
| Mishpatit features still needed (decision 0009): communication notes, invoices and receipts (via invoicing service), document templates, HR documents, staff working hours, periodic, office and client reports | not started |
| Daily management screen (calls, leads, response times) | prototype (calls panel) |

## Suggested order
1. Run WhatsApp against Meta's test number (guide on `docs/setup/whatsapp-test-number.md`).
2. Shared mechanisms the spec asks not to duplicate: urgent alerts with "handled" state, per-exam tracking, committees per medical field, reminder scheduler.
3. General disability workflow on top of those mechanisms.
4. Stages 13–18 as a second workflow (insurance and court).
5. Web screens from the prototype; sign-in.
6. Real document storage and backups, then the security review.
7. Migration from Mishpatit and cut-over, with Mishpatit read-only for a parallel period.
8. Phase II (decision 0010): Claude via the office API account, one task at a time — call summaries or scan sorting first, then free-text bot answers, first drafts, and an assistant screen that prepares actions for staff to confirm.
