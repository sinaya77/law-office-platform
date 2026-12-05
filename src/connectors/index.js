// Outside services. Each has a mock (development and tests) and a live version.
// CONNECTORS_MODE=mock|live sets the default (mock). Any single service can be overridden with
// <NAME>_MODE, e.g. MESSAGING_MODE=live to try real WhatsApp while everything else stays mock.
import { mockMessaging, liveMessaging } from './messaging.js';
import { mockCalendar } from './calendar.js';
import { mockMezaytzim } from './mezaytzim.js';
import { mockNetHamishpat } from './netHamishpat.js';
import { mockInvoicing } from './invoicing.js';

const notYet = name => new Proxy({}, { get: () => () => { throw new Error(`${name}: live connector not built yet (see docs/decisions)`); } });

const BUILDERS = {
  messaging: { mock: mockMessaging, live: liveMessaging },
  calendar: { mock: mockCalendar, live: () => notYet('calendar') },
  mezaytzim: { mock: mockMezaytzim, live: () => notYet('mezaytzim') },
  netHamishpat: { mock: mockNetHamishpat, live: () => notYet('netHamishpat') },
  invoicing: { mock: mockInvoicing, live: () => notYet('invoicing') }
};

export function createConnectors(mode, env = process.env) {
  const fallback = mode || env.CONNECTORS_MODE || 'mock';
  const out = { mode: fallback, modes: {} };
  for (const [name, b] of Object.entries(BUILDERS)) {
    const m = env[`${name.toUpperCase()}_MODE`] || fallback;
    if (!b[m]) throw new Error(`unknown mode "${m}" for ${name}`);
    out[name] = b[m]();
    out.modes[name] = m;
  }
  return out;
}
