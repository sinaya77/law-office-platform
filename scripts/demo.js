// Walks one invented client through stages 1–10 and prints what each person sees.
// Run: npm run demo
import { createApp } from '../src/app.js';

const app = createApp();
const o = app.office('tali-dayan');
const NOFAR = { role: 'nofar', id: 'nofar' }, TALI = { role: 'tali', id: 'tali' }, LAWYER = { role: 'lawyer', id: 'lawyer-sample' };
const PHONE = '+972500000009';
let seen = 0;
const show = title => {
  console.log(`\n── ${title}`);
  for (const m of app.connectors.messaging.outbox.slice(seen)) console.log(`   WhatsApp → ${m.to}: ${m.text.replace(/\n/g, ' | ')}`);
  seen = app.connectors.messaging.outbox.length;
};

for (const t of ['שלום', '1', '1', '01/12/2026', 'נפלתי מסולם בעבודה', 'יד ימין']) await o.inbound({ from: PHONE, text: t });
show('שלב 1 · שיחה עם הבוט');
const lead = o.leads.list().at(-1);

o.leads.logCall(lead.id, NOFAR, { name: 'דוגמה כהן', notes: 'שיחה ראשונה' });
await o.leads.scheduleMeeting(lead.id, NOFAR, { start: '2026-12-10T09:00', locationId: 'ashkelon' });
show('שלב 2 · נופר קבעה פגישה');

o.leads.decide(lead.id, TALI, { accept: true });
let c = await o.leads.openCase(lead.id, TALI, { lawyerId: 'lawyer-sample', missing: ['תלושי שכר (3 חודשים)'], signed: ['הסכם שכר טרחה', 'ייפוי כוח'] });
show('שלב 3 · טלי פתחה תיק');

await o.cases.perform(c.id, 'intro_call_done', LAWYER);
await o.inbound({ from: PHONE, filename: 'payslips.pdf', text: 'תלושי שכר' });
show(`שלב 4 · כל המסמכים התקבלו → ${o.cases.view(c.id).stage_label}`);

c = await o.cases.perform(c.id, 'approve_injury_claim', LAWYER);
show(`שלב 5 · עו״ד אישר, הוגש (אסמכתה ${c.nii_refs[0]})`);

app.connectors.mezaytzim.enqueue({ ref: c.nii_refs[0], type: 'recognition', title: 'הוכרה תאונת עבודה' });
await o.scan.run();
c = await o.cases.perform(c.id, 'approve_disability_claim', LAWYER);
show('שלבים 6–7 · הכרה, ותביעת נכות הוגשה');

app.connectors.mezaytzim.enqueue({ ref: c.nii_refs[1], type: 'committee_summons', title: 'זימון', fields: { start: '2027-01-12T10:00', location: 'סניף אשקלון', field: 'אורתופדיה' } });
await o.scan.run();
show('שלב 8 · זימון לוועדה הוזן ליומן');

await o.cases.perform(c.id, 'committee_held', LAWYER);
app.connectors.mezaytzim.enqueue({ ref: c.nii_refs[1], type: 'protocol', title: 'פרוטוקול', fields: { percent: 10, type: 'נכות צמיתה' } });
await o.scan.run();
await o.cases.perform(c.id, 'send_to_billing', LAWYER);
app.connectors.mezaytzim.enqueue({ ref: c.nii_refs[1], type: 'payment_slip', title: 'תלוש תשלום', fields: { amount: 40000 } });
await o.scan.run();
const p = o.billing.list()[0];
await o.billing.approve(p.id, NOFAR);
show(`שלבים 9–10 · החלטה ${o.cases.get(c.id).decision.percent}%, דרישת תשלום`);

console.log('\nלוח בקרה:', o.dashboard());
console.log('\nיומן התיק:');
for (const h of o.cases.view(c.id).history) console.log(`   ${h.actor.padEnd(14)} ${h.action}${h.detail ? ' · ' + h.detail : ''}`);
