import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { realtimeBus } from './realtimeBus.ts';
import {
  buildSeedDrivers,
  buildSeedRefillLogs,
  buildSeedTickets,
  computeArrivalWindowEAT,
  getTodayEAT,
  HAWASSA_STATIONS_SEED,
} from './seedData.ts';
import type {
  CoordinatorProfile,
  CoordinatorRole,
  Driver,
  FuelStatus,
  FuelType,
  IssueCategory,
  IssueReport,
  QueueTicket,
  QueueTicketStatus,
  RefillLog,
  Station,
  StationOperationalStatus,
  SyncEvent,
  VehicleType,
} from '../types/fawlesho.ts';

const ACTIVE_QUEUE_STATUSES = ['WAITING', 'CALLED', 'CHECKED_IN', 'REFUELING'];
const VEHICLE_LITERS: Record<VehicleType, number> = {
  SEDAN: 35,
  BAJAJ: 10,
  MINIBUS: 55,
  SUV_PICKUP: 65,
  TRUCK: 120,
  MOTORCYCLE: 8,
};

let sqliteDb: DatabaseSync | null = null;
let initialized = false;

function getDbFilePath(): string {
  const configured = process.env.FAWLESHO_SQLITE_PATH?.trim();
  if (configured) return path.resolve(configured);
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'fawlesho-shared.sqlite');
  }
  return path.resolve(process.cwd(), 'data', 'fawlesho-shared.sqlite');
}

function getDb(): DatabaseSync {
  if (!sqliteDb) {
    const require = createRequire(import.meta.url);
    const { DatabaseSync: SqliteDatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
    const dbPath = getDbFilePath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    sqliteDb = new SqliteDatabaseSync(dbPath);
    sqliteDb.exec('PRAGMA journal_mode = WAL;');
    sqliteDb.exec('PRAGMA foreign_keys = ON;');
  }
  return sqliteDb;
}

function ensureSchemaAndSeed(): DatabaseSync {
  const db = getDb();
  if (initialized) return db;

  db.exec(`
    CREATE TABLE IF NOT EXISTS coordinator_users (
      uid TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      full_name TEXT NOT NULL DEFAULT 'Station Coordinator',
      badge_or_phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'CITY_SUPERVISOR',
      assigned_station_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      brand TEXT NOT NULL,
      brand_code TEXT NOT NULL,
      area TEXT NOT NULL,
      landmark TEXT NOT NULL DEFAULT '',
      plus_code TEXT NOT NULL,
      latitude REAL NOT NULL DEFAULT 7.0504,
      longitude REAL NOT NULL DEFAULT 38.4815,
      twenty_four_hours INTEGER NOT NULL DEFAULT 0,
      is_open INTEGER NOT NULL DEFAULT 1,
      station_status TEXT NOT NULL DEFAULT 'OPEN',
      fuel_status TEXT NOT NULL DEFAULT 'AVAILABLE',
      active_queue_count INTEGER NOT NULL DEFAULT 0,
      current_serving_number TEXT,
      current_serving_seq INTEGER NOT NULL DEFAULT 1,
      next_ticket_number INTEGER NOT NULL DEFAULT 1,
      estimated_wait_minutes INTEGER NOT NULL DEFAULT 0,
      max_queue_capacity INTEGER NOT NULL DEFAULT 40,
      minutes_per_car INTEGER NOT NULL DEFAULT 4,
      coordinator_note TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS drivers (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE,
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      plate_number TEXT NOT NULL,
      vehicle_type TEXT NOT NULL DEFAULT 'SEDAN',
      daily_refill_count INTEGER NOT NULL DEFAULT 0,
      last_refill_date TEXT,
      is_daily_locked INTEGER NOT NULL DEFAULT 0,
      coordinator_override_active INTEGER NOT NULL DEFAULT 0,
      last_refill_station_name TEXT,
      last_refill_receipt_code TEXT,
      onboarding_completed INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS queue_tickets (
      id TEXT PRIMARY KEY,
      ticket_number TEXT NOT NULL,
      queue_number INTEGER NOT NULL DEFAULT 1,
      driver_id TEXT NOT NULL,
      user_id TEXT,
      driver_name TEXT NOT NULL,
      plate_number TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      station_id TEXT NOT NULL,
      station_name TEXT NOT NULL DEFAULT '',
      station_area TEXT NOT NULL DEFAULT '',
      fuel_type TEXT NOT NULL DEFAULT 'BENZINE',
      estimated_wait_minutes INTEGER NOT NULL DEFAULT 0,
      current_serving_number INTEGER NOT NULL DEFAULT 1,
      quota_date_eat TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'WAITING',
      arrival_window TEXT NOT NULL,
      created_at TEXT NOT NULL,
      checked_in_at TEXT,
      completed_at TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS refill_logs (
      id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      user_id TEXT,
      plate_number TEXT NOT NULL,
      station_id TEXT NOT NULL,
      station_name TEXT NOT NULL,
      ticket_number TEXT NOT NULL,
      receipt_code TEXT NOT NULL,
      fuel_type TEXT NOT NULL DEFAULT 'BENZINE',
      liters_estimate INTEGER NOT NULL DEFAULT 35,
      refill_date_eat TEXT NOT NULL,
      verified_by_coordinator TEXT NOT NULL,
      override_reason TEXT,
      is_override INTEGER NOT NULL DEFAULT 0,
      timestamp TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS issue_reports (
      id TEXT PRIMARY KEY,
      driver_id TEXT NOT NULL,
      user_id TEXT,
      plate_number TEXT NOT NULL,
      station_id TEXT NOT NULL,
      station_name TEXT NOT NULL,
      category TEXT NOT NULL,
      notes TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SUBMITTED',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sync_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      actor TEXT NOT NULL DEFAULT 'COORDINATOR',
      summary TEXT NOT NULL DEFAULT '',
      station_id TEXT NOT NULL,
      ticket_id TEXT,
      driver_id TEXT,
      payload TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );
  `);

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM stations').get() as { cnt: number };
  if (countRow.cnt === 0) {
    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const insertStation = db.prepare(`
        INSERT INTO stations (
          id, name, brand, brand_code, area, landmark, plus_code, latitude, longitude,
          twenty_four_hours, is_open, station_status, fuel_status, active_queue_count,
          current_serving_number, current_serving_seq, next_ticket_number,
          estimated_wait_minutes, max_queue_capacity, minutes_per_car, coordinator_note, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const s of HAWASSA_STATIONS_SEED) {
        insertStation.run(
          s.id,
          s.name,
          s.brand,
          s.brandCode,
          s.area,
          s.landmark,
          s.plusCode,
          s.latitude,
          s.longitude,
          s.twentyFourHours ? 1 : 0,
          s.isOpen ? 1 : 0,
          s.stationStatus,
          s.fuelStatus,
          s.activeQueueCount,
          s.currentServingNumber,
          s.currentServingSeq,
          s.nextTicketNumber,
          s.estimatedWaitMinutes,
          s.maxQueueCapacity,
          s.minutesPerCar,
          s.coordinatorNote,
          nowIso,
        );
      }

      const insertDriver = db.prepare(`
        INSERT INTO drivers (
          id, user_id, full_name, phone_number, plate_number, vehicle_type,
          daily_refill_count, last_refill_date, is_daily_locked, coordinator_override_active,
          last_refill_station_name, last_refill_receipt_code, onboarding_completed, status,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const d of buildSeedDrivers(todayEAT)) {
        insertDriver.run(
          d.id,
          d.userId,
          d.fullName,
          d.phoneNumber,
          d.plateNumber,
          d.vehicleType,
          d.dailyRefillCount,
          d.lastRefillDate,
          d.isDailyLocked ? 1 : 0,
          d.coordinatorOverrideActive ? 1 : 0,
          d.lastRefillStationName,
          d.lastRefillReceiptCode,
          d.onboardingCompleted ? 1 : 0,
          d.status,
          nowIso,
          nowIso,
        );
      }

      const insertTicket = db.prepare(`
        INSERT INTO queue_tickets (
          id, ticket_number, queue_number, driver_id, user_id, driver_name, plate_number,
          phone_number, station_id, station_name, station_area, fuel_type,
          estimated_wait_minutes, current_serving_number, quota_date_eat, status,
          arrival_window, created_at, checked_in_at, completed_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const t of buildSeedTickets(todayEAT)) {
        insertTicket.run(
          t.id,
          t.ticketNumber,
          t.queueNumber,
          t.driverId,
          t.userId,
          t.driverName,
          t.plateNumber,
          t.phoneNumber,
          t.stationId,
          t.stationName,
          t.stationArea,
          t.fuelType,
          t.estimatedWaitMinutes,
          t.currentServingNumber,
          t.quotaDateEat,
          t.status,
          t.arrivalWindow,
          t.createdAt.toISOString(),
          t.checkedInAt ? t.checkedInAt.toISOString() : null,
          t.completedAt ? t.completedAt.toISOString() : null,
          nowIso,
        );
      }

      const insertLog = db.prepare(`
        INSERT INTO refill_logs (
          id, driver_id, user_id, plate_number, station_id, station_name, ticket_number,
          receipt_code, fuel_type, liters_estimate, refill_date_eat, verified_by_coordinator,
          override_reason, is_override, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const l of buildSeedRefillLogs(todayEAT)) {
        insertLog.run(
          l.id,
          l.driverId,
          l.userId,
          l.plateNumber,
          l.stationId,
          l.stationName,
          l.ticketNumber,
          l.receiptCode,
          l.fuelType,
          l.litersEstimate,
          l.refillDateEAT,
          l.verifiedByCoordinator,
          l.overrideReason,
          l.isOverride ? 1 : 0,
          l.timestamp.toISOString(),
        );
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  initialized = true;
  return db;
}

function mapStationRow(row: Record<string, unknown>): Station {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: String(row.brand),
    brandCode: String(row.brand_code),
    area: String(row.area),
    landmark: String(row.landmark ?? ''),
    plusCode: String(row.plus_code ?? ''),
    latitude: Number(row.latitude ?? 7.0504),
    longitude: Number(row.longitude ?? 38.4815),
    twentyFourHours: Boolean(row.twenty_four_hours),
    isOpen: Boolean(row.is_open),
    stationStatus: (row.station_status as StationOperationalStatus) || (row.is_open ? 'OPEN' : 'CLOSED'),
    fuelStatus: row.fuel_status as FuelStatus,
    activeQueueCount: Number(row.active_queue_count ?? 0),
    currentServingNumber: row.current_serving_number ? String(row.current_serving_number) : null,
    currentServingSeq: Number(row.current_serving_seq ?? 1),
    nextTicketNumber: Number(row.next_ticket_number ?? 1),
    estimatedWaitMinutes: Number(row.estimated_wait_minutes ?? 0),
    maxQueueCapacity: Number(row.max_queue_capacity ?? 40),
    minutesPerCar: Number(row.minutes_per_car ?? 4),
    coordinatorNote: row.coordinator_note ? String(row.coordinator_note) : null,
    updatedAt: String(row.updated_at),
  };
}

function normalizeDailyResetForRow(db: DatabaseSync, row: Record<string, unknown>): Record<string, unknown> {
  const todayEAT = getTodayEAT();
  const isLocked = Boolean(row.is_daily_locked);
  const lastDate = row.last_refill_date ? String(row.last_refill_date) : null;
  if (isLocked && lastDate && lastDate !== todayEAT) {
    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE drivers
      SET daily_refill_count = 0,
          is_daily_locked = 0,
          coordinator_override_active = 0,
          status = CASE WHEN status = 'SUSPENDED' THEN 'SUSPENDED' ELSE 'ACTIVE' END,
          updated_at = ?
      WHERE id = ?
    `).run(nowIso, String(row.id));
    return {
      ...row,
      daily_refill_count: 0,
      is_daily_locked: 0,
      coordinator_override_active: 0,
      status: row.status === 'SUSPENDED' ? 'SUSPENDED' : 'ACTIVE',
      updated_at: nowIso,
    };
  }
  return row;
}

function mapDriverRow(row: Record<string, unknown>): Driver {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    fullName: String(row.full_name),
    phoneNumber: String(row.phone_number),
    plateNumber: String(row.plate_number),
    vehicleType: (row.vehicle_type as VehicleType) || 'SEDAN',
    dailyRefillCount: Number(row.daily_refill_count ?? 0),
    lastRefillDate: row.last_refill_date ? String(row.last_refill_date) : null,
    isDailyLocked: Boolean(row.is_daily_locked),
    coordinatorOverrideActive: Boolean(row.coordinator_override_active),
    lastRefillStationName: row.last_refill_station_name ? String(row.last_refill_station_name) : null,
    lastRefillReceiptCode: row.last_refill_receipt_code ? String(row.last_refill_receipt_code) : null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    status: row.status as Driver['status'],
    createdAt: row.created_at ? String(row.created_at) : undefined,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapTicketRow(row: Record<string, unknown>): QueueTicket {
  return {
    id: String(row.id),
    ticketNumber: String(row.ticket_number),
    queueNumber: Number(row.queue_number ?? 1),
    driverId: String(row.driver_id),
    userId: row.user_id ? String(row.user_id) : undefined,
    driverName: String(row.driver_name),
    plateNumber: String(row.plate_number),
    phoneNumber: String(row.phone_number),
    stationId: String(row.station_id),
    stationName: String(row.station_name ?? ''),
    stationArea: String(row.station_area ?? ''),
    fuelType: (row.fuel_type as FuelType) || 'BENZINE',
    estimatedWaitMinutes: Number(row.estimated_wait_minutes ?? 0),
    currentServingNumber: Number(row.current_serving_number ?? 1),
    quotaDateEat: String(row.quota_date_eat ?? getTodayEAT()),
    status: row.status as QueueTicketStatus,
    arrivalWindow: String(row.arrival_window),
    createdAt: String(row.created_at),
    checkedInAt: row.checked_in_at ? String(row.checked_in_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapRefillLogRow(row: Record<string, unknown>): RefillLog {
  return {
    id: String(row.id),
    driverId: String(row.driver_id),
    userId: row.user_id ? String(row.user_id) : undefined,
    plateNumber: String(row.plate_number),
    driverName: row.driver_name ? String(row.driver_name) : undefined,
    phoneNumber: row.phone_number ? String(row.phone_number) : undefined,
    stationId: String(row.station_id),
    stationName: String(row.station_name),
    ticketNumber: String(row.ticket_number),
    receiptCode: row.receipt_code ? String(row.receipt_code) : undefined,
    fuelType: (row.fuel_type as FuelType) || 'BENZINE',
    litersEstimate: Number(row.liters_estimate ?? 35),
    refillDateEAT: String(row.refill_date_eat),
    verifiedByCoordinator: String(row.verified_by_coordinator),
    overrideReason: row.override_reason ? String(row.override_reason) : null,
    isOverride: Boolean(row.is_override),
    timestamp: String(row.timestamp),
  };
}

function mapSyncEventRow(row: Record<string, unknown>): SyncEvent {
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(String(row.payload || '{}'));
  } catch {
    payload = {};
  }
  return {
    id: String(row.id),
    type: String(row.type),
    actor: (row.actor as 'DRIVER' | 'COORDINATOR') || 'COORDINATOR',
    summary: String(row.summary ?? ''),
    stationId: String(row.station_id),
    ticketId: row.ticket_id ? String(row.ticket_id) : null,
    driverId: row.driver_id ? String(row.driver_id) : null,
    payload,
    timestamp: String(row.timestamp),
  };
}

function mapIssueReportRow(row: Record<string, unknown>): IssueReport {
  return {
    id: String(row.id),
    driverId: String(row.driver_id),
    userId: row.user_id ? String(row.user_id) : undefined,
    plateNumber: String(row.plate_number),
    stationId: String(row.station_id),
    stationName: String(row.station_name),
    category: row.category as IssueCategory,
    notes: String(row.notes),
    status: (row.status as 'SUBMITTED' | 'SYNCED') || 'SUBMITTED',
    createdAt: String(row.created_at),
  };
}

function emitSyncEventRecord(
  db: DatabaseSync,
  params: {
    type: string;
    actor: 'DRIVER' | 'COORDINATOR';
    summary: string;
    stationId: string;
    ticketId?: string | null;
    driverId?: string | null;
    payload: Record<string, unknown>;
  },
): void {
  const id = `evt-${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  db.prepare(`
    INSERT INTO sync_events (id, type, actor, summary, station_id, ticket_id, driver_id, payload, timestamp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    params.type,
    params.actor,
    params.summary,
    params.stationId,
    params.ticketId ?? null,
    params.driverId ?? null,
    JSON.stringify(params.payload),
    nowIso,
  );
}

function recalculateStationStats(db: DatabaseSync, stationId: string): Station | null {
  const stationRaw = db.prepare('SELECT * FROM stations WHERE id = ? LIMIT 1').get(stationId) as
    | Record<string, unknown>
    | undefined;
  if (!stationRaw) return null;

  const activeRows = db
    .prepare(
      `SELECT * FROM queue_tickets WHERE station_id = ? AND status IN ('WAITING','CALLED','CHECKED_IN','REFUELING') ORDER BY created_at ASC`,
    )
    .all(stationId) as Record<string, unknown>[];

  const activeCount = activeRows.length;
  const serving =
    activeRows.find((t) => t.status === 'REFUELING') ??
    activeRows.find((t) => t.status === 'CHECKED_IN') ??
    activeRows.find((t) => t.status === 'CALLED') ??
    null;

  const isOpen = Boolean(stationRaw.is_open);
  const minutesPerCar = Number(stationRaw.minutes_per_car ?? 4);
  const estimatedWaitMinutes = isOpen ? activeCount * minutesPerCar : 0;
  const servingNumber = serving
    ? String(serving.ticket_number)
    : stationRaw.current_serving_number
      ? String(stationRaw.current_serving_number)
      : null;
  const servingSeq = serving
    ? Number(serving.queue_number)
    : Number(stationRaw.current_serving_seq ?? 1);

  const nowIso = new Date().toISOString();
  db.prepare(`
    UPDATE stations
    SET active_queue_count = ?,
        current_serving_number = ?,
        current_serving_seq = ?,
        estimated_wait_minutes = ?,
        updated_at = ?
    WHERE id = ?
  `).run(activeCount, servingNumber, servingSeq, estimatedWaitMinutes, nowIso, stationId);

  const updatedRaw = db.prepare('SELECT * FROM stations WHERE id = ? LIMIT 1').get(stationId) as Record<
    string,
    unknown
  >;
  return mapStationRow(updatedRaw);
}

function checkPlateOrDriverDailyLock(
  db: DatabaseSync,
  driverId: string,
  plateNumber: string,
  todayEAT: string,
): { locked: boolean; reason?: string } {
  const normalizedPlate = plateNumber.trim().toUpperCase();
  const matchingDrivers = db
    .prepare(
      `SELECT * FROM drivers WHERE id = ? OR UPPER(TRIM(plate_number)) = ?`,
    )
    .all(driverId, normalizedPlate) as Record<string, unknown>[];

  for (const raw of matchingDrivers) {
    const normalized = normalizeDailyResetForRow(db, raw);
    if (
      Boolean(normalized.is_daily_locked) &&
      String(normalized.last_refill_date || '') === todayEAT
    ) {
      return {
        locked: true,
        reason: `Daily quota blocked: ${normalizedPlate} already refueled today (${todayEAT}). Use Coordinator Emergency Override if authorized.`,
      };
    }
  }

  return { locked: false };
}

export const sqliteStore = {
  async ensureSeeded(): Promise<void> {
    ensureSchemaAndSeed();
  },

  async getOrCreateCoordinatorUser(
    uid: string,
    email: string,
    displayName?: string,
  ): Promise<CoordinatorProfile> {
    const db = ensureSchemaAndSeed();
    const existing = db.prepare('SELECT * FROM coordinator_users WHERE uid = ? LIMIT 1').get(uid) as
      | Record<string, unknown>
      | undefined;

    if (existing) {
      return {
        uid: String(existing.uid),
        email: String(existing.email),
        fullName: String(existing.full_name),
        badgeOrPhone: String(existing.badge_or_phone),
        role: existing.role as CoordinatorRole,
        assignedStationId: existing.assigned_station_id ? String(existing.assigned_station_id) : null,
      };
    }

    const nowIso = new Date().toISOString();
    const fullName = displayName?.trim() || email.split('@')[0] || 'Coordinator';
    db.prepare(`
      INSERT INTO coordinator_users (uid, email, full_name, badge_or_phone, role, assigned_station_id, created_at, updated_at)
      VALUES (?, ?, ?, '', 'CITY_SUPERVISOR', NULL, ?, ?)
    `).run(uid, email, fullName, nowIso, nowIso);

    return {
      uid,
      email,
      fullName,
      badgeOrPhone: '',
      role: 'CITY_SUPERVISOR',
      assignedStationId: null,
    };
  },

  async updateCoordinatorProfile(
    uid: string,
    input: {
      fullName: string;
      badgeOrPhone: string;
      role: CoordinatorRole;
      assignedStationId: string | null;
    },
  ): Promise<CoordinatorProfile> {
    const db = ensureSchemaAndSeed();
    const assigned = input.role === 'CITY_SUPERVISOR' ? null : input.assignedStationId;
    const nowIso = new Date().toISOString();
    db.prepare(`
      UPDATE coordinator_users
      SET full_name = ?, badge_or_phone = ?, role = ?, assigned_station_id = ?, updated_at = ?
      WHERE uid = ?
    `).run(input.fullName, input.badgeOrPhone, input.role, assigned, nowIso, uid);

    const row = db.prepare('SELECT * FROM coordinator_users WHERE uid = ? LIMIT 1').get(uid) as Record<
      string,
      unknown
    >;
    return {
      uid: String(row.uid),
      email: String(row.email),
      fullName: String(row.full_name),
      badgeOrPhone: String(row.badge_or_phone),
      role: row.role as CoordinatorRole,
      assignedStationId: row.assigned_station_id ? String(row.assigned_station_id) : null,
    };
  },

  async listStations(): Promise<Station[]> {
    const db = ensureSchemaAndSeed();
    const rows = db.prepare('SELECT * FROM stations ORDER BY id ASC').all() as Record<string, unknown>[];
    return rows.map(mapStationRow);
  },

  async updateStationControls(
    stationId: string,
    patch: {
      isOpen?: boolean;
      stationStatus?: StationOperationalStatus;
      fuelStatus?: FuelStatus;
      maxQueueCapacity?: number;
      minutesPerCar?: number;
      coordinatorNote?: string | null;
    },
    coordinatorName: string,
  ): Promise<Station | null> {
    const db = ensureSchemaAndSeed();
    const existingRaw = db.prepare('SELECT * FROM stations WHERE id = ? LIMIT 1').get(stationId) as
      | Record<string, unknown>
      | undefined;
    if (!existingRaw) return null;

    const nextIsOpen =
      patch.isOpen !== undefined
        ? patch.isOpen
        : patch.stationStatus !== undefined
          ? patch.stationStatus === 'OPEN'
          : Boolean(existingRaw.is_open);

    const nextStationStatus: StationOperationalStatus =
      patch.stationStatus ?? (nextIsOpen ? 'OPEN' : 'CLOSED');
    const nextFuelStatus = patch.fuelStatus ?? (existingRaw.fuel_status as FuelStatus);
    const nextMaxCap = patch.maxQueueCapacity ?? Number(existingRaw.max_queue_capacity);
    const nextMinPerCar = patch.minutesPerCar ?? Number(existingRaw.minutes_per_car);
    const activeCount = Number(existingRaw.active_queue_count ?? 0);
    const nextEstimatedWait = nextIsOpen ? activeCount * nextMinPerCar : 0;
    const nextNote =
      patch.coordinatorNote !== undefined
        ? patch.coordinatorNote
        : existingRaw.coordinator_note
          ? String(existingRaw.coordinator_note)
          : null;
    const nowIso = new Date().toISOString();

    db.prepare(`
      UPDATE stations
      SET is_open = ?, station_status = ?, fuel_status = ?, max_queue_capacity = ?,
          minutes_per_car = ?, estimated_wait_minutes = ?, coordinator_note = ?, updated_at = ?
      WHERE id = ?
    `).run(
      nextIsOpen ? 1 : 0,
      nextStationStatus,
      nextFuelStatus,
      nextMaxCap,
      nextMinPerCar,
      nextEstimatedWait,
      nextNote,
      nowIso,
      stationId,
    );

    const updatedRaw = db.prepare('SELECT * FROM stations WHERE id = ? LIMIT 1').get(stationId) as Record<
      string,
      unknown
    >;
    const updated = mapStationRow(updatedRaw);

    emitSyncEventRecord(db, {
      type: 'STATION_STATUS_UPDATED',
      actor: 'COORDINATOR',
      summary: `Coordinator set ${updated.name}: ${updated.isOpen ? 'OPEN' : 'CLOSED'} · ${updated.fuelStatus}`,
      stationId,
      payload: {
        isOpen: updated.isOpen,
        stationStatus: updated.stationStatus,
        fuelStatus: updated.fuelStatus,
        maxQueueCapacity: updated.maxQueueCapacity,
        minutesPerCar: updated.minutesPerCar,
        estimatedWaitMinutes: updated.estimatedWaitMinutes,
        updatedBy: coordinatorName,
      },
    });

    realtimeBus.publish({ kind: 'STATION_UPDATED', stationId });
    return updated;
  },

  async listQueueTickets(stationId?: string): Promise<QueueTicket[]> {
    const db = ensureSchemaAndSeed();
    const rows = stationId
      ? (db
          .prepare('SELECT * FROM queue_tickets WHERE station_id = ? ORDER BY created_at ASC')
          .all(stationId) as Record<string, unknown>[])
      : (db.prepare('SELECT * FROM queue_tickets ORDER BY created_at ASC').all() as Record<
          string,
          unknown
        >[]);
    return rows.map(mapTicketRow);
  },

  async transitionQueueTicket(
    ticketId: string,
    action: 'CALL' | 'CHECK_IN' | 'START_REFUEL' | 'COMPLETE' | 'NO_SHOW',
    coordinatorName: string,
  ): Promise<
    | { ticket: QueueTicket; station: Station | null; refillLog?: RefillLog }
    | { error: string; statusCode: 400 | 404 | 409 }
  > {
    const db = ensureSchemaAndSeed();
    const ticketRaw = db.prepare('SELECT * FROM queue_tickets WHERE id = ? LIMIT 1').get(ticketId) as
      | Record<string, unknown>
      | undefined;

    if (!ticketRaw) {
      return { error: 'Queue ticket not found', statusCode: 404 };
    }

    const ticket = mapTicketRow(ticketRaw);
    const stationRaw = db
      .prepare('SELECT * FROM stations WHERE id = ? LIMIT 1')
      .get(ticket.stationId) as Record<string, unknown> | undefined;
    const driverRaw = db
      .prepare('SELECT * FROM drivers WHERE id = ? LIMIT 1')
      .get(ticket.driverId) as Record<string, unknown> | undefined;

    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();

    if (action === 'COMPLETE') {
      const lockCheck = checkPlateOrDriverDailyLock(db, ticket.driverId, ticket.plateNumber, todayEAT);
      if (lockCheck.locked) {
        return {
          error: lockCheck.reason || `Daily quota blocked for ${ticket.plateNumber} today (${todayEAT}).`,
          statusCode: 409,
        };
      }

      const receiptCode = `FOL-${todayEAT.replace(/-/g, '').slice(-4)}-${ticket.queueNumber ?? 1}`;
      const vehicleType = (driverRaw?.vehicle_type as VehicleType) || 'SEDAN';
      const litersEstimate = VEHICLE_LITERS[vehicleType] ?? 35;
      const stationName = stationRaw ? String(stationRaw.name) : ticket.stationName || ticket.stationId;
      const logId = `log-${crypto.randomUUID()}`;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(`
          UPDATE queue_tickets
          SET status = 'COMPLETED',
              checked_in_at = COALESCE(checked_in_at, ?),
              completed_at = ?,
              updated_at = ?
          WHERE id = ?
        `).run(nowIso, nowIso, nowIso, ticketId);

        db.prepare(`
          UPDATE drivers
          SET daily_refill_count = 1,
              last_refill_date = ?,
              is_daily_locked = 1,
              coordinator_override_active = 0,
              last_refill_station_name = ?,
              last_refill_receipt_code = ?,
              status = 'DAILY_LOCKED',
              updated_at = ?
          WHERE id = ? OR UPPER(TRIM(plate_number)) = UPPER(TRIM(?))
        `).run(todayEAT, stationName, receiptCode, nowIso, ticket.driverId, ticket.plateNumber);

        db.prepare(`
          INSERT INTO refill_logs (
            id, driver_id, user_id, plate_number, station_id, station_name, ticket_number,
            receipt_code, fuel_type, liters_estimate, refill_date_eat, verified_by_coordinator,
            override_reason, is_override, timestamp
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?)
        `).run(
          logId,
          ticket.driverId,
          ticket.userId ?? null,
          ticket.plateNumber,
          ticket.stationId,
          stationName,
          ticket.ticketNumber,
          receiptCode,
          ticket.fuelType ?? 'BENZINE',
          litersEstimate,
          todayEAT,
          coordinatorName,
          nowIso,
        );

        const updatedStation = recalculateStationStats(db, ticket.stationId);

        emitSyncEventRecord(db, {
          type: 'REFILL_COMPLETED_QUOTA_LOCKED',
          actor: 'COORDINATOR',
          summary: `Refill completed for ${ticket.plateNumber} at ${stationName} · Daily quota locked (0/1)`,
          stationId: ticket.stationId,
          ticketId: ticket.id,
          driverId: ticket.driverId,
          payload: {
            ticketNumber: ticket.ticketNumber,
            plateNumber: ticket.plateNumber,
            receiptCode,
            refillDateEAT: todayEAT,
            dailyQuotaRemaining: 0,
            verifiedByCoordinator: coordinatorName,
          },
        });

        db.exec('COMMIT');

        const updatedTicketRaw = db
          .prepare('SELECT * FROM queue_tickets WHERE id = ? LIMIT 1')
          .get(ticketId) as Record<string, unknown>;
        const logRow = db
          .prepare(
            `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
             FROM refill_logs r LEFT JOIN drivers d ON r.driver_id = d.id WHERE r.id = ? LIMIT 1`,
          )
          .get(logId) as Record<string, unknown>;

        realtimeBus.publish({
          kind: 'REFILL_LOGGED',
          stationId: ticket.stationId,
          ticketId: ticket.id,
          driverId: ticket.driverId,
          userId: ticket.userId,
        });

        return {
          ticket: mapTicketRow(updatedTicketRaw),
          station: updatedStation,
          refillLog: mapRefillLogRow(logRow),
        };
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    }

    const nextStatusMap: Record<
      Exclude<typeof action, 'COMPLETE'>,
      'CALLED' | 'CHECKED_IN' | 'REFUELING' | 'NO_SHOW'
    > = {
      CALL: 'CALLED',
      CHECK_IN: 'CHECKED_IN',
      START_REFUEL: 'REFUELING',
      NO_SHOW: 'NO_SHOW',
    };
    const nextStatus = nextStatusMap[action];

    db.exec('BEGIN IMMEDIATE');
    try {
      const checkedInVal =
        action === 'CHECK_IN' || action === 'START_REFUEL'
          ? ticket.checkedInAt ?? nowIso
          : ticket.checkedInAt;
      const arrivalWindowVal =
        action === 'CALL' ? 'Proceed Now (Within 10 min)' : ticket.arrivalWindow;

      db.prepare(`
        UPDATE queue_tickets
        SET status = ?,
            checked_in_at = ?,
            arrival_window = ?,
            updated_at = ?
        WHERE id = ?
      `).run(nextStatus, checkedInVal, arrivalWindowVal, nowIso, ticketId);

      const updatedStation = recalculateStationStats(db, ticket.stationId);

      emitSyncEventRecord(db, {
        type: `TICKET_${nextStatus}`,
        actor: 'COORDINATOR',
        summary: `Coordinator marked ${ticket.ticketNumber} (${ticket.plateNumber}) as ${nextStatus}`,
        stationId: ticket.stationId,
        ticketId: ticket.id,
        driverId: ticket.driverId,
        payload: {
          ticketNumber: ticket.ticketNumber,
          plateNumber: ticket.plateNumber,
          status: nextStatus,
          coordinatorName,
        },
      });

      db.exec('COMMIT');

      const updatedTicketRaw = db
        .prepare('SELECT * FROM queue_tickets WHERE id = ? LIMIT 1')
        .get(ticketId) as Record<string, unknown>;

      realtimeBus.publish({
        kind: 'TICKET_UPDATED',
        stationId: ticket.stationId,
        ticketId: ticket.id,
        driverId: ticket.driverId,
        userId: ticket.userId,
      });

      return {
        ticket: mapTicketRow(updatedTicketRaw),
        station: updatedStation,
      };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  async callNextWaitingDriver(
    stationId: string,
    coordinatorName: string,
  ): Promise<
    | { ticket: QueueTicket; station: Station | null }
    | { error: string; statusCode: 400 | 404 | 409 }
  > {
    const db = ensureSchemaAndSeed();
    const nextWaiting = db
      .prepare(
        `SELECT id FROM queue_tickets WHERE station_id = ? AND status = 'WAITING' ORDER BY created_at ASC LIMIT 1`,
      )
      .get(stationId) as { id: string } | undefined;

    if (!nextWaiting) {
      return { error: 'No waiting drivers in this station queue.', statusCode: 404 };
    }

    return await this.transitionQueueTicket(nextWaiting.id, 'CALL', coordinatorName);
  },

  async listRefillAuditLogs(): Promise<RefillLog[]> {
    const db = ensureSchemaAndSeed();
    const rows = db
      .prepare(
        `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
         FROM refill_logs r
         LEFT JOIN drivers d ON r.driver_id = d.id
         ORDER BY r.timestamp DESC
         LIMIT 100`,
      )
      .all() as Record<string, unknown>[];
    return rows.map(mapRefillLogRow);
  },

  async listDriversOverview(): Promise<Driver[]> {
    const db = ensureSchemaAndSeed();
    const rows = db
      .prepare('SELECT * FROM drivers ORDER BY is_daily_locked DESC, full_name ASC')
      .all() as Record<string, unknown>[];
    return rows.map((row) => mapDriverRow(normalizeDailyResetForRow(db, row)));
  },

  async lookupDriverByPlateOrPhone(
    query: string,
  ): Promise<{ drivers: Driver[]; logs: RefillLog[] }> {
    const db = ensureSchemaAndSeed();
    const cleaned = query.trim();
    if (!cleaned) return { drivers: [], logs: [] };

    const pattern = `%${cleaned}%`;
    const matchedRaw = db
      .prepare(
        `SELECT * FROM drivers
         WHERE plate_number LIKE ? COLLATE NOCASE
            OR phone_number LIKE ? COLLATE NOCASE
            OR full_name LIKE ? COLLATE NOCASE
         LIMIT 20`,
      )
      .all(pattern, pattern, pattern) as Record<string, unknown>[];

    const matchedDrivers = matchedRaw.map((r) => mapDriverRow(normalizeDailyResetForRow(db, r)));
    if (matchedDrivers.length === 0) {
      return { drivers: [], logs: [] };
    }

    const placeholders = matchedDrivers.map(() => '?').join(',');
    const logRows = db
      .prepare(
        `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
         FROM refill_logs r
         LEFT JOIN drivers d ON r.driver_id = d.id
         WHERE r.driver_id IN (${placeholders})
         ORDER BY r.timestamp DESC
         LIMIT 30`,
      )
      .all(...matchedDrivers.map((d) => d.id)) as Record<string, unknown>[];

    return {
      drivers: matchedDrivers,
      logs: logRows.map(mapRefillLogRow),
    };
  },

  async overrideDriverDailyLock(
    driverId: string,
    reason: string,
    coordinatorName: string,
  ): Promise<{ driver: Driver; overrideLog: RefillLog } | { error: string; statusCode: 404 }> {
    const db = ensureSchemaAndSeed();
    const driverRaw = db.prepare('SELECT * FROM drivers WHERE id = ? LIMIT 1').get(driverId) as
      | Record<string, unknown>
      | undefined;

    if (!driverRaw) {
      return { error: 'Driver record not found.', statusCode: 404 };
    }

    const driver = mapDriverRow(driverRaw);
    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();
    const logId = `log-${crypto.randomUUID()}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`
        UPDATE drivers
        SET daily_refill_count = 0,
            is_daily_locked = 0,
            coordinator_override_active = 1,
            status = 'ACTIVE',
            updated_at = ?
        WHERE id = ? OR UPPER(TRIM(plate_number)) = UPPER(TRIM(?))
      `).run(nowIso, driverId, driver.plateNumber);

      db.prepare(`
        INSERT INTO refill_logs (
          id, driver_id, user_id, plate_number, station_id, station_name, ticket_number,
          receipt_code, fuel_type, liters_estimate, refill_date_eat, verified_by_coordinator,
          override_reason, is_override, timestamp
        ) VALUES (?, ?, ?, ?, 'station-01', 'Hawassa City Coordinator Override', 'OVERRIDE', ?, 'BENZINE', 0, ?, ?, ?, 1, ?)
      `).run(
        logId,
        driver.id,
        driver.userId ?? null,
        driver.plateNumber,
        `OVR-${todayEAT.replace(/-/g, '').slice(-4)}`,
        todayEAT,
        coordinatorName,
        reason.trim(),
        nowIso,
      );

      emitSyncEventRecord(db, {
        type: 'DAILY_LOCK_OVERRIDDEN',
        actor: 'COORDINATOR',
        summary: `Coordinator granted daily refill quota override for ${driver.plateNumber} (1/1 Eligible)`,
        stationId: 'CITY_WIDE',
        driverId: driver.id,
        payload: {
          plateNumber: driver.plateNumber,
          reason: reason.trim(),
          overriddenBy: coordinatorName,
          refillDateEAT: todayEAT,
        },
      });

      db.exec('COMMIT');

      const updatedRaw = db.prepare('SELECT * FROM drivers WHERE id = ? LIMIT 1').get(driverId) as Record<
        string,
        unknown
      >;
      const overrideRaw = db
        .prepare('SELECT * FROM refill_logs WHERE id = ? LIMIT 1')
        .get(logId) as Record<string, unknown>;

      realtimeBus.publish({
        kind: 'DRIVER_UPDATED',
        driverId: driver.id,
        userId: driver.userId,
      });

      return {
        driver: mapDriverRow(updatedRaw),
        overrideLog: mapRefillLogRow(overrideRaw),
      };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  async listSyncEvents(): Promise<SyncEvent[]> {
    const db = ensureSchemaAndSeed();
    const rows = db
      .prepare('SELECT * FROM sync_events ORDER BY timestamp DESC LIMIT 40')
      .all() as Record<string, unknown>[];
    return rows.map(mapSyncEventRow);
  },

  async listIssueReports(): Promise<IssueReport[]> {
    const db = ensureSchemaAndSeed();
    const rows = db
      .prepare('SELECT * FROM issue_reports ORDER BY created_at DESC LIMIT 50')
      .all() as Record<string, unknown>[];
    return rows.map(mapIssueReportRow);
  },

  // --- Driver App Operations (Shared Real-Time Database) ---

  async getOrCreateDriverByAuth(
    userId: string,
    defaultName: string,
    defaultPhone?: string,
  ): Promise<Driver> {
    const db = ensureSchemaAndSeed();
    const existing = db
      .prepare('SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1')
      .get(userId, userId) as Record<string, unknown> | undefined;

    if (existing) {
      return mapDriverRow(normalizeDailyResetForRow(db, existing));
    }

    const nowIso = new Date().toISOString();
    const safeName = defaultName.trim().slice(0, 60) || 'Hawassa Driver';
    const safePhone = defaultPhone?.trim() || '+251900000000';
    const id = `drv-${userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28) || crypto.randomUUID().slice(0, 8)}`;

    db.prepare(`
      INSERT INTO drivers (
        id, user_id, full_name, phone_number, plate_number, vehicle_type,
        daily_refill_count, last_refill_date, is_daily_locked, coordinator_override_active,
        onboarding_completed, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'ET-3-PENDING', 'SEDAN', 0, NULL, 0, 0, 0, 'ACTIVE', ?, ?)
    `).run(id, userId, safeName, safePhone, nowIso, nowIso);

    const created = db.prepare('SELECT * FROM drivers WHERE id = ? LIMIT 1').get(id) as Record<
      string,
      unknown
    >;
    realtimeBus.publish({ kind: 'DRIVER_UPDATED', driverId: id, userId });
    return mapDriverRow(created);
  },

  async saveDriverProfile(
    userId: string,
    input: {
      fullName: string;
      phoneNumber: string;
      plateNumber: string;
      vehicleType: VehicleType;
    },
  ): Promise<Driver> {
    const db = ensureSchemaAndSeed();
    const cleanName = input.fullName.trim();
    const cleanPhone = input.phoneNumber.trim();
    const cleanPlate = input.plateNumber.trim().toUpperCase();
    const nowIso = new Date().toISOString();

    const current = await this.getOrCreateDriverByAuth(userId, cleanName, cleanPhone);

    // Check if another driver record with this exact plate is already locked today!
    const todayEAT = getTodayEAT();
    const samePlateRow = db
      .prepare(
        `SELECT * FROM drivers WHERE UPPER(TRIM(plate_number)) = ? AND id != ? LIMIT 1`,
      )
      .get(cleanPlate, current.id) as Record<string, unknown> | undefined;

    let inheritLock = false;
    let lastStation: string | null = current.lastRefillStationName ?? null;
    let lastReceipt: string | null = current.lastRefillReceiptCode ?? null;
    if (samePlateRow) {
      const normalized = normalizeDailyResetForRow(db, samePlateRow);
      if (
        Boolean(normalized.is_daily_locked) &&
        String(normalized.last_refill_date || '') === todayEAT
      ) {
        inheritLock = true;
        lastStation = normalized.last_refill_station_name
          ? String(normalized.last_refill_station_name)
          : lastStation;
        lastReceipt = normalized.last_refill_receipt_code
          ? String(normalized.last_refill_receipt_code)
          : lastReceipt;
      }
    }

    db.prepare(`
      UPDATE drivers
      SET full_name = ?,
          phone_number = ?,
          plate_number = ?,
          vehicle_type = ?,
          onboarding_completed = 1,
          daily_refill_count = CASE WHEN ? = 1 THEN 1 ELSE daily_refill_count END,
          last_refill_date = CASE WHEN ? = 1 THEN ? ELSE last_refill_date END,
          is_daily_locked = CASE WHEN ? = 1 THEN 1 ELSE is_daily_locked END,
          last_refill_station_name = ?,
          last_refill_receipt_code = ?,
          status = CASE WHEN ? = 1 THEN 'DAILY_LOCKED' ELSE status END,
          updated_at = ?
      WHERE id = ?
    `).run(
      cleanName,
      cleanPhone,
      cleanPlate,
      input.vehicleType,
      inheritLock ? 1 : 0,
      inheritLock ? 1 : 0,
      todayEAT,
      inheritLock ? 1 : 0,
      lastStation,
      lastReceipt,
      inheritLock ? 1 : 0,
      nowIso,
      current.id,
    );

    const updated = db.prepare('SELECT * FROM drivers WHERE id = ? LIMIT 1').get(current.id) as Record<
      string,
      unknown
    >;
    realtimeBus.publish({ kind: 'DRIVER_UPDATED', driverId: current.id, userId });
    return mapDriverRow(updated);
  },

  async getDriverBootstrap(userId: string, defaultName: string) {
    const db = ensureSchemaAndSeed();
    const driver = await this.getOrCreateDriverByAuth(userId, defaultName);
    const stations = await this.listStations();
    const ticketRows = db
      .prepare(
        `SELECT * FROM queue_tickets WHERE driver_id = ? OR user_id = ? ORDER BY created_at DESC`,
      )
      .all(driver.id, userId) as Record<string, unknown>[];
    const logRows = db
      .prepare(
        `SELECT r.*, d.full_name as driver_name, d.phone_number as phone_number
         FROM refill_logs r
         LEFT JOIN drivers d ON r.driver_id = d.id
         WHERE r.driver_id = ? OR r.user_id = ? OR UPPER(TRIM(r.plate_number)) = UPPER(TRIM(?))
         ORDER BY r.timestamp DESC LIMIT 30`,
      )
      .all(driver.id, userId, driver.plateNumber) as Record<string, unknown>[];
    const eventRows = db
      .prepare(
        `SELECT * FROM sync_events
         WHERE driver_id = ? OR driver_id IS NULL OR actor = 'COORDINATOR'
         ORDER BY timestamp DESC LIMIT 25`,
      )
      .all(driver.id) as Record<string, unknown>[];

    return {
      driver,
      stations,
      tickets: ticketRows.map(mapTicketRow),
      refillLogs: logRows.map(mapRefillLogRow),
      syncEvents: eventRows.map(mapSyncEventRow),
    };
  },

  async joinDriverQueue(
    userId: string,
    stationId: string,
    fuelType: FuelType,
  ): Promise<
    { ticket: QueueTicket; station: Station } | { error: string; statusCode: 400 | 404 | 409 }
  > {
    const db = ensureSchemaAndSeed();
    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();

    const driverRaw = db
      .prepare('SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1')
      .get(userId, userId) as Record<string, unknown> | undefined;

    if (!driverRaw) {
      return { error: 'Driver profile not found. Complete registration first.', statusCode: 404 };
    }

    const driver = mapDriverRow(normalizeDailyResetForRow(db, driverRaw));
    if (!driver.onboardingCompleted || driver.plateNumber === 'ET-3-PENDING') {
      return { error: 'Complete vehicle plate registration before joining a queue.', statusCode: 400 };
    }

    const lockCheck = checkPlateOrDriverDailyLock(db, driver.id, driver.plateNumber, todayEAT);
    if (lockCheck.locked) {
      return {
        error: 'Daily refill limit reached (0/1 remaining today). Resets at midnight EAT.',
        statusCode: 409,
      };
    }

    const existingActive = db
      .prepare(
        `SELECT * FROM queue_tickets
         WHERE (driver_id = ? OR UPPER(TRIM(plate_number)) = UPPER(TRIM(?)))
           AND status IN ('WAITING','CALLED','CHECKED_IN','REFUELING')
         LIMIT 1`,
      )
      .get(driver.id, driver.plateNumber) as Record<string, unknown> | undefined;

    if (existingActive) {
      return {
        error: `You already have an active queue pass (${String(existingActive.ticket_number)}) at ${String(existingActive.station_name)}.`,
        statusCode: 409,
      };
    }

    const stationRaw = db.prepare('SELECT * FROM stations WHERE id = ? LIMIT 1').get(stationId) as
      | Record<string, unknown>
      | undefined;
    if (!stationRaw) {
      return { error: 'Selected Hawassa station not found.', statusCode: 404 };
    }

    const station = mapStationRow(stationRaw);
    if (!station.isOpen || station.stationStatus !== 'OPEN' || station.fuelStatus === 'OUT_OF_STOCK') {
      return {
        error: `${station.name} is currently unavailable (${station.isOpen ? station.fuelStatus : 'CLOSED'}).`,
        statusCode: 409,
      };
    }

    if (station.activeQueueCount >= station.maxQueueCapacity) {
      return {
        error: `${station.name} virtual queue is at capacity (${station.maxQueueCapacity}).`,
        statusCode: 409,
      };
    }

    const ticketNum = Math.min(9999, Math.max(1, station.nextTicketNumber ?? station.activeQueueCount + 1));
    const ticketNumber = `#Q-${String(ticketNum).padStart(3, '0')}`;
    const waitMins = Math.max(4, (station.activeQueueCount + 1) * station.minutesPerCar);
    const arrivalWindow = computeArrivalWindowEAT(waitMins);
    const ticketId = `tkt-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`
        INSERT INTO queue_tickets (
          id, ticket_number, queue_number, driver_id, user_id, driver_name, plate_number,
          phone_number, station_id, station_name, station_area, fuel_type,
          estimated_wait_minutes, current_serving_number, quota_date_eat, status,
          arrival_window, created_at, checked_in_at, completed_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'WAITING', ?, ?, NULL, NULL, ?)
      `).run(
        ticketId,
        ticketNumber,
        ticketNum,
        driver.id,
        userId,
        driver.fullName,
        driver.plateNumber,
        driver.phoneNumber,
        station.id,
        station.name,
        station.area,
        fuelType,
        waitMins,
        station.currentServingSeq ?? 1,
        todayEAT,
        arrivalWindow,
        nowIso,
        nowIso,
      );

      db.prepare(`UPDATE stations SET next_ticket_number = ?, updated_at = ? WHERE id = ?`).run(
        Math.min(9999, ticketNum + 1),
        nowIso,
        station.id,
      );

      const updatedStation = recalculateStationStats(db, station.id) ?? station;

      emitSyncEventRecord(db, {
        type: 'DRIVER_JOINED_QUEUE',
        actor: 'DRIVER',
        summary: `Driver ${driver.plateNumber} joined ${station.name} (${ticketNumber})`,
        stationId: station.id,
        ticketId,
        driverId: driver.id,
        payload: {
          ticketNumber,
          plateNumber: driver.plateNumber,
          driverName: driver.fullName,
          fuelType,
          arrivalWindow,
        },
      });

      db.exec('COMMIT');

      const createdTicketRaw = db
        .prepare('SELECT * FROM queue_tickets WHERE id = ? LIMIT 1')
        .get(ticketId) as Record<string, unknown>;

      realtimeBus.publish({
        kind: 'TICKET_UPDATED',
        stationId: station.id,
        ticketId,
        driverId: driver.id,
        userId,
      });

      return {
        ticket: mapTicketRow(createdTicketRaw),
        station: updatedStation,
      };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  async advanceDriverTicket(
    userId: string,
    ticketId: string,
    newStatus: 'CHECKED_IN' | 'REFUELING' | 'COMPLETED' | 'CANCELLED',
  ): Promise<
    | { ticket: QueueTicket; station: Station | null; refillLog?: RefillLog }
    | { error: string; statusCode: 400 | 403 | 404 | 409 }
  > {
    const db = ensureSchemaAndSeed();
    const ticketRaw = db.prepare('SELECT * FROM queue_tickets WHERE id = ? LIMIT 1').get(ticketId) as
      | Record<string, unknown>
      | undefined;
    if (!ticketRaw) {
      return { error: 'Queue ticket not found.', statusCode: 404 };
    }

    const ticket = mapTicketRow(ticketRaw);
    const driverRaw = db
      .prepare('SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1')
      .get(userId, userId) as Record<string, unknown> | undefined;

    if (!driverRaw || (String(driverRaw.id) !== ticket.driverId && ticket.userId !== userId)) {
      return { error: 'You do not own this queue ticket.', statusCode: 403 };
    }

    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(ticket.status)) {
      return { error: `Ticket ${ticket.ticketNumber} is already ${ticket.status}.`, statusCode: 409 };
    }

    if (newStatus === 'COMPLETED') {
      return await this.transitionQueueTicket(
        ticketId,
        'COMPLETE',
        `Driver Self-Check (${ticket.plateNumber})`,
      );
    }

    const nowIso = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      const checkedInVal =
        newStatus === 'CHECKED_IN' || newStatus === 'REFUELING'
          ? ticket.checkedInAt ?? nowIso
          : ticket.checkedInAt;

      db.prepare(`
        UPDATE queue_tickets
        SET status = ?, checked_in_at = ?, updated_at = ?
        WHERE id = ?
      `).run(newStatus, checkedInVal, nowIso, ticketId);

      const updatedStation = recalculateStationStats(db, ticket.stationId);

      emitSyncEventRecord(db, {
        type: newStatus === 'CANCELLED' ? 'QUEUE_CANCELLED' : `DRIVER_MARKED_${newStatus}`,
        actor: 'DRIVER',
        summary:
          newStatus === 'CANCELLED'
            ? `Driver ${ticket.plateNumber} cancelled ${ticket.ticketNumber} at ${ticket.stationName}`
            : `Driver ${ticket.ticketNumber} (${ticket.plateNumber}) marked ${newStatus}`,
        stationId: ticket.stationId,
        ticketId: ticket.id,
        driverId: ticket.driverId,
        payload: {
          ticketNumber: ticket.ticketNumber,
          plateNumber: ticket.plateNumber,
          status: newStatus,
        },
      });

      db.exec('COMMIT');

      const updatedRaw = db
        .prepare('SELECT * FROM queue_tickets WHERE id = ? LIMIT 1')
        .get(ticketId) as Record<string, unknown>;

      realtimeBus.publish({
        kind: 'TICKET_UPDATED',
        stationId: ticket.stationId,
        ticketId: ticket.id,
        driverId: ticket.driverId,
        userId,
      });

      return {
        ticket: mapTicketRow(updatedRaw),
        station: updatedStation,
      };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  async reportStationIssue(
    userId: string,
    stationId: string,
    category: IssueCategory,
    notes: string,
  ): Promise<{ report: IssueReport } | { error: string; statusCode: 400 | 404 }> {
    const db = ensureSchemaAndSeed();
    const cleanNotes = notes.trim();
    if (cleanNotes.length < 3 || cleanNotes.length > 300) {
      return { error: 'Report notes must be 3–300 characters.', statusCode: 400 };
    }

    const driverRaw = db
      .prepare('SELECT * FROM drivers WHERE user_id = ? OR id = ? LIMIT 1')
      .get(userId, userId) as Record<string, unknown> | undefined;
    const stationRaw = db.prepare('SELECT * FROM stations WHERE id = ? LIMIT 1').get(stationId) as
      | Record<string, unknown>
      | undefined;

    if (!stationRaw) {
      return { error: 'Station not found.', statusCode: 404 };
    }

    const reportId = `rep-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const nowIso = new Date().toISOString();
    const driverId = driverRaw ? String(driverRaw.id) : userId;
    const plateNumber = driverRaw ? String(driverRaw.plate_number) : 'UNKNOWN';
    const stationName = String(stationRaw.name);

    db.prepare(`
      INSERT INTO issue_reports (id, driver_id, user_id, plate_number, station_id, station_name, category, notes, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'SUBMITTED', ?)
    `).run(reportId, driverId, userId, plateNumber, stationId, stationName, category, cleanNotes, nowIso);

    emitSyncEventRecord(db, {
      type: 'ISSUE_REPORTED',
      actor: 'DRIVER',
      summary: `Driver ${plateNumber} reported ${category} at ${stationName}: ${cleanNotes}`,
      stationId,
      driverId,
      payload: {
        category,
        notes: cleanNotes,
        plateNumber,
      },
    });

    realtimeBus.publish({
      kind: 'ISSUE_REPORTED',
      stationId,
      driverId,
      userId,
    });

    const created = db
      .prepare('SELECT * FROM issue_reports WHERE id = ? LIMIT 1')
      .get(reportId) as Record<string, unknown>;
    return { report: mapIssueReportRow(created) };
  },
};
