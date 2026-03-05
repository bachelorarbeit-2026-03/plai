-- Access Codes Database Setup

CREATE TABLE access_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  remaining_uses INTEGER NOT NULL
);

CREATE INDEX idx_code ON access_codes(code);

-- INSERT INTO access_codes (code, remaining_uses) VALUES
-- ('PLAI', 100),
-- ('TEST', 100),
