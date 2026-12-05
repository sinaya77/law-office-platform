// Storage layer. The only module that knows about the database.
// Today: built-in SQLite (node:sqlite). Planned: PostgreSQL, same API.
// Every function takes an officeId first: no read or write crosses offices.
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  office_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS records_office_kind ON records (office_id, kind);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  office_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  record_id INTEGER NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_record ON events (office_id, kind, record_id);
`;

function need(officeId) {
  if (!officeId || typeof officeId !== 'string') throw new Error('officeId is required');
}

export function openRepo(file = ':memory:', clock = () => new Date()) {
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  const now = () => clock().toISOString();
  const row = r => (r ? { id: r.id, ...JSON.parse(r.data) } : null);

  return {
    insert(officeId, kind, data) {
      need(officeId);
      const t = now();
      const r = db.prepare('INSERT INTO records (office_id, kind, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
        .run(officeId, kind, JSON.stringify(data), t, t);
      return { id: Number(r.lastInsertRowid), ...data };
    },
    get(officeId, kind, id) {
      need(officeId);
      return row(db.prepare('SELECT * FROM records WHERE office_id = ? AND kind = ? AND id = ?').get(officeId, kind, Number(id)));
    },
    update(officeId, kind, id, patch) {
      const cur = this.get(officeId, kind, id);
      if (!cur) throw new Error(`${kind} ${id} not found`);
      const { id: _drop, ...rest } = { ...cur, ...patch };
      db.prepare('UPDATE records SET data = ?, updated_at = ? WHERE office_id = ? AND kind = ? AND id = ?')
        .run(JSON.stringify(rest), now(), officeId, kind, Number(id));
      return { id: cur.id, ...rest };
    },
    list(officeId, kind, pred = () => true) {
      need(officeId);
      return db.prepare('SELECT * FROM records WHERE office_id = ? AND kind = ? ORDER BY id').all(officeId, kind).map(row).filter(pred);
    },
    find(officeId, kind, pred) {
      return this.list(officeId, kind, pred)[0] || null;
    },
    log(officeId, kind, recordId, actor, action, detail = '') {
      need(officeId);
      db.prepare('INSERT INTO events (office_id, kind, record_id, actor, action, detail, at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .run(officeId, kind, Number(recordId), actor, action, detail, now());
    },
    history(officeId, kind, recordId) {
      need(officeId);
      return db.prepare('SELECT actor, action, detail, at FROM events WHERE office_id = ? AND kind = ? AND record_id = ? ORDER BY id')
        .all(officeId, kind, Number(recordId)).map(r => ({ ...r }));
    },
    close() { db.close(); }
  };
}
