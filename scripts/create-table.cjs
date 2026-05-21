const Database = require('better-sqlite3');
const db = new Database('prisma/dev.db');
db.exec(`
CREATE TABLE IF NOT EXISTS Station (
  id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  sourceId TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  state TEXT NOT NULL,
  county TEXT,
  huc TEXT,
  elevation REAL,
  drainageArea REAL,
  availableParams TEXT DEFAULT '[]',
  metadata TEXT DEFAULT '{}',
  lastSyncedAt DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_station_source ON Station(source);
CREATE INDEX IF NOT EXISTS idx_station_state ON Station(state);
CREATE INDEX IF NOT EXISTS idx_station_type ON Station(type);
CREATE INDEX IF NOT EXISTS idx_station_coords ON Station(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_station_name ON Station(name);
`);
console.log('Table created:', db.prepare('SELECT COUNT(*) as c FROM Station').get());
db.close();
