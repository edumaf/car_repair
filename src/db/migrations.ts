// Ordered schema migrations (CLAUDE.md §5.2), tracked with SQLite's user_version pragma.
// Append new entries; never edit a migration that has shipped.
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE IF NOT EXISTS cars (
    id TEXT PRIMARY KEY NOT NULL,
    created_at INTEGER NOT NULL,
    vin TEXT,
    year INTEGER,
    make TEXT,
    model TEXT,
    trim TEXT,
    body TEXT,
    powertrain TEXT NOT NULL DEFAULT 'gas' CHECK (powertrain IN ('gas','diesel','hybrid','ev')),
    engine_desc TEXT,
    drive TEXT,
    asking_price REAL,
    mileage INTEGER,
    seller_type TEXT NOT NULL DEFAULT 'unknown' CHECK (seller_type IN ('private','dealer','unknown')),
    listing_text TEXT,
    nickname TEXT,
    status TEXT NOT NULL DEFAULT 'considering' CHECK (status IN ('considering','bought','passed')),
    vehicle_report_json TEXT,
    verdict TEXT,
    verdict_json TEXT,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS cars_updated_at ON cars (updated_at DESC);

  CREATE TABLE IF NOT EXISTS answers (
    car_id TEXT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    answer TEXT NOT NULL CHECK (answer IN ('ok','problem','not_sure','skip')),
    ai_suggested INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    photo_uris_json TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (car_id, item_id)
  );

  CREATE TABLE IF NOT EXISTS photo_checks (
    id TEXT PRIMARY KEY NOT NULL,
    car_id TEXT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    photo_uri TEXT NOT NULL,
    result_json TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS photo_checks_car ON photo_checks (car_id, item_id);

  CREATE TABLE IF NOT EXISTS comparables (
    id TEXT PRIMARY KEY NOT NULL,
    car_id TEXT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    price REAL NOT NULL,
    mileage INTEGER,
    year INTEGER,
    source_note TEXT
  );
  CREATE INDEX IF NOT EXISTS comparables_car ON comparables (car_id);

  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,
  // 2: answers.answer may be NULL (a note or photo saved before the item is answered).
  `
  CREATE TABLE answers_v2 (
    car_id TEXT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL,
    answer TEXT CHECK (answer IS NULL OR answer IN ('ok','problem','not_sure','skip')),
    ai_suggested INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    photo_uris_json TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (car_id, item_id)
  );
  INSERT INTO answers_v2 SELECT car_id, item_id, answer, ai_suggested, note, photo_uris_json, updated_at FROM answers;
  DROP TABLE answers;
  ALTER TABLE answers_v2 RENAME TO answers;
  `,
  // 3: link a car to our model database (CLAUDE.md §20) and remember the mileage unit.
  `
  ALTER TABLE cars ADD COLUMN model_id TEXT;
  ALTER TABLE cars ADD COLUMN engine_id TEXT;
  ALTER TABLE cars ADD COLUMN mileage_unit TEXT NOT NULL DEFAULT 'mi';
  `,
  // 4: people who sell (owner, 2026-12-22): whose car it is, what was paid and got for it, and what was spent on it.
  // Days are "2026-12-22" texts, so a time zone never moves them.
  `
  ALTER TABLE cars ADD COLUMN purpose TEXT NOT NULL DEFAULT 'buy' CHECK (purpose IN ('buy','sell'));
  ALTER TABLE cars ADD COLUMN paid_price REAL;
  ALTER TABLE cars ADD COLUMN paid_on TEXT;
  ALTER TABLE cars ADD COLUMN target_price REAL;
  ALTER TABLE cars ADD COLUMN goal_profit REAL;
  ALTER TABLE cars ADD COLUMN sold_price REAL;
  ALTER TABLE cars ADD COLUMN sold_on TEXT;
  ALTER TABLE cars ADD COLUMN ready_json TEXT NOT NULL DEFAULT '[]';
  CREATE TABLE costs (
    id TEXT PRIMARY KEY NOT NULL,
    car_id TEXT NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    amount REAL NOT NULL,
    note TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX costs_car ON costs (car_id);
  `,
  // 5: the user's own photo of the car (a file on the phone).
  `
  ALTER TABLE cars ADD COLUMN photo_uri TEXT;
  `,
];
