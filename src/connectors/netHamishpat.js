// Net HaMishpat (courts). Live version: the Courts Administration's official SOAP interface,
// authenticated with the lawyer's smart-card client certificate. Services: decisions, documents,
// party activities, lookup tables, proceedings, pleadings, protocols, hearings.
// Same item shape as mezaytzim: { ref, type, title, fields }.
export function mockNetHamishpat() {
  const queue = [];
  return {
    enqueue(item) { queue.push(item); },
    async fetchNewItems() { return queue.splice(0, queue.length); }
  };
}
