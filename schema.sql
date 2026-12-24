CREATE SCHEMA IF NOT EXISTS networking;

CREATE TABLE IF NOT EXISTS networking.connections (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT DEFAULT '',
  email TEXT DEFAULT '',
  company TEXT DEFAULT '',
  position TEXT DEFAULT '',
  connected_on DATE,
  yoe NUMERIC,
  yoe_source TEXT,
  band TEXT,
  domain TEXT,
  is_ai BOOLEAN DEFAULT false,
  is_product BOOLEAN DEFAULT false,
  starred BOOLEAN DEFAULT false
);

-- CREATE TABLE IF NOT EXISTS does not change a table that already exists.
ALTER TABLE networking.connections ADD COLUMN IF NOT EXISTS starred BOOLEAN DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_c_url     ON networking.connections(url);
CREATE INDEX IF NOT EXISTS idx_c_company ON networking.connections(company);
CREATE INDEX IF NOT EXISTS idx_c_band    ON networking.connections(band);
CREATE INDEX IF NOT EXISTS idx_c_domain  ON networking.connections(domain);