// Stages 6, 8, 9: periodic scan of the government systems. Every item is saved on its case,
// sorted by type, and routed to the matching workflow action.
const ROUTES = {
  recognition: it => ['nii_recognized', {}],
  rejection: it => ['nii_rejected', {}],
  document_request: it => ['nii_requests_documents', { documents: it.fields?.documents || [] }],
  committee_summons: it => ['committee_summoned', { start: it.fields?.start, location: it.fields?.location, field: it.fields?.field }],
  protocol: it => ['protocol_received', { percent: it.fields?.percent, type: it.fields?.type, until: it.fields?.until }],
  committee_rescheduled: it => ['reschedule_approved', { start: it.fields?.start }]
};

export function scanService(ctx) {
  const { office, repo, connectors } = ctx;
  const O = office.id;
  const SYSTEM = { role: 'system' };

  async function route(item) {
    const c = repo.find(O, 'case', x => (x.nii_refs || []).includes(item.ref));
    if (!c) {
      const l = repo.insert(O, 'letter', { ...item, status: 'unmatched' });
      ctx.alert({ to: 'nofar', text: `מכתב שלא שויך לתיק: ${item.title}` });
      return { item, status: 'unmatched', letterId: l.id };
    }
    repo.update(O, 'case', c.id, { letters: [...(c.letters || []), { ...item, received_at: ctx.clock().toISOString() }] });
    repo.log(O, 'case', c.id, 'system', 'letter_received', `${item.type}: ${item.title}`);
    try {
      if (item.type === 'general') return { item, status: 'not_relevant', caseId: c.id };
      if (item.type === 'payment_slip') { await ctx.billing.recordSlip(c.id, item.fields?.amount); return { item, status: 'billing', caseId: c.id }; }
      const r = ROUTES[item.type];
      if (!r) throw new Error(`unknown item type ${item.type}`);
      const [action, payload] = r(item);
      await ctx.cases.perform(c.id, action, SYSTEM, payload);
      return { item, status: 'routed', action, caseId: c.id };
    } catch (e) {
      ctx.alert({ to: 'lawyer', caseId: c.id, text: `${c.client.name}: מכתב דורש בדיקה (${item.title}) – ${e.message}` });
      return { item, status: 'needs_review', caseId: c.id, error: e.message };
    }
  }

  async function run() {
    const items = [...await connectors.mezaytzim.fetchNewItems(), ...await connectors.netHamishpat.fetchNewItems()];
    const results = [];
    for (const it of items) results.push(await route(it));
    return results;
  }

  return { run, route };
}
