-- =============================================================================
-- ፎሊሾ (Fawlesho / Foliishsho) — Production Shared Supabase Schema
-- Hawassa, Ethiopia Fuel Station Queue & 1-Refill-Per-Day (EAT) Enforcement
-- Safe to re-run (idempotent). Run once in Supabase -> SQL Editor -> New Query.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.coordinator_users (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Station Coordinator',
  badge_or_phone TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'CITY_SUPERVISOR' CHECK (role IN ('STATION_COORDINATOR', 'CITY_SUPERVISOR')),
  assigned_station_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.stations (
  id TEXT PRIMARY KEY, -- station-01 through station-15
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  brand_code TEXT NOT NULL,
  area TEXT NOT NULL,
  landmark TEXT NOT NULL DEFAULT '',
  plus_code TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION NOT NULL DEFAULT 7.0504,
  longitude DOUBLE PRECISION NOT NULL DEFAULT 38.4815,
  twenty_four_hours BOOLEAN NOT NULL DEFAULT FALSE,
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  station_status TEXT NOT NULL DEFAULT 'OPEN' CHECK (station_status IN ('OPEN', 'PAUSED', 'CLOSED')),
  fuel_status TEXT NOT NULL DEFAULT 'AVAILABLE' CHECK (fuel_status IN ('AVAILABLE', 'LIMITED', 'OUT_OF_STOCK')),
  active_queue_count INTEGER NOT NULL DEFAULT 0,
  current_serving_number TEXT,
  current_serving_seq INTEGER NOT NULL DEFAULT 1,
  next_ticket_number INTEGER NOT NULL DEFAULT 1,
  estimated_wait_minutes INTEGER NOT NULL DEFAULT 0,
  max_queue_capacity INTEGER NOT NULL DEFAULT 40,
  minutes_per_car INTEGER NOT NULL DEFAULT 4,
  coordinator_note TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.drivers (
  id TEXT PRIMARY KEY,
  user_id TEXT UNIQUE,
  full_name TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  plate_number TEXT NOT NULL,
  vehicle_type TEXT NOT NULL DEFAULT 'SEDAN' CHECK (vehicle_type IN ('SEDAN', 'BAJAJ', 'MINIBUS', 'SUV_PICKUP', 'TRUCK', 'MOTORCYCLE')),
  daily_refill_count INTEGER NOT NULL DEFAULT 0,
  last_refill_date TEXT, -- YYYY-MM-DD in Africa/Addis_Ababa (EAT)
  is_daily_locked BOOLEAN NOT NULL DEFAULT FALSE,
  coordinator_override_active BOOLEAN NOT NULL DEFAULT FALSE,
  last_refill_station_name TEXT,
  last_refill_receipt_code TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'DAILY_LOCKED', 'SUSPENDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.queue_tickets (
  id TEXT PRIMARY KEY,
  ticket_number TEXT NOT NULL,
  queue_number INTEGER NOT NULL DEFAULT 1,
  driver_id TEXT NOT NULL REFERENCES public.drivers(id),
  user_id TEXT,
  driver_name TEXT NOT NULL,
  plate_number TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  station_id TEXT NOT NULL REFERENCES public.stations(id),
  station_name TEXT NOT NULL DEFAULT '',
  station_area TEXT NOT NULL DEFAULT '',
  fuel_type TEXT NOT NULL DEFAULT 'BENZINE' CHECK (fuel_type IN ('BENZINE', 'DIESEL')),
  estimated_wait_minutes INTEGER NOT NULL DEFAULT 0,
  current_serving_number INTEGER NOT NULL DEFAULT 1,
  quota_date_eat TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'WAITING' CHECK (status IN ('WAITING', 'CALLED', 'CHECKED_IN', 'REFUELING', 'COMPLETED', 'CANCELLED', 'NO_SHOW')),
  arrival_window TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  checked_in_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce at most ONE active queue ticket per normalized vehicle plate across all Hawassa stations
CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_ticket_per_plate
  ON public.queue_tickets (UPPER(TRIM(plate_number)))
  WHERE status IN ('WAITING', 'CALLED', 'CHECKED_IN', 'REFUELING');

CREATE TABLE IF NOT EXISTS public.refill_logs (
  id TEXT PRIMARY KEY,
  driver_id TEXT NOT NULL REFERENCES public.drivers(id),
  user_id TEXT,
  plate_number TEXT NOT NULL,
  station_id TEXT NOT NULL REFERENCES public.stations(id),
  station_name TEXT NOT NULL,
  ticket_number TEXT NOT NULL,
  receipt_code TEXT NOT NULL,
  fuel_type TEXT NOT NULL DEFAULT 'BENZINE',
  liters_estimate INTEGER NOT NULL DEFAULT 35,
  refill_date_eat TEXT NOT NULL,
  verified_by_coordinator TEXT NOT NULL,
  override_reason TEXT,
  is_override BOOLEAN NOT NULL DEFAULT FALSE,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.issue_reports (
  id TEXT PRIMARY KEY,
  driver_id TEXT NOT NULL REFERENCES public.drivers(id),
  user_id TEXT,
  plate_number TEXT NOT NULL,
  station_id TEXT NOT NULL REFERENCES public.stations(id),
  station_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('ROAD_BLOCKED', 'PUMP_DOWN', 'FUEL_EMPTY', 'QUEUE_MISMATCH', 'OTHER')),
  notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SUBMITTED' CHECK (status IN ('SUBMITTED', 'SYNCED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sync_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'COORDINATOR' CHECK (actor IN ('DRIVER', 'COORDINATOR')),
  summary TEXT NOT NULL DEFAULT '',
  station_id TEXT NOT NULL,
  ticket_id TEXT,
  driver_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- Seed the 15 Hawassa Fuel Stations (station-01 through station-15)
-- =============================================================================
INSERT INTO public.stations (
  id, name, brand, brand_code, area, landmark, plus_code, latitude, longitude,
  twenty_four_hours, is_open, station_status, fuel_status, active_queue_count,
  current_serving_number, current_serving_seq, next_ticket_number,
  estimated_wait_minutes, max_queue_capacity, minutes_per_car, coordinator_note
) VALUES
  ('station-01', 'TotalEnergies Awassa Menaheria Akabai Service Station', 'TotalEnergies', 'TOTAL_ENERGIES', 'Menaheria', 'Menaheria area, near A8 road', '2FRW+4G Hawassa', 7.0562, 38.4815, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 45, 4, 'Stay clear of A8 main junction until your ticket is called.'),
  ('station-02', 'TotalEnergies Awassa Piassa Service Station', 'TotalEnergies', 'TOTAL_ENERGIES', 'Piassa', 'Piassa Street area', '3F3X+9M Hawassa', 7.0504, 38.4765, FALSE, TRUE, 'OPEN', 'LIMITED', 0, '#Q-001', 1, 1, 0, 35, 5, 'Piassa side-lane staging active; no double-parking.'),
  ('station-03', 'TotalEnergies Awassa University Road Service Station', 'TotalEnergies', 'TOTAL_ENERGIES', 'University Road', 'University Road area', '2GX5+8P Hawassa', 7.0518, 38.4932, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 40, 4, NULL),
  ('station-04', 'Total Awassa Dilla Road S/S Service Station', 'TotalEnergies', 'TOTAL_ENERGIES', 'Dilla Road', 'Towards Dilla road', '2FQX+2J Hawassa', 7.0245, 38.4782, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 40, 4, NULL),
  ('station-05', 'Total Energies Hawassa Mobil', 'TotalEnergies', 'TOTAL_ENERGIES', 'Main Road', 'Hawassa Mobil Junction (3F7J+PMW)', '3F7J+PMW', 7.0643, 38.4817, FALSE, FALSE, 'CLOSED', 'OUT_OF_STOCK', 0, NULL, 1, 1, 0, 30, 4, 'Awaiting tanker delivery.'),
  ('station-06', 'OLA Energy Awassa Tikurwuha', 'OLA Energy', 'OLA_ENERGY', 'Tikurwuha', 'Tikurwuha area (24h)', '3G9R+4C Hawassa', 7.0815, 38.4740, TRUE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 50, 4, '24-hour highway pumps open; fast flow.'),
  ('station-07', 'Olibiya', 'OLA Energy / Oilibya', 'OLA_ENERGY', 'Main Road', 'Main Road area (24h)', '3F5M+7Q Hawassa', 7.0468, 38.4795, TRUE, TRUE, 'OPEN', 'LIMITED', 0, '#Q-001', 1, 1, 0, 35, 5, NULL),
  ('station-08', 'Yetebaberut Beherawi Petroleum — Location 1', 'Yetebaberut (YBP)', 'YETEBABERUT', 'Atote', 'Hawassa Industrial Corridor (2GF2+995)', '2GF2+995', 7.0234, 38.5009, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 40, 4, NULL),
  ('station-09', 'Yetebaberut Beherawi Petroleum — Location 2', 'Yetebaberut (YBP)', 'YETEBABERUT', 'Tabor', 'North Hawassa Arterial (3FPP+CVH)', '3FPP+CVH', 7.0861, 38.4872, FALSE, FALSE, 'CLOSED', 'OUT_OF_STOCK', 0, NULL, 1, 1, 0, 35, 4, 'Out of benzine stock.'),
  ('station-10', 'Gomeju Gas Station — Location 1', 'Gomeju Oil', 'GOMEJU', 'Tabor', 'Tabor Sub-City Junction (2FMX+Q8)', '2FMX+Q8', 7.0344, 38.4983, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 30, 4, NULL),
  ('station-11', 'Gomeju Gas Station — Location 2', 'Gomeju Oil', 'GOMEJU', 'Atote', 'Adare / Atote Road Corridor (2GF2+W67)', '2GF2+W67', 7.0248, 38.5006, FALSE, TRUE, 'OPEN', 'LIMITED', 0, '#Q-001', 1, 1, 0, 25, 6, NULL),
  ('station-12', 'NOC Gas Station', 'NOC Ethiopia', 'NOC', 'Main Road', 'Hawassa Central Main Highway', '3F6P+2K Hawassa', 7.0432, 38.4841, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 45, 4, NULL),
  ('station-13', 'Habesha Gas Station', 'Habesha Petroleum', 'HABESHA', 'Piassa', 'Hayik Dar / Central East (3F3V+89P)', '3F3V+89P', 7.0533, 38.4934, FALSE, TRUE, 'OPEN', 'AVAILABLE', 0, '#Q-001', 1, 1, 0, 30, 4, NULL),
  ('station-14', 'TAF Oil Ethiopia / ታፍ ኦይል ኢትዮጵያ', 'TAF Oil', 'TAF_OIL', 'University Road', 'Menaheria South Ring / University Corridor (3F4V+V96)', '3F4V+V96', 7.0572, 38.4934, FALSE, TRUE, 'OPEN', 'LIMITED', 0, '#Q-001', 1, 1, 0, 30, 5, 'Limited Benzine allocation; keep side road clear.'),
  ('station-15', 'Global Oil', 'Global Oil', 'GLOBAL_OIL', 'Menaheria', 'Misrak Sub-City North Corridor (3FFQ+VPF)', '3FFQ+VPF', 7.0747, 38.4893, FALSE, FALSE, 'CLOSED', 'OUT_OF_STOCK', 0, NULL, 1, 1, 0, 25, 5, 'Closed pending delivery.')
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- Row Level Security (RLS)
-- All writes (joining queues, completing refills, locking 1/1 quota, overrides,
-- station updates) go exclusively through authenticated Vercel server endpoints
-- using SUPABASE_SERVICE_ROLE_KEY (never exposed to browser code).
-- Read-only SELECT policies allow browser Realtime (VITE_SUPABASE_ANON_KEY)
-- to broadcast instant postgres_changes notifications without exposing writes.
-- =============================================================================
ALTER TABLE public.coordinator_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refill_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issue_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Realtime read stations" ON public.stations;
CREATE POLICY "Realtime read stations" ON public.stations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Realtime read drivers" ON public.drivers;
CREATE POLICY "Realtime read drivers" ON public.drivers FOR SELECT USING (true);

DROP POLICY IF EXISTS "Realtime read queue_tickets" ON public.queue_tickets;
CREATE POLICY "Realtime read queue_tickets" ON public.queue_tickets FOR SELECT USING (true);

DROP POLICY IF EXISTS "Realtime read refill_logs" ON public.refill_logs;
CREATE POLICY "Realtime read refill_logs" ON public.refill_logs FOR SELECT USING (true);

DROP POLICY IF EXISTS "Realtime read issue_reports" ON public.issue_reports;
CREATE POLICY "Realtime read issue_reports" ON public.issue_reports FOR SELECT USING (true);

DROP POLICY IF EXISTS "Realtime read sync_events" ON public.sync_events;
CREATE POLICY "Realtime read sync_events" ON public.sync_events FOR SELECT USING (true);

-- =============================================================================
-- Enable Supabase Realtime Replication (idempotent)
-- =============================================================================
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.stations; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.drivers; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.queue_tickets; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.refill_logs; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.issue_reports; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.sync_events; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
