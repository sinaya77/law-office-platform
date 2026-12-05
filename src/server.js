// HTTP API. Development only: the acting person is passed in the X-Actor header as "role:id"
// (for example "nofar:nofar", "lawyer:tali"). Real sign-in (Microsoft 365) replaces this before launch.
import { createServer } from 'node:http';
import { createApp } from './app.js';

const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body, null, 2)); };
const readBody = req => new Promise((ok, bad) => { let d = ''; req.on('data', c => { d += c; if (d.length > 1e6) req.destroy(); }); req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch { bad(Object.assign(new Error('invalid JSON'), { status: 400 })); } }); });
const actorOf = req => { const [role, id] = String(req.headers['x-actor'] || '').split(':'); return role ? { role, id: id || role } : null; };

export function makeHandler(app) {
  const routes = [
    ['GET', /^\/health$/, async () => ({ ok: true, offices: app.officeIds })],
    ['POST', /^\/([\w-]+)\/webhooks\/whatsapp$/, async (o, b) => o.inbound(b)],
    ['GET', /^\/([\w-]+)\/dashboard$/, async o => o.dashboard()],
    ['GET', /^\/([\w-]+)\/alerts$/, async (o, b, a, q) => o.alerts(q.get('role'))],
    ['GET', /^\/([\w-]+)\/leads$/, async o => o.leads.list()],
    ['POST', /^\/([\w-]+)\/leads\/(\d+)\/call$/, async (o, b, a, q, id) => o.leads.logCall(id, a, b)],
    ['POST', /^\/([\w-]+)\/leads\/(\d+)\/meeting$/, async (o, b, a, q, id) => o.leads.scheduleMeeting(id, a, b)],
    ['POST', /^\/([\w-]+)\/leads\/(\d+)\/decision$/, async (o, b, a, q, id) => o.leads.decide(id, a, b)],
    ['POST', /^\/([\w-]+)\/leads\/(\d+)\/open-case$/, async (o, b, a, q, id) => o.leads.openCase(id, a, b)],
    ['POST', /^\/([\w-]+)\/jobs\/meeting-reminders$/, async o => ({ sent: await o.leads.sendDueReminders() })],
    ['GET', /^\/([\w-]+)\/cases$/, async o => o.cases.list()],
    ['GET', /^\/([\w-]+)\/cases\/(\d+)$/, async (o, b, a, q, id) => o.cases.view(id)],
    ['POST', /^\/([\w-]+)\/cases\/(\d+)\/actions\/(\w+)$/, async (o, b, a, q, id, action) => o.cases.perform(id, action, a, b)],
    ['POST', /^\/([\w-]+)\/cases\/(\d+)\/documents\/assign$/, async (o, b, a, q, id) => o.cases.assignDocument(id, b, a)],
    ['POST', /^\/([\w-]+)\/jobs\/scan$/, async o => o.scan.run()],
    ['GET', /^\/([\w-]+)\/payments$/, async o => o.billing.list()],
    ['POST', /^\/([\w-]+)\/payments\/(\d+)\/(approve|remind|paid|invoice)$/, async (o, b, a, q, id, step) => {
      const f = { approve: 'approve', remind: 'remind', paid: 'markPaid', invoice: 'issueInvoice' }[step];
      return o.billing[f](id, a);
    }]
  ];

  return async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      for (const [method, re, fn] of routes) {
        const m = req.method === method && url.pathname.match(re);
        if (!m) continue;
        const [, officeId, ...rest] = m;
        const office = re.source.startsWith('^\\/health') ? null : app.office(officeId);
        const body = req.method === 'POST' ? await readBody(req) : {};
        return json(res, 200, await fn(office, body, actorOf(req), url.searchParams, ...rest));
      }
      json(res, 404, { error: 'not found' });
    } catch (e) {
      json(res, e.status || 500, { error: e.message });
    }
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = createApp({ dbFile: process.env.DB_FILE || 'dev.sqlite' });
  const port = Number(process.env.PORT || 3000);
  createServer(makeHandler(app)).listen(port, () => console.log(`API on http://localhost:${port} (connectors: ${app.connectors.mode})`));
}
