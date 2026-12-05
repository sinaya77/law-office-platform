// Israeli invoicing service (provider not chosen yet). Mock issues numbered tax invoice-receipts.
export function mockInvoicing() {
  const issued = [];
  return {
    issued,
    async issueInvoiceReceipt({ officeId, clientName, amountBeforeVat, vat, total }) {
      const doc = { number: 1000 + issued.length + 1, officeId, clientName, amountBeforeVat, vat, total, type: 'חשבונית מס קבלה' };
      issued.push(doc);
      return doc;
    }
  };
}
