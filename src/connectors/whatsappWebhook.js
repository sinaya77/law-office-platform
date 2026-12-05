// Incoming side of the Meta WhatsApp Cloud API: signature check, payload parsing, office routing.
import { createHmac, timingSafeEqual } from 'node:crypto';

// Meta signs each POST with the app secret: header "X-Hub-Signature-256: sha256=<hex HMAC of raw body>".
export function verifySignature(rawBody, header, appSecret) {
  if (!header || !appSecret || !String(header).startsWith('sha256=')) return false;
  const expected = Buffer.from(createHmac('sha256', appSecret).update(rawBody).digest('hex'));
  const got = Buffer.from(String(header).slice(7));
  return got.length === expected.length && timingSafeEqual(got, expected);
}

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };

// Flattens a webhook payload into the messages we act on. Delivery statuses are ignored.
// Media is not downloaded yet: a file is represented by its name (documents) or a generated
// name (images), and its caption is used as text for document matching.
export function parseWebhook(body) {
  const out = [];
  for (const entry of body?.entry || []) {
    for (const change of entry.changes || []) {
      const v = change.value || {};
      const phoneNumberId = v.metadata?.phone_number_id || null;
      const names = Object.fromEntries((v.contacts || []).map(c => [c.wa_id, c.profile?.name || null]));
      for (const m of v.messages || []) {
        const base = { messageId: m.id, phoneNumberId, from: '+' + String(m.from).replace(/\D/g, ''), name: names[m.from] || null, text: '', filename: null, mediaId: null };
        if (m.type === 'text') base.text = m.text?.body || '';
        else if (m.type === 'interactive') base.text = m.interactive?.button_reply?.title || m.interactive?.list_reply?.title || '';
        else if (m.type === 'button') base.text = m.button?.text || '';
        else if (m.type === 'document') Object.assign(base, { text: m.document?.caption || '', filename: m.document?.filename || `whatsapp-document-${m.document?.id}`, mediaId: m.document?.id || null });
        else if (['image', 'video', 'audio'].includes(m.type)) {
          const media = m[m.type] || {};
          Object.assign(base, { text: media.caption || '', filename: `whatsapp-${m.type}-${media.id}.${EXT[media.mime_type] || 'bin'}`, mediaId: media.id || null });
        } else continue; // stickers, reactions, locations: not used
        out.push(base);
      }
    }
  }
  return out;
}

// WHATSAPP_ROUTES="phoneNumberId:officeId,phoneNumberId:officeId". With one office, no table is needed.
export function officeForPhoneNumberId(phoneNumberId, routes = '', officeIds = []) {
  for (const pair of String(routes).split(',').map(s => s.trim()).filter(Boolean)) {
    const [pid, office] = pair.split(':');
    if (pid === phoneNumberId && officeIds.includes(office)) return office;
  }
  return officeIds.length === 1 ? officeIds[0] : null;
}
