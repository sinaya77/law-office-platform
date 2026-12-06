// Meta WhatsApp Cloud API webhook: verification, signatures, parsing, routing, duplicates.
// Invented phone numbers and ids only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { makeHandler } from '../src/server.js';
import { parseWebhook, verifySignature, officeForPhoneNumberId } from '../src/connectors/whatsappWebhook.js';

const SECRET = 'test-app-secret';
const ENV = { WHATSAPP_VERIFY_TOKEN: 'verify-me', WHATSAPP_APP_SECRET: SECRET, WHATSAPP_ROUTES: '100200300:tali-dayan', LOG_WHATSAPP: 'off' };

const payload = (messages, { phoneNumberId = '100200300', name = 'לקוח לדוגמה' } = {}) => ({
  object: 'whatsapp_business_account',
  entry: [{ id: 'waba-1', changes: [{ field: 'messages', value: {
    messaging_product: 'whatsapp',
    metadata: { display_phone_number: '15550000000', phone_number_id: phoneNumberId },
    contacts: [{ profile: { name }, wa_id: '972500000123' }],
    messages
  } }] }]
});
const text = (id, body) => ({ from: '972500000123', id, timestamp: '1765000000', type: 'text', text: { body } });
const sign = body => 'sha256=' + createHmac('sha256', SECRET).update(body).digest('hex');

async function serve(env = ENV) {
  const app = createApp();
  const server = createServer(makeHandler(app, env)).listen(0);
  await new Promise(r => server.once('listening', r));
  const base = `http://localhost:${server.address().port}`;
  return { app, base, close: () => new Promise(r => server.close(r)) };
}

test('parses text, document and image messages; ignores delivery statuses', () => {
  const p = payload([
    text('wamid.1', 'שלום'),
    { from: '972500000123', id: 'wamid.2', type: 'document', document: { id: 'media-9', filename: 'tlush.pdf', caption: 'תלוש שכר', mime_type: 'application/pdf' } },
    { from: '972500000123', id: 'wamid.3', type: 'image', image: { id: 'media-10', mime_type: 'image/jpeg', caption: 'סיכום מיון' } },
    { from: '972500000123', id: 'wamid.4', type: 'interactive', interactive: { type: 'button_reply', button_reply: { id: '1', title: 'עברית' } } }
  ]);
  p.entry[0].changes.push({ field: 'messages', value: { metadata: { phone_number_id: '100200300' }, statuses: [{ id: 'wamid.0', status: 'delivered' }] } });
  const m = parseWebhook(p);
  assert.equal(m.length, 4);
  assert.deepEqual(m[0], { messageId: 'wamid.1', phoneNumberId: '100200300', from: '+972500000123', name: 'לקוח לדוגמה', text: 'שלום', filename: null, mediaId: null });
  assert.equal(m[1].filename, 'tlush.pdf');
  assert.equal(m[1].text, 'תלוש שכר');
  assert.equal(m[2].filename, 'whatsapp-image-media-10.jpg');
  assert.equal(m[3].text, 'עברית');
});

test('signature check accepts Meta\'s HMAC and rejects anything else', () => {
  const body = JSON.stringify(payload([text('wamid.1', 'x')]));
  assert.equal(verifySignature(body, sign(body), SECRET), true);
  assert.equal(verifySignature(body, sign(body + ' '), SECRET), false);
  assert.equal(verifySignature(body, undefined, SECRET), false);
  assert.equal(verifySignature(body, 'sha256=short', SECRET), false);
});

test('office is chosen by the receiving phone number id', () => {
  assert.equal(officeForPhoneNumberId('100200300', '100200300:tali-dayan,999:other', ['tali-dayan', 'other']), 'tali-dayan');
  assert.equal(officeForPhoneNumberId('555', '', ['tali-dayan']), 'tali-dayan', 'single office needs no routing table');
  assert.equal(officeForPhoneNumberId('555', '', ['a', 'b']), null);
});

test('GET handshake echoes the challenge only with the right verify token', async () => {
  const s = await serve();
  try {
    let r = await fetch(`${s.base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345`);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), '12345');
    r = await fetch(`${s.base}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345`);
    assert.equal(r.status, 403);
  } finally { await s.close(); }
});

test('signed POST runs the bot and replies; unsigned POST is refused; retries are ignored', async () => {
  const s = await serve();
  try {
    const body = JSON.stringify(payload([text('wamid.A', 'שלום')]));
    let r = await fetch(`${s.base}/webhooks/whatsapp`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': sign(body) }, body });
    assert.equal(r.status, 200);
    const out = s.app.connectors.messaging.outbox;
    assert.equal(out.length, 1);
    assert.equal(out[0].to, '+972500000123');
    assert.match(out[0].text, /שלום, הגעתם למשרדה של עורכת הדין טלי דיין/);

    // Meta retries the same message id: no second reply.
    await fetch(`${s.base}/webhooks/whatsapp`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': sign(body) }, body });
    assert.equal(out.length, 1);

    r = await fetch(`${s.base}/webhooks/whatsapp`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    assert.equal(r.status, 401);
    assert.equal(out.length, 1);
  } finally { await s.close(); }
});

test('live sender posts Meta\'s message format with the token, to digits only', async () => {
  const { liveMessaging } = await import('../src/connectors/messaging.js');
  let seen;
  const fake = createServer((req, res) => {
    let d = ''; req.on('data', c => { d += c; });
    req.on('end', () => { seen = { url: req.url, auth: req.headers.authorization, body: JSON.parse(d) }; res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"messages":[{"id":"wamid.X"}]}'); });
  }).listen(0);
  await new Promise(r => fake.once('listening', r));
  try {
    const m = liveMessaging({ WHATSAPP_TOKEN: 'tok', WHATSAPP_PHONE_NUMBER_ID: '100200300', WHATSAPP_API_VERSION: 'vX', WHATSAPP_API_BASE: `http://localhost:${fake.address().port}` });
    await m.send({ to: '+972-50-000-0123', text: 'שלום' });
    assert.equal(seen.url, '/vX/100200300/messages');
    assert.equal(seen.auth, 'Bearer tok');
    assert.deepEqual(seen.body, { messaging_product: 'whatsapp', to: '972500000123', type: 'text', text: { body: 'שלום' } });
    await assert.rejects(liveMessaging({}).send({ to: '1', text: 'x' }), /needs WHATSAPP_TOKEN/);
  } finally { await new Promise(r => fake.close(r)); }
});

test('one service can go live while the rest stay mock', async () => {
  const { createConnectors } = await import('../src/connectors/index.js');
  const c = createConnectors(undefined, { MESSAGING_MODE: 'live' });
  assert.deepEqual(c.modes, { messaging: 'live', calendar: 'mock', mezaytzim: 'mock', netHamishpat: 'mock', invoicing: 'mock' });
  assert.throws(() => createConnectors(undefined, { CALENDAR_MODE: 'other' }), /unknown mode/);
});

test('the WhatsApp profile name is kept on the new lead', async () => {
  const s = await serve();
  try {
    const steps = ['שלום', '1', '12', 'שאלה כללית'];
    for (const [i, t] of steps.entries()) {
      const body = JSON.stringify(payload([text(`wamid.N${i}`, t)], { name: 'דנה לדוגמה' }));
      await fetch(`${s.base}/webhooks/whatsapp`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Hub-Signature-256': sign(body) }, body });
    }
    const lead = s.app.office('tali-dayan').leads.list()[0];
    assert.equal(lead.client.whatsapp_name, 'דנה לדוגמה');
    assert.equal(lead.area, 'other');
  } finally { await s.close(); }
});
