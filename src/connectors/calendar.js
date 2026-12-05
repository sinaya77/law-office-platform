// Office calendar (Outlook through Microsoft Graph when live). Mock keeps events in memory.
export function mockCalendar() {
  const events = [];
  return {
    events,
    async create({ officeId, title, start, location, attendees = [] }) {
      const e = { id: events.length + 1, officeId, title, start, location, attendees };
      events.push(e);
      return e;
    },
    async move(id, start) {
      const e = events.find(x => x.id === id);
      if (e) e.start = start;
      return e;
    }
  };
}
