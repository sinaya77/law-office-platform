// Stage 10: fee collection. Runs in parallel with the legal work and never blocks it.
// awaiting_payment_slip → awaiting_review (Nofar) → request_sent → paid → invoiced
import { ForbiddenError, NotFoundError, InputError, WorkflowError, checkActor, firstName, shekels } from './util.js';

export function billingService(ctx) {
  const { office, repo, connectors } = ctx;
  const O = office.id;
  const get = id => { const p = repo.get(O, 'payment', id); if (!p) throw new NotFoundError(`payment ${id} not found`); return p; };
  const need = (actor, ...roles) => { checkActor(office, actor); if (!roles.includes(actor.role)) throw new ForbiddenError(`${actor.role} cannot do this`); };
  const at = (p, ...s) => { if (!s.includes(p.status)) throw new WorkflowError(`payment is "${p.status}"`); };

  function create(c) {
    const p = repo.insert(O, 'payment', { case_id: c.id, client: c.client, fee_percent: c.fee_percent, status: 'awaiting_payment_slip', reminders: 0 });
    repo.log(O, 'payment', p.id, 'lawyer', 'sent_to_billing', `case ${c.id}`);
    return p;
  }

  function recordSlip(caseId, amount) {
    if (!(amount > 0)) throw new InputError('payment slip amount must be positive');
    const p = repo.find(O, 'payment', x => x.case_id === caseId && x.status === 'awaiting_payment_slip');
    if (!p) throw new WorkflowError('no payment waiting for a slip on this case');
    const fee = amount * p.fee_percent / 100;
    const vat = fee * office.fees.vat_percent / 100;
    const u = repo.update(O, 'payment', p.id, { nii_amount: amount, fee, vat, total: fee + vat, status: 'awaiting_review' });
    repo.log(O, 'payment', p.id, 'system', 'fee_calculated', `${p.fee_percent}% of ${amount}`);
    ctx.alert({ to: 'nofar', paymentId: p.id, text: `בדיקת דרישת תשלום: ${p.client.name}` });
    return u;
  }

  async function approve(id, actor) {
    need(actor, 'nofar');
    const p = get(id); at(p, 'awaiting_review');
    await ctx.send(p.client.phone, 'payment_request', p.client.language, { name: firstName(p.client.name), amount: shekels(p.total), payment_details: office.fees.payment_details || '' });
    repo.log(O, 'payment', id, actor.id, 'request_sent');
    return repo.update(O, 'payment', id, { status: 'request_sent' });
  }

  async function remind(id, actor) {
    need(actor, 'system', 'nofar');
    const p = get(id); at(p, 'request_sent');
    await ctx.send(p.client.phone, 'payment_reminder', p.client.language, { name: firstName(p.client.name), amount: shekels(p.total), payment_details: office.fees.payment_details || '' });
    const n = p.reminders + 1;
    if (n >= office.billing.reminders_before_escalation) ctx.alert({ to: 'nofar', paymentId: id, text: `עיכוב בתשלום: ${p.client.name} (${n} תזכורות)` });
    repo.log(O, 'payment', id, actor.id || 'system', 'reminder_sent', String(n));
    return repo.update(O, 'payment', id, { reminders: n });
  }

  function markPaid(id, actor) {
    need(actor, 'nofar', 'system');
    const p = get(id); at(p, 'request_sent');
    repo.log(O, 'payment', id, actor.id || 'system', 'payment_verified');
    return repo.update(O, 'payment', id, { status: 'paid' });
  }

  async function issueInvoice(id, actor) {
    need(actor, 'nofar');
    const p = get(id); at(p, 'paid');
    const inv = await connectors.invoicing.issueInvoiceReceipt({ officeId: O, clientName: p.client.name, amountBeforeVat: p.fee, vat: p.vat, total: p.total });
    repo.log(O, 'payment', id, actor.id, 'invoice_issued', String(inv.number));
    return repo.update(O, 'payment', id, { status: 'invoiced', invoice_number: inv.number, balance: 0 });
  }

  return { create, recordSlip, approve, remind, markPaid, issueInvoice, get, list: pred => repo.list(O, 'payment', pred) };
}
