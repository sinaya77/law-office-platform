// National Insurance representatives' site (מערכת מייצגים).
// There is no API. Live version: an agent on an office PC reads new items after a staff member
// logs in with the smart card. Blocked until National Insurance confirms automated reading is allowed.
//
// Item shape (shared with netHamishpat): { ref, type, title, fields }
// type: recognition | rejection | document_request | committee_summons | protocol | payment_slip | general
// ref: the NII claim reference stored on the case when the claim was filed.

export function mockMezaytzim() {
  const queue = [];
  const filed = [];
  return {
    filed,
    // Tests and the demo put invented letters here.
    enqueue(item) { queue.push(item); },
    async fetchNewItems() { return queue.splice(0, queue.length); },
    async submit({ officeId, caseId, kind, attachments }) {
      const ref = `MZ-${new Date().getFullYear()}-${String(10000 + filed.length + 1)}`;
      filed.push({ officeId, caseId, kind, attachments, ref });
      return { ref, status: 'submitted' };
    }
  };
}
