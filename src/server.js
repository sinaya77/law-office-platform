// HTTP API. Development only: the acting person is passed in the X-Actor header as "role:id"
// (for example "nofar:nofar", "lawyer:tali"). Real sign-in (Microsoft 365) replaces this before launch.
import { createServer } from 'node:http';
import { createApp } from './app.js';
import { parseWebhook, verifySignature, officeForPhoneNumberId } from './connectors/whatsappWebhook.js';

const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(body, null, 2)); };
const readRaw = req => new Promise((ok, bad) => { const chunks = []; let n = 0; req.on('data', c => { n += c.length; if (n > 1e6) { req.destroy(); bad(Object.assign(new Error('body too large'), { status: 413 })); } else chunks.push(c); }); req.on('end', () => ok(Buffer.concat(chunks).toString('utf8'))); req.on('error', bad); });
const parse = raw => { try { return raw ? JSON.parse(raw) : {}; } catch { throw Object.assign(new Error('invalid JSON'), { status: 400 }); } };
const readBody = async req => parse(await readRaw(req));
const actorOf = req => { const [role, id] = String(req.headers['x-actor'] || '').split(':'); return role ? { role, id: id || role } : null; };

// Meta WhatsApp Cloud API webhook. GET = subscription handshake, POST = incoming messages.
async function whatsappWebhook(app, env, req, res, url) {
  if (req.method === 'GET') {
    const ok = url.searchParams.get('hub.mode') === 'subscribe' && env.WHATSAPP_VERIFY_TOKEN && url.searchParams.get('hub.verify_token') === env.WHATSAPP_VERIFY_TOKEN;
    res.writeHead(ok ? 200 : 403, { 'Content-Type': 'text/plain' });
    return res.end(ok ? url.searchParams.get('hub.challenge') || '' : 'forbidden');
  }
  const raw = await readRaw(req);
  if (!verifySignature(raw, req.headers['x-hub-signature-256'], env.WHATSAPP_APP_SECRET)) return json(res, 401, { error: 'bad signature' });
  const results = [];
  for (const m of parseWebhook(parse(raw))) {
    const officeId = officeForPhoneNumberId(m.phoneNumberId, env.WHATSAPP_ROUTES, app.officeIds);
    if (!officeId) { results.push({ messageId: m.messageId, status: 'no office for this number' }); continue; }
    // Meta retries deliveries; act on each message id once.
    if (app.repo.find(officeId, 'wa_message', x => x.message_id === m.messageId)) { results.push({ messageId: m.messageId, status: 'duplicate' }); continue; }
    app.repo.insert(officeId, 'wa_message', { message_id: m.messageId, from: m.from });
    try {
      const r = await app.office(officeId).inbound({ from: m.from, text: m.text, filename: m.filename, name: m.name });
      results.push({ messageId: m.messageId, status: 'handled', routedTo: r.routedTo });
      if (env.LOG_WHATSAPP !== 'off') console.log(`whatsapp in  ${officeId} ${m.from.slice(0, 6)}… → ${r.routedTo}`);
    } catch (e) {
      console.error(`whatsapp ${m.messageId}: ${e.message}`);
      results.push({ messageId: m.messageId, status: 'error' });
    }
  }
  // Always 200 after a valid signature, so Meta does not keep retrying a message we already logged.
  return json(res, 200, { results });
}

export function makeHandler(app, env = process.env) {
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
      if (url.pathname === '/webhooks/whatsapp' && ['GET', 'POST'].includes(req.method)) return await whatsappWebhook(app, env, req, res, url);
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
  try { process.loadEnvFile(); } catch { /* no .env file: use the real environment */ }
  const app = createApp({ dbFile: process.env.DB_FILE || 'dev.sqlite' });
  const port = Number(process.env.PORT || 3000);
  createServer(makeHandler(app)).listen(port, () => {
    console.log(`API on http://localhost:${port}`);
    console.log(`connectors: ${Object.entries(app.connectors.modes).map(([k, v]) => `${k}=${v}`).join(', ')}`);
    if (app.connectors.modes.messaging === 'live') console.log('WhatsApp webhook: POST/GET /webhooks/whatsapp');
  });
}
