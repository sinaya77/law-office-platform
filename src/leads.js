// Stages 1–3: leads, meeting with Tali, opening a case.
import { ForbiddenError, NotFoundError, InputError, WorkflowError, checkActor, dateOf, timeOf, firstName } from './util.js';

export function leadService(ctx) {
  const { office, repo, connectors } = ctx;
  const O = office.id;
  const get = id => { const l = repo.get(O, 'lead', id); if (!l) throw new NotFoundError(`lead ${id} not found`); return l; };
  const area = id => office.practice_areas.find(a => a.id === id);
  const need = (actor, ...roles) => { checkActor(office, actor); if (!roles.includes(actor.role)) throw new ForbiddenError(`${actor.role} cannot do this`); };
  const stageIs = (l, ...s) => { if (!s.includes(l.stage)) throw new WorkflowError(`lead is in stage "${l.stage}"`); };

  function createFromBot({ phone, language, areaId, answers, human, transcript, whatsappName = null }) {
    const a = area(areaId);
    const lead = repo.insert(O, 'lead', {
      client: { name: null, whatsapp_name: whatsappName, phone, language }, area: areaId, answers, transcript,
      stage: human ? 'human_requested' : 'new', documents: [], meeting: null
    });
    repo.log(O, 'lead', lead.id, 'system', 'lead_created', human ? 'human requested' : 'bot questionnaire completed');
    ctx.alert({ to: 'nofar', leadId: lead.id, text: `ליד חדש: ${a ? a.label : 'ללא תחום'} · ${language}${human ? ' · ביקש מענה אנושי' : ''}` });
    return lead;
  }

  function logCall(id, actor, { name, notes = '' }) {
    need(actor, 'nofar');
    const l = get(id);
    stageIs(l, 'new', 'human_requested', 'contacted');
    const u = repo.update(O, 'lead', id, { client: { ...l.client, name: name || l.client.name }, notes, stage: 'contacted' });
    repo.log(O, 'lead', id, actor.id, 'call_logged', notes);
    return u;
  }

  async function scheduleMeeting(id, actor, { start, locationId }) {
    need(actor, 'nofar');
    const l = get(id);
    stageIs(l, 'contacted');
    const loc = office.locations.find(x => x.id === locationId);
    if (!start || !loc) throw new InputError('start and a valid locationId are required');
    if (!l.client.name) throw new InputError('record the client name on the call first');
    const ev = await connectors.calendar.create({ officeId: O, title: `פגישה: ${l.client.name}`, start, location: loc.name, attendees: ['tali'] });
    const docs = (area(l.area)?.meeting_documents || []).join(', ');
    await ctx.send(l.client.phone, 'meeting_scheduled', l.client.language, { name: firstName(l.client.name), date: dateOf(start), time: timeOf(start), location: loc.name, documents: docs });
    const u = repo.update(O, 'lead', id, { meeting: { start, location: loc.name, event_id: ev.id }, stage: 'meeting_scheduled' });
    repo.log(O, 'lead', id, actor.id, 'meeting_scheduled', `${start} ${loc.name}`);
    return u;
  }

  function attachDocument(id, { filename }) {
    const l = get(id);
    const u = repo.update(O, 'lead', id, { documents: [...l.documents, filename] });
    repo.log(O, 'lead', id, 'client', 'document_uploaded', filename);
    return u;
  }

  // Run daily: reminder for meetings tomorrow (local date).
  async function sendDueReminders(now = ctx.clock()) {
    const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrow = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const due = repo.list(O, 'lead', l => l.stage === 'meeting_scheduled' && l.meeting.start.slice(0, 10) === tomorrow);
    for (const l of due) {
      await ctx.send(l.client.phone, 'meeting_reminder', l.client.language, { date: dateOf(l.meeting.start), time: timeOf(l.meeting.start), location: l.meeting.location });
      repo.update(O, 'lead', l.id, { stage: 'reminded' });
      repo.log(O, 'lead', l.id, 'system', 'reminder_sent');
    }
    return due.length;
  }

  function decide(id, actor, { accept, reason = '' }) {
    need(actor, 'tali');
    const l = get(id);
    stageIs(l, 'meeting_scheduled', 'reminded');
    if (!accept && !reason) throw new InputError('a reason is required when representation is declined');
    const u = repo.update(O, 'lead', id, { stage: accept ? 'accepted' : 'declined', decline_reason: accept ? null : reason });
    repo.log(O, 'lead', id, actor.id, accept ? 'representation_accepted' : 'representation_declined', reason);
    return u;
  }

  async function openCase(id, actor, { lawyerId, missing = [], signed = [], combinedRoadAccident, feePercent, confirmedArea }) {
    need(actor, 'tali');
    const l = get(id);
    stageIs(l, 'accepted');
    // At opening the lawyer confirms the legal classification and the parallel tracks (spec, stage 1).
    const a = area(confirmedArea || l.area);
    if (confirmedArea && !a) throw new InputError(`unknown practice area "${confirmedArea}"`);
    combinedRoadAccident = combinedRoadAccident ?? a?.dual_track === 'road';
    if (!a || !a.workflow) throw new InputError(`no workflow defined yet for practice area "${l.area}"`);
    const lawyer = office.staff.find(s => s.id === lawyerId && s.roles.includes('lawyer'));
    if (!lawyer) throw new InputError('lawyerId must be a lawyer in this office');
    const wf = office.workflows[a.workflow];
    const documents = [
      ...a.meeting_documents.map(n => ({ name: n, status: missing.includes(n) ? 'missing' : 'received' })),
      ...l.documents.map(f => ({ name: f, status: 'received', file: f, source: 'before_meeting' }))
    ];
    const c = repo.insert(O, 'case', {
      lead_id: l.id, client: l.client, area: a.id, dual_track: a.dual_track || null, workflow: a.workflow, stage: wf.initial, lawyer_id: lawyer.id,
      documents, signatures: office.signature_documents.map(n => ({ name: n, signed: signed.includes(n) })),
      fee_percent: feePercent ?? office.fees.default_percent,
      road_accident: combinedRoadAccident ? { insurer: null, policy: null, vehicle: null, insurer_email: null, limitation_date: null } : null
    });
    repo.update(O, 'lead', id, { stage: 'converted', case_id: c.id });
    repo.log(O, 'lead', id, actor.id, 'case_opened', `case ${c.id}`);
    repo.log(O, 'case', c.id, actor.id, 'case_opened', `assigned to ${lawyer.id}${combinedRoadAccident ? ', dual track (stage 12)' : ''}`);
    if (missing.length) {
      await ctx.send(l.client.phone, 'missing_documents', l.client.language, { name: firstName(l.client.name), documents: missing.join(', ') });
      repo.log(O, 'case', c.id, 'system', 'message_sent', 'missing_documents');
    }
    ctx.alert({ to: 'lawyer', staffId: lawyer.id, caseId: c.id, text: `תיק חדש: ${l.client.name}` });
    return c;
  }

  return { createFromBot, logCall, scheduleMeeting, attachDocument, sendDueReminders, decide, openCase, get, list: pred => repo.list(O, 'lead', pred) };
}
