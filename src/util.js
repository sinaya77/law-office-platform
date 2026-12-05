// Small shared helpers.

export class WorkflowError extends Error { constructor(m) { super(m); this.status = 409; } }
export class ForbiddenError extends Error { constructor(m) { super(m); this.status = 403; } }
export class NotFoundError extends Error { constructor(m) { super(m); this.status = 404; } }
export class InputError extends Error { constructor(m) { super(m); this.status = 400; } }

// Replace {key} placeholders. Unknown keys stay visible so a missing value is noticed.
export function fill(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
}

// Office message in the client's language, falling back to Hebrew.
export function message(office, key, lang = 'he', vars = {}) {
  const set = office.messages[lang] || {};
  const tpl = set[key] ?? office.messages.he[key];
  if (tpl === undefined) throw new Error(`message "${key}" missing for office ${office.id}`);
  return fill(tpl, vars);
}

// Local date-time strings "YYYY-MM-DDTHH:MM" are handled as text so time zones never shift them.
export const dateOf = dt => { const [y, m, d] = dt.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
export const timeOf = dt => dt.slice(11, 16);
export const shekels = n => '₪' + Math.round(n).toLocaleString('he-IL');
export const firstName = n => String(n || '').trim().split(/\s+/)[0] || '';

// Who is acting. Staff must exist in the office settings and hold the role.
export function checkActor(office, actor) {
  if (!actor || !actor.role) throw new ForbiddenError('actor is required');
  if (actor.role === 'system' || actor.role === 'client') return actor;
  const s = office.staff.find(p => p.id === actor.id);
  if (!s || !s.roles.includes(actor.role)) throw new ForbiddenError(`${actor.id || 'unknown'} cannot act as ${actor.role}`);
  return actor;
}
