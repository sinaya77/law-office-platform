// Cases and the workflow engine. The stages and allowed actions come from the office settings
// (offices/<id>.json → workflows). This file only knows how to run them.
import { WorkflowError, ForbiddenError, NotFoundError, InputError, checkActor, dateOf, timeOf, firstName } from './util.js';

// Placeholder document matcher until an AI classifier is connected. Keywords per document word.
const SYNONYMS = {
  'זהות': ['זהות', 'ת.ז', 'תז', 'id'],
  'תלושי': ['תלוש', 'שכר', 'payslip'],
  'מיון': ['מיון', 'er'],
  'מעסיק': ['מעסיק', 'employer', '250'],
  'מחלה': ['מחלה', 'sick'],
  'משטרה': ['משטרה', 'police'],
  'פוליסת': ['פוליסה', 'פוליסת', 'policy'],
  'הכרה': ['הכרה'],
  'פרוטוקולים': ['פרוטוקול']
};
const STOP = new Set(['חודשים', 'על', 'של', 'ותעודות', 'רפואיות', 'רפואי', 'הפגיעה', 'ביקור', 'סיכום']);
const keywords = name => name.split(/[\s(),/]+/).filter(w => w.length >= 3 && !STOP.has(w)).flatMap(w => SYNONYMS[w] || [w]);

export function caseService(ctx) {
  const { office, repo, connectors } = ctx;
  const O = office.id;
  const get = id => { const c = repo.get(O, 'case', id); if (!c) throw new NotFoundError(`case ${id} not found`); return c; };
  const missing = c => c.documents.filter(d => d.status === 'missing');
  const inReview = c => c.documents.filter(d => d.status === 'needs_review');

  async function notify(c, key, extra = {}) {
    await ctx.send(c.client.phone, key, c.client.language, { name: firstName(c.client.name), ...extra });
    repo.log(O, 'case', c.id, 'system', 'message_sent', key);
  }

  // Named side effects used by the workflow settings, written "name:argument".
  const EFFECTS = {
    async message(c, key, p) {
      const extra = {};
      if (key === 'missing_documents') extra.documents = missing(c).map(d => d.name).join(', ');
      if (key === 'nii_requests_documents') Object.assign(extra, { documents: (p.documents || []).join(', '), due: p.due || 'המועד שנקבע' });
      if (key.startsWith('committee_')) Object.assign(extra, { date: dateOf(c.committee.start), time: timeOf(c.committee.start), location: c.committee.location, field: c.committee.field, lawyer: (office.staff.find(s => s.id === c.lawyer_id) || {}).name || '' });
      await notify(c, key, extra);
    },
    async alert(c, arg) {
      const i = arg.indexOf(':');
      ctx.alert({ to: arg.slice(0, i), caseId: c.id, text: `${c.client.name}: ${arg.slice(i + 1)}` });
    },
    async submit(c, kind) {
      const r = await connectors.mezaytzim.submit({ officeId: O, caseId: c.id, kind, attachments: c.documents.filter(d => d.status === 'received').map(d => d.name) });
      c.nii_refs = [...(c.nii_refs || []), r.ref];
      c.filings = [...(c.filings || []), { kind, ref: r.ref }];
    },
    async documents(c, arg, p) {
      for (const name of p.documents || []) c.documents.push({ name, status: 'missing', required_by: 'nii' });
    },
    async committee(c, arg, p) {
      if (arg === 'schedule') {
        if (!p.start || !p.location) throw new InputError('committee start and location are required');
        const ev = await connectors.calendar.create({ officeId: O, title: `ועדה רפואית: ${c.client.name} (${p.field || ''})`, start: p.start, location: p.location, attendees: [c.lawyer_id] });
        c.committee = { start: p.start, location: p.location, field: p.field || '', event_id: ev.id, reschedule: 'none' };
      }
      // The original date stays valid until the official approval arrives (spec, stage 8).
      if (arg === 'reschedule_requested') c.committee.reschedule = 'requested';
      if (arg === 'reschedule_approved') {
        if (!p.start) throw new InputError('new start is required');
        await connectors.calendar.move(c.committee.event_id, p.start);
        c.committee = { ...c.committee, start: p.start, reschedule: 'approved' };
      }
    },
    async decision(c, arg, p) {
      if (p.percent == null || !p.type) throw new InputError('decision percent and type are required');
      c.decision = { percent: Number(p.percent), type: p.type, until: p.until || null };
    },
    async billing(c) { await ctx.billing.create(c); },
    async deadline(c, kind, p) { c.deadlines = [...(c.deadlines || []), { kind, due: p.due || null }]; },
    async road(c) { c.road_accident = { ...(c.road_accident || {}), demand_letter_sent: true }; }
  };

  async function perform(caseId, action, actor, payload = {}) {
    checkActor(office, actor);
    let c = get(caseId);
    const t = office.workflows[c.workflow].stages[c.stage].actions[action];
    if (!t) throw new WorkflowError(`"${action}" is not available in stage "${c.stage}"`);
    if (!t.actors.includes(actor.role)) throw new ForbiddenError(`${actor.role} cannot perform "${action}"`);
    if (t.lawyer_approval && actor.role !== 'lawyer') throw new ForbiddenError('lawyer approval required');
    for (const e of t.effects || []) {
      const i = e.indexOf(':');
      const name = i < 0 ? e : e.slice(0, i);
      await EFFECTS[name](c, i < 0 ? '' : e.slice(i + 1), payload);
    }
    const from = c.stage;
    if (t.to) c.stage = t.to;
    c = repo.update(O, 'case', c.id, c);
    repo.log(O, 'case', c.id, actor.id || actor.role, action, t.lawyer_approval ? `approved by ${actor.id}` : (t.to ? `${from} → ${t.to}` : ''));
    return c;
  }

  async function readyCheck(c) {
    if (c.stage === 'collecting_documents' && !missing(c).length && !inReview(c).length) return perform(c.id, 'mark_ready', { role: 'system' });
    return c;
  }

  // A file the client sent on WhatsApp. Matched to a missing document, or sent to a person.
  async function receiveDocument(caseId, { filename, caption = '' }) {
    if (!filename) throw new InputError('filename is required');
    let c = get(caseId);
    const text = `${filename} ${caption}`.toLowerCase();
    const doc = missing(c).find(d => keywords(d.name).some(k => text.includes(k.toLowerCase())));
    if (doc) {
      Object.assign(doc, { status: 'received', file: filename });
      repo.log(O, 'case', c.id, 'system', 'document_identified', doc.name);
    } else {
      c.documents.push({ name: filename, status: 'needs_review', file: filename });
      ctx.alert({ to: 'nofar', caseId: c.id, text: `${c.client.name}: מסמך לא זוהה (${filename}), לבדיקה אנושית` });
      repo.log(O, 'case', c.id, 'system', 'document_unrecognized', filename);
    }
    c = repo.update(O, 'case', c.id, c);
    c = await readyCheck(c);
    return { case: c, identified: doc ? doc.name : null };
  }

  // A person assigns an unrecognized file to the document it really is.
  async function assignDocument(caseId, { file, documentName }, actor) {
    checkActor(office, actor);
    if (!['nofar', 'lawyer'].includes(actor.role)) throw new ForbiddenError('only Nofar or a lawyer can assign documents');
    let c = get(caseId);
    const review = c.documents.find(d => d.status === 'needs_review' && d.file === file);
    const target = c.documents.find(d => d.status === 'missing' && d.name === documentName);
    if (!review || !target) throw new InputError('file or document not found');
    Object.assign(target, { status: 'received', file });
    c.documents = c.documents.filter(d => d !== review);
    c = repo.update(O, 'case', c.id, c);
    repo.log(O, 'case', c.id, actor.id, 'document_assigned', `${file} → ${documentName}`);
    return readyCheck(c);
  }

  function view(caseId) {
    const c = get(caseId);
    const stage = office.workflows[c.workflow].stages[c.stage];
    return { ...c, stage_label: stage.label, spec_stage: stage.spec_stage, available_actions: Object.keys(stage.actions), history: repo.history(O, 'case', c.id) };
  }

  return { perform, receiveDocument, assignDocument, view, get, list: (pred) => repo.list(O, 'case', pred) };
}
