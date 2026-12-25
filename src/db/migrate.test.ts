import { readFileSync } from 'fs';
import path from 'path';

import { MIGRATIONS } from './migrations';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: new (path: string) => any };

describe('database updates', () => {
  it('change the tables and the version in one step', () => {
    // The app closed (or failed) in the middle of an update: nothing of it may stay.
    const db = new DatabaseSync(':memory:');
    MIGRATIONS.forEach((m, v) => {
      db.exec('BEGIN');
      db.exec(`${m}\nPRAGMA user_version = ${v + 1};`);
      db.exec('ROLLBACK');
      expect(db.prepare('PRAGMA user_version').get().user_version).toBe(v);
      db.exec('BEGIN');
      db.exec(`${m}\nPRAGMA user_version = ${v + 1};`);
      db.exec('COMMIT');
      expect(db.prepare('PRAGMA user_version').get().user_version).toBe(v + 1);
    });
    db.close();
    expect(readFileSync(path.join(__dirname, 'db.ts'), 'utf8')).toContain('PRAGMA user_version = ${v + 1};`');
  });
});
