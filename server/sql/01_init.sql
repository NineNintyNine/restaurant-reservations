CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS restaurant_settings (
  id SERIAL PRIMARY KEY,
  settings_date DATE UNIQUE,
  open_time TIME NOT NULL DEFAULT '11:00',
  close_time TIME NOT NULL DEFAULT '22:00',
  total_tables INT NOT NULL DEFAULT 25,
  party_tables INT NOT NULL DEFAULT 3,
  max_capacity INT NOT NULL DEFAULT 100,
  reservation_duration_minutes INT NOT NULL DEFAULT 45,
  slot_interval_small_minutes INT NOT NULL DEFAULT 15,
  slot_interval_large_minutes INT NOT NULL DEFAULT 45,
  is_closed BOOLEAN NOT NULL DEFAULT FALSE,
  blackouts JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- default settings row
INSERT INTO restaurant_settings (settings_date)
VALUES ('1970-01-01')
ON CONFLICT (settings_date) DO NOTHING;

CREATE TABLE IF NOT EXISTS reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  res_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  party_size INT NOT NULL CHECK (party_size > 0),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  table_type TEXT NOT NULL CHECK (table_type IN ('REGULAR','PARTY')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_times CHECK (end_time > start_time)
);

CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations(res_date);
CREATE INDEX IF NOT EXISTS idx_reservations_overlap ON reservations(res_date, start_time, end_time);
