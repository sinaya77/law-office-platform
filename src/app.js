// Wires storage, connectors and office settings into one service set per office.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openRepo } from './db.js';
import { createConnectors } from './connectors/index.js';
import { message, NotFoundError, InputError } from './util.js';
import { billingService } from './billing.js';
import { caseService } from './cases.js';
import { leadService } from './leads.js';
import { botService } from './bot.js';
import { scanService } from './scan.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export function loadOffices(dir = join(ROOT, 'offices')) {
  const out = {};
  for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const o = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    out[o.id] = o;
  }
  return out;
}

const normPhone = p => String(p || '').replace(/[^\d+]/g, '');

export function createApp({ dbFile = ':memory:', mode, clock = () => new Date(), offices = loadOffices() } = {}) {
  const repo = openRepo(dbFile, clock);
  const connectors = createConnectors(mode);
  const built = new Map();

  function build(office) {
    const O = office.id;
    const ctx = {
      office, repo, connectors, clock,
      alert: a => repo.insert(O, 'alert', { ...a, open: true, at: clock().toISOString() }),
      // Every templated client message ends with the office signature, in the client's language.
      send: (to, key, lang, vars) => {
        const used = office.messages[lang]?.[key] !== undefined ? lang : 'he'; // signature matches the text's language
        return connectors.messaging.send({ officeId: O, to, text: `${message(office, key, used, vars)}\n\n${message(office, 'signature', used)}` });
      }
    };
    ctx.billing = billingService(ctx);
    ctx.cases = caseService(ctx);
    ctx.leads = leadService(ctx);
    ctx.bot = botService(ctx);
    ctx.scan = scanService(ctx);

    // One WhatsApp entry point: files go to the open case (or lead), everything else to the bot.
    ctx.inbound = async ({ from, text = '', filename, name }) => {
      const phone = normPhone(from);
      if (!phone) throw new InputError('from is required');
      const open = repo.find(O, 'case', c => normPhone(c.client.phone) === phone && c.stage !== 'closed');
      if (filename && open) return { routedTo: 'case', ...(await ctx.cases.receiveDocument(open.id, { filename, caption: text })) };
      const lead = repo.find(O, 'lead', l => normPhone(l.client.phone) === phone && ['meeting_scheduled', 'reminded'].includes(l.stage));
      if (filename && lead) return { routedTo: 'lead', lead: ctx.leads.attachDocument(lead.id, { filename }) };
      return { routedTo: 'bot', ...(await ctx.bot.handle(phone, text, { name })) };
    };

    // Dashboard counters from the spec appendix.
    ctx.dashboard = () => {
      const leads = repo.list(O, 'lead'), cases = repo.list(O, 'case'), pays = repo.list(O, 'payment');
      return {
        leads: leads.filter(l => ['new', 'human_requested', 'contacted'].includes(l.stage)).length,
        meetings: leads.filter(l => ['meeting_scheduled', 'reminded'].includes(l.stage)).length,
        cases_missing_documents: cases.filter(c => c.documents.some(d => d.status !== 'received')).length,
        claims_awaiting_lawyer: cases.filter(c => ['ready_for_claim', 'recognized', 'temporary_disability'].includes(c.stage)).length,
        nii_decisions: cases.filter(c => c.stage === 'decision_received').length,
        committees: cases.filter(c => c.stage === 'committee_scheduled').length,
        billing_open: pays.filter(p => p.status !== 'invoiced').length,
        temporary_disability: cases.filter(c => c.stage === 'temporary_disability').length,
        open_alerts: repo.list(O, 'alert', a => a.open).length
      };
    };
    ctx.alerts = (role) => repo.list(O, 'alert', a => a.open && (!role || a.to === role));
    return ctx;
  }

  return {
    repo, connectors,
    officeIds: Object.keys(offices),
    office(id) {
      if (!offices[id]) throw new NotFoundError(`office ${id} not found`);
      if (!built.has(id)) built.set(id, build(offices[id]));
      return built.get(id);
    }
  };
}
