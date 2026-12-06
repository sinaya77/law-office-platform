// End-to-end tests of Tali's work-accident track with mock connectors and invented data only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const NOFAR = { role: 'nofar', id: 'nofar' };
const TALI = { role: 'tali', id: 'tali' };
const LAWYER = { role: 'lawyer', id: 'lawyer-sample' };
const PHONE = '+972500000001';
const clock = () => new Date('2026-12-07T08:00:00');

function setup() {
  const app = createApp({ clock });
  return { app, o: app.office('tali-dayan') };
}

async function botIntake(o, phone = PHONE) {
  await o.inbound({ from: phone, text: 'שלום' });
  await o.inbound({ from: phone, text: '1' });       // עברית
  await o.inbound({ from: phone, text: '3' });       // תאונת עבודה בלבד
  await o.inbound({ from: phone, text: '12/11/2026' });
  await o.inbound({ from: phone, text: 'החלקתי במחסן' });
  return o.inbound({ from: phone, text: 'גב תחתון' });
}

async function openCase(o, missing = ['הודעת מעסיק על הפגיעה', 'תלושי שכר (3 חודשים)']) {
  const r = await botIntake(o);
  const id = r.leadId;
  o.leads.logCall(id, NOFAR, { name: 'ישראל ישראלי', notes: 'שיחה ראשונה' });
  await o.leads.scheduleMeeting(id, NOFAR, { start: '2026-12-08T10:30', locationId: 'ashkelon' });
  o.leads.decide(id, TALI, { accept: true });
  return o.leads.openCase(id, TALI, { lawyerId: 'lawyer-sample', missing, signed: ['הסכם שכר טרחה'] });
}

test('stage 1: bot greets in Tali\'s words, asks the area questions and creates a lead', async () => {
  const { app, o } = setup();
  const r = await botIntake(o);
  assert.equal(r.done, true);
  const out = app.connectors.messaging.outbox.map(m => m.text);
  assert.match(out[0], /שלום, הגעתם למשרדה של עורכת הדין טלי דיין/);
  assert.match(out.at(-1), /משרדנו יחזור אליכם בהקדם האפשרי/);
  const lead = o.leads.get(r.leadId);
  assert.equal(lead.area, 'work_accident');
  assert.equal(lead.answers['מה הפגיעה?'], 'גב תחתון');
  assert.ok(o.alerts('nofar').some(a => a.leadId === lead.id), 'Nofar is alerted');
});

test('stage 1: the client can ask for a person at any step', async () => {
  const { o } = setup();
  await o.inbound({ from: PHONE, text: 'היי' });
  await o.inbound({ from: PHONE, text: '2' });
  const r = await o.inbound({ from: PHONE, text: 'נציג' });
  assert.equal(r.done, true);
  assert.equal(o.leads.get(r.leadId).stage, 'human_requested');
  assert.equal(o.leads.get(r.leadId).client.language, 'ru');
});

test('stage 2: meeting message lists the documents for the practice area', async () => {
  const { app, o } = setup();
  const r = await botIntake(o);
  o.leads.logCall(r.leadId, NOFAR, { name: 'ישראל ישראלי' });
  await o.leads.scheduleMeeting(r.leadId, NOFAR, { start: '2026-12-08T10:30', locationId: 'sderot' });
  const msg = app.connectors.messaging.outbox.at(-1).text;
  assert.match(msg, /שלום ישראל, נקבעה עבורך פגישה אישית עם עו״ד טלי דיין ביום 08\/12\/2026 בשעה 10:30 במשרד שדרות/);
  assert.match(msg, /תלושי שכר/);
  assert.equal(await o.leads.sendDueReminders(), 1, 'reminder goes out the day before');
});

test('stage 2: only Nofar schedules, only Tali decides', async () => {
  const { o } = setup();
  const r = await botIntake(o);
  assert.throws(() => o.leads.logCall(r.leadId, TALI, { name: 'x' }), /cannot/);
  o.leads.logCall(r.leadId, NOFAR, { name: 'ישראל ישראלי' });
  await o.leads.scheduleMeeting(r.leadId, NOFAR, { start: '2026-12-08T10:30', locationId: 'ashkelon' });
  assert.throws(() => o.leads.decide(r.leadId, NOFAR, { accept: true }), /cannot/);
  assert.throws(() => o.leads.decide(r.leadId, TALI, { accept: false }), /reason/);
});

test('stage 3: opening a case sends the missing list and alerts the lawyer', async () => {
  const { app, o } = setup();
  const c = await openCase(o);
  assert.equal(c.stage, 'new_case');
  assert.equal(c.documents.filter(d => d.status === 'missing').length, 2);
  assert.match(app.connectors.messaging.outbox.at(-1).text, /יש להשלים את המסמכים הבאים: הודעת מעסיק על הפגיעה, תלושי שכר/);
  assert.ok(o.alerts('lawyer').some(a => a.caseId === c.id));
});

test('stage 4: documents are identified; an unknown file goes to a person; all received alerts the lawyer', async () => {
  const { o } = setup();
  const c = await openCase(o);
  await o.cases.perform(c.id, 'intro_call_done', LAWYER);
  let r = await o.inbound({ from: PHONE, filename: 'tlush_schar.jpg', text: 'תלוש שכר' });
  assert.equal(r.identified, 'תלושי שכר (3 חודשים)');
  r = await o.inbound({ from: PHONE, filename: 'IMG_2231.jpg' });
  assert.equal(r.identified, null);
  assert.ok(o.alerts('nofar').some(a => /לא זוהה/.test(a.text)));
  const after = await o.cases.assignDocument(c.id, { file: 'IMG_2231.jpg', documentName: 'הודעת מעסיק על הפגיעה' }, NOFAR);
  assert.equal(after.stage, 'ready_for_claim');
});

test('stage 5: only a lawyer can approve filing; filing sends Tali\'s message and saves the reference', async () => {
  const { app, o } = setup();
  const c = await openCase(o, []);
  await o.cases.perform(c.id, 'intro_call_done', LAWYER);
  await o.cases.perform(c.id, 'mark_ready', { role: 'system' });
  await assert.rejects(o.cases.perform(c.id, 'approve_injury_claim', NOFAR), /cannot/);
  await assert.rejects(o.cases.perform(c.id, 'approve_injury_claim', { role: 'lawyer', id: 'nofar' }), /cannot act as lawyer/);
  const filed = await o.cases.perform(c.id, 'approve_injury_claim', LAWYER);
  assert.equal(filed.stage, 'injury_claim_filed');
  assert.equal(filed.nii_refs.length, 1);
  assert.match(app.connectors.messaging.outbox.at(-1).text, /עד 91 ימים/);
});

test('stages 6–10: scan routes recognition, summons, protocol and payment slip; billing runs to invoice', async () => {
  const { app, o } = setup();
  const mz = app.connectors.mezaytzim;
  let c = await openCase(o, []);
  await o.cases.perform(c.id, 'intro_call_done', LAWYER);
  await o.cases.perform(c.id, 'mark_ready', { role: 'system' });
  c = await o.cases.perform(c.id, 'approve_injury_claim', LAWYER);

  mz.enqueue({ ref: c.nii_refs[0], type: 'recognition', title: 'הוכרה תאונת עבודה' });
  await o.scan.run();
  assert.equal(o.cases.get(c.id).stage, 'recognized');

  c = await o.cases.perform(c.id, 'approve_disability_claim', LAWYER);
  mz.enqueue({ ref: c.nii_refs[1], type: 'committee_summons', title: 'זימון לוועדה', fields: { start: '2026-12-21T09:40', location: 'סניף אשקלון', field: 'אורתופדיה' } });
  await o.scan.run();
  assert.equal(o.cases.get(c.id).stage, 'committee_scheduled');
  assert.equal(app.connectors.calendar.events.at(-1).start, '2026-12-21T09:40');
  const summons = app.connectors.messaging.outbox.at(-1).text;
  assert.match(summons, /תחום הוועדה: אורתופדיה\nתאריך: 21\/12\/2026\nשעה: 09:40/);
  assert.match(summons, /עורך הדין המייצג: עו״ד לדוגמה/);

  await o.cases.perform(c.id, 'request_reschedule', NOFAR);
  assert.match(app.connectors.messaging.outbox.at(-1).text, /המועד המקורי עדיין בתוקף/);
  assert.equal(o.cases.get(c.id).committee.start, '2026-12-21T09:40', 'original date stays until approval');
  mz.enqueue({ ref: c.nii_refs[1], type: 'committee_rescheduled', title: 'אושר שינוי מועד', fields: { start: '2027-01-04T11:00' } });
  await o.scan.run();
  assert.equal(o.cases.get(c.id).committee.start, '2027-01-04T11:00');

  await o.cases.perform(c.id, 'committee_held', LAWYER);
  mz.enqueue({ ref: c.nii_refs[1], type: 'protocol', title: 'פרוטוקול', fields: { percent: 20, type: 'נכות זמנית', until: '2027-03-01' } });
  await o.scan.run();
  assert.deepEqual(o.cases.get(c.id).decision, { percent: 20, type: 'נכות זמנית', until: '2027-03-01' });

  await o.cases.perform(c.id, 'send_to_billing', LAWYER);
  c = await o.cases.perform(c.id, 'start_temporary_tracking', LAWYER);
  assert.equal(c.stage, 'temporary_disability', 'legal work continues alongside billing');

  mz.enqueue({ ref: c.nii_refs[1], type: 'payment_slip', title: 'תלוש תשלום', fields: { amount: 50000 } });
  await o.scan.run();
  let p = o.billing.list()[0];
  assert.equal(p.fee, 7500);
  assert.equal(p.total, 7500 * 1.18);
  p = await o.billing.approve(p.id, NOFAR);
  await o.billing.remind(p.id, { role: 'system' });
  await o.billing.remind(p.id, { role: 'system' });
  assert.ok(o.alerts('nofar').some(a => /עיכוב בתשלום/.test(a.text)));
  o.billing.markPaid(p.id, NOFAR);
  p = await o.billing.issueInvoice(p.id, NOFAR);
  assert.equal(p.status, 'invoiced');
  assert.equal(app.connectors.invoicing.issued[0].type, 'חשבונית מס קבלה');
});

test('a letter that does not fit the current stage is sent to a lawyer, not forced through', async () => {
  const { app, o } = setup();
  let c = await openCase(o, []);
  await o.cases.perform(c.id, 'intro_call_done', LAWYER);
  await o.cases.perform(c.id, 'mark_ready', { role: 'system' });
  c = await o.cases.perform(c.id, 'approve_injury_claim', LAWYER);
  app.connectors.mezaytzim.enqueue({ ref: c.nii_refs[0], type: 'protocol', title: 'פרוטוקול', fields: { percent: 5, type: 'נכות צמיתה' } });
  const [r] = await o.scan.run();
  assert.equal(r.status, 'needs_review');
  assert.equal(o.cases.get(c.id).stage, 'injury_claim_filed');
});

test('offices never see each other\'s records', async () => {
  const { app, o } = setup();
  const c = await openCase(o);
  assert.equal(app.repo.get('another-office', 'case', c.id), null);
  assert.equal(app.repo.list('another-office', 'case').length, 0);
  assert.throws(() => app.repo.list(undefined, 'case'), /officeId is required/);
});

test('complete spec: every templated client message ends with the office signature', async () => {
  const { app, o } = setup();
  await openCase(o);
  const last = app.connectors.messaging.outbox.at(-1).text;
  assert.match(last, /\n\nבברכה, טלי דיין חברת עורכי דין$/);
});

test('complete spec: area menu lists the five main case types, then the additional ones', async () => {
  const { app, o } = setup();
  await o.inbound({ from: PHONE, text: 'שלום' });
  assert.match(app.connectors.messaging.outbox[0].text, /אנא בחרו שפה ואת נושא הפנייה/);
  await o.inbound({ from: PHONE, text: '1' });
  const menu = app.connectors.messaging.outbox.at(-1).text;
  assert.match(menu, /1\. תאונת עבודה שהיא גם תאונת דרכים\n2\. תאונת עבודה שהיא גם חבות מעבידים/);
  assert.match(menu, /5\. נכות כללית\nסיווגים נוספים:\n6\. נכות מעבודה/);
  assert.match(menu, /12\. אחר$/);
});

test('complete spec: a work+road accident opens with the dual track; the lawyer can confirm another classification', async () => {
  const { o } = setup();
  for (const t of ['שלום', '1', '1', '01/12/2026', 'תאונה בדרך לעבודה', 'צוואר']) await o.inbound({ from: PHONE, text: t });
  const lead = o.leads.list()[0];
  assert.equal(lead.area, 'work_road_accident');
  o.leads.logCall(lead.id, NOFAR, { name: 'דוגמה לוי' });
  await o.leads.scheduleMeeting(lead.id, NOFAR, { start: '2026-12-09T09:00', locationId: 'ashkelon' });
  o.leads.decide(lead.id, TALI, { accept: true });
  const c = await o.leads.openCase(lead.id, TALI, { lawyerId: 'lawyer-sample' });
  assert.equal(c.dual_track, 'road');
  assert.ok(c.road_accident, 'road-accident details opened for stage 12');

  const { o: o2 } = setup();
  for (const t of ['שלום', '1', '3', '01/12/2026', 'נפל במפעל', 'יד']) await o2.inbound({ from: PHONE, text: t });
  const l2 = o2.leads.list()[0];
  o2.leads.logCall(l2.id, NOFAR, { name: 'דוגמה כהן' });
  await o2.leads.scheduleMeeting(l2.id, NOFAR, { start: '2026-12-09T09:00', locationId: 'ashkelon' });
  o2.leads.decide(l2.id, TALI, { accept: true });
  const c2 = await o2.leads.openCase(l2.id, TALI, { lawyerId: 'lawyer-sample', confirmedArea: 'work_employer_liability' });
  assert.equal(c2.area, 'work_employer_liability');
  assert.equal(c2.dual_track, 'employer');
  assert.equal(c2.road_accident, null);
});
