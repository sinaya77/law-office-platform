// WhatsApp messaging.
// mock: keeps an outbox in memory for tests and the demo.
// live: Meta WhatsApp Cloud API. Needs WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_API_VERSION.
// In development, Meta's free test number can message up to 5 verified recipients.

export function mockMessaging() {
  const outbox = [];
  return {
    outbox,
    async send({ officeId, to, text }) {
      const m = { officeId, to, text, at: new Date().toISOString(), status: 'sent' };
      outbox.push(m);
      return m;
    }
  };
}

export function liveMessaging(env = process.env) {
  const { WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_API_VERSION } = env;
  const base = env.WHATSAPP_API_BASE || 'https://graph.facebook.com';
  return {
    async send({ to, text }) {
      if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_API_VERSION) {
        throw new Error('WhatsApp live mode needs WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_API_VERSION');
      }
      const res = await fetch(`${base}/${WHATSAPP_API_VERSION}/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ messaging_product: 'whatsapp', to: String(to).replace(/\D/g, ''), type: 'text', text: { body: text } })
      });
      if (!res.ok) throw new Error(`WhatsApp send failed: ${res.status} ${await res.text()}`);
      return { to, text, status: 'sent' };
    }
  };
}
