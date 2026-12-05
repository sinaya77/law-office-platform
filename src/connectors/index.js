// Outside services. Each has a mock (development and tests) and a live version.
// Choose with CONNECTORS_MODE=mock|live (default mock). Live versions are added one at a time.
import { mockMessaging, liveMessaging } from './messaging.js';
import { mockCalendar } from './calendar.js';
import { mockMezaytzim } from './mezaytzim.js';
import { mockNetHamishpat } from './netHamishpat.js';
import { mockInvoicing } from './invoicing.js';

const notYet = name => new Proxy({}, { get: () => () => { throw new Error(`${name}: live connector not built yet (see docs/decisions)`); } });

export function createConnectors(mode = process.env.CONNECTORS_MODE || 'mock') {
  if (mode === 'mock') {
    return { mode, messaging: mockMessaging(), calendar: mockCalendar(), mezaytzim: mockMezaytzim(), netHamishpat: mockNetHamishpat(), invoicing: mockInvoicing() };
  }
  if (mode === 'live') {
    return { mode, messaging: liveMessaging(), calendar: notYet('calendar'), mezaytzim: notYet('mezaytzim'), netHamishpat: notYet('netHamishpat'), invoicing: notYet('invoicing') };
  }
  throw new Error(`unknown CONNECTORS_MODE "${mode}"`);
}
