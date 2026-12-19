import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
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

const VEHICLE_LITERS: Record<VehicleType, number> = {
  SEDAN: 35,
  BAJAJ: 10,
  MINIBUS: 55,
  SUV_PICKUP: 65,
  TRUCK: 120,
  MOTORCYCLE: 8,
};

let client: SupabaseClient | null = null;
let seeded = false;
let realtimeSubscribed = false;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

function getClient(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL?.trim() || '';
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
    if (!url || !key) {
      throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set on the server.');
    }
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  if (!realtimeSubscribed) {
    realtimeSubscribed = true;
    client
      .channel('fawlesho-shared-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stations' }, (payload) => {
        const rec = (payload.new || payload.old) as Record<string, unknown> | undefined;
        realtimeBus.publish({ kind: 'STATION_UPDATED', stationId: rec?.id ? String(rec.id) : undefined });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_tickets' }, (payload) => {
        const rec = (payload.new || payload.old) as Record<string, unknown> | undefined;
        realtimeBus.publish({
          kind: 'TICKET_UPDATED',
          stationId: rec?.station_id ? String(rec.station_id) : undefined,
          ticketId: rec?.id ? String(rec.id) : undefined,
          driverId: rec?.driver_id ? String(rec.driver_id) : undefined,
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, (payload) => {
        const rec = (payload.new || payload.old) as Record<string, unknown> | undefined;
        realtimeBus.publish({
          kind: 'DRIVER_UPDATED',
          driverId: rec?.id ? String(rec.id) : undefined,
          userId: rec?.user_id ? String(rec.user_id) : undefined,
        });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'refill_logs' }, () => {
        realtimeBus.publish({ kind: 'REFILL_LOGGED' });
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'issue_reports' }, () => {
        realtimeBus.publish({ kind: 'ISSUE_REPORTED' });
      })
      .subscribe();
  }

  return client;
}

function mapStation(r: Record<string, unknown>): Station {
  return {
    id: String(r.id),
    name: String(r.name),
    brand: String(r.brand),
    brandCode: String(r.brand_code),
    area: String(r.area),
    landmark: String(r.landmark ?? ''),
    plusCode: String(r.plus_code ?? ''),
    latitude: Number(r.latitude ?? 7.0504),
    longitude: Number(r.longitude ?? 38.4815),
    twentyFourHours: Boolean(r.twenty_four_hours),
    isOpen: Boolean(r.is_open),
    stationStatus: (r.station_status as StationOperationalStatus) || (r.is_open ? 'OPEN' : 'CLOSED'),
    fuelStatus: r.fuel_status as FuelStatus,
    activeQueueCount: Number(r.active_queue_count ?? 0),
    currentServingNumber: r.current_serving_number ? String(r.current_serving_number) : null,
    currentServingSeq: Number(r.current_serving_seq ?? 1),
    nextTicketNumber: Number(r.next_ticket_number ?? 1),
    estimatedWaitMinutes: Number(r.estimated_wait_minutes ?? 0),
    maxQueueCapacity: Number(r.max_queue_capacity ?? 40),
    minutesPerCar: Number(r.minutes_per_car ?? 4),
    coordinatorNote: r.coordinator_note ? String(r.coordinator_note) : null,
    updatedAt: String(r.updated_at),
  };
}

function mapDriver(r: Record<string, unknown>): Driver {
  return {
    id: String(r.id),
    userId: r.user_id ? String(r.user_id) : undefined,
    fullName: String(r.full_name),
    phoneNumber: String(r.phone_number),
    plateNumber: String(r.plate_number),
    vehicleType: (r.vehicle_type as VehicleType) || 'SEDAN',
    dailyRefillCount: Number(r.daily_refill_count ?? 0),
    lastRefillDate: r.last_refill_date ? String(r.last_refill_date) : null,
    isDailyLocked: Boolean(r.is_daily_locked),
    coordinatorOverrideActive: Boolean(r.coordinator_override_active),
    lastRefillStationName: r.last_refill_station_name ? String(r.last_refill_station_name) : null,
    lastRefillReceiptCode: r.last_refill_receipt_code ? String(r.last_refill_receipt_code) : null,
    onboardingCompleted: Boolean(r.onboarding_completed),
    status: r.status as Driver['status'],
    createdAt: r.created_at ? String(r.created_at) : undefined,
    updatedAt: r.updated_at ? String(r.updated_at) : undefined,
  };
}

function mapTicket(r: Record<string, unknown>): QueueTicket {
  return {
    id: String(r.id),
    ticketNumber: String(r.ticket_number),
    queueNumber: Number(r.queue_number ?? 1),
    driverId: String(r.driver_id),
    userId: r.user_id ? String(r.user_id) : undefined,
    driverName: String(r.driver_name),
    plateNumber: String(r.plate_number),
    phoneNumber: String(r.phone_number),
    stationId: String(r.station_id),
    stationName: String(r.station_name ?? ''),
    stationArea: String(r.station_area ?? ''),
    fuelType: (r.fuel_type as FuelType) || 'BENZINE',
    estimatedWaitMinutes: Number(r.estimated_wait_minutes ?? 0),
    currentServingNumber: Number(r.current_serving_number ?? 1),
    quotaDateEat: String(r.quota_date_eat ?? getTodayEAT()),
    status: r.status as QueueTicketStatus,
    arrivalWindow: String(r.arrival_window),
    createdAt: String(r.created_at),
    checkedInAt: r.checked_in_at ? String(r.checked_in_at) : null,
    completedAt: r.completed_at ? String(r.completed_at) : null,
    updatedAt: r.updated_at ? String(r.updated_at) : undefined,
  };
}

function mapRefillLog(r: Record<string, unknown>): RefillLog {
  const joinedDriver = r.drivers as Record<string, unknown> | null | undefined;
  return {
    id: String(r.id),
    driverId: String(r.driver_id),
    userId: r.user_id ? String(r.user_id) : undefined,
    plateNumber: String(r.plate_number),
    driverName: joinedDriver?.full_name ? String(joinedDriver.full_name) : undefined,
    phoneNumber: joinedDriver?.phone_number ? String(joinedDriver.phone_number) : undefined,
    stationId: String(r.station_id),
    stationName: String(r.station_name),
    ticketNumber: String(r.ticket_number),
    receiptCode: r.receipt_code ? String(r.receipt_code) : undefined,
    fuelType: (r.fuel_type as FuelType) || 'BENZINE',
    litersEstimate: Number(r.liters_estimate ?? 35),
    refillDateEAT: String(r.refill_date_eat),
    verifiedByCoordinator: String(r.verified_by_coordinator),
    overrideReason: r.override_reason ? String(r.override_reason) : null,
    isOverride: Boolean(r.is_override),
    timestamp: String(r.timestamp),
  };
}

function mapSyncEvent(r: Record<string, unknown>): SyncEvent {
  return {
    id: String(r.id),
    type: String(r.type),
    actor: (r.actor as 'DRIVER' | 'COORDINATOR') || 'COORDINATOR',
    summary: String(r.summary ?? ''),
    stationId: String(r.station_id),
    ticketId: r.ticket_id ? String(r.ticket_id) : null,
    driverId: r.driver_id ? String(r.driver_id) : null,
    payload: (r.payload as Record<string, unknown>) ?? {},
    timestamp: String(r.timestamp),
  };
}

function mapIssueReport(r: Record<string, unknown>): IssueReport {
  return {
    id: String(r.id),
    driverId: String(r.driver_id),
    userId: r.user_id ? String(r.user_id) : undefined,
    plateNumber: String(r.plate_number),
    stationId: String(r.station_id),
    stationName: String(r.station_name),
    category: r.category as IssueCategory,
    notes: String(r.notes),
    status: (r.status as 'SUBMITTED' | 'SYNCED') || 'SUBMITTED',
    createdAt: String(r.created_at),
  };
}

async function recalculateStation(sb: SupabaseClient, stationId: string): Promise<Station | null> {
  const { data: stationRow } = await sb.from('stations').select('*').eq('id', stationId).maybeSingle();
  if (!stationRow) return null;

  const { data: activeRows } = await sb
    .from('queue_tickets')
    .select('*')
    .eq('station_id', stationId)
    .in('status', ['WAITING', 'CALLED', 'CHECKED_IN', 'REFUELING'])
    .order('created_at', { ascending: true });

  const list = activeRows ?? [];
  const serving =
    list.find((t) => t.status === 'REFUELING') ??
    list.find((t) => t.status === 'CHECKED_IN') ??
    list.find((t) => t.status === 'CALLED') ??
    null;

  const isOpen = Boolean(stationRow.is_open);
  const minutesPerCar = Number(stationRow.minutes_per_car ?? 4);
  const estimatedWaitMinutes = isOpen ? list.length * minutesPerCar : 0;

  const { data: updated } = await sb
    .from('stations')
    .update({
      active_queue_count: list.length,
      current_serving_number: serving ? serving.ticket_number : stationRow.current_serving_number,
      current_serving_seq: serving ? serving.queue_number : stationRow.current_serving_seq,
      estimated_wait_minutes: estimatedWaitMinutes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', stationId)
    .select('*')
    .single();

  return updated ? mapStation(updated) : null;
}

async function emitSyncEvent(
  sb: SupabaseClient,
  params: {
    type: string;
    actor: 'DRIVER' | 'COORDINATOR';
    summary: string;
    stationId: string;
    ticketId?: string | null;
    driverId?: string | null;
    payload: Record<string, unknown>;
  },
) {
  await sb.from('sync_events').insert({
    id: `evt-${crypto.randomUUID()}`,
    type: params.type,
    actor: params.actor,
    summary: params.summary,
    station_id: params.stationId,
    ticket_id: params.ticketId ?? null,
    driver_id: params.driverId ?? null,
    payload: params.payload,
    timestamp: new Date().toISOString(),
  });
}

export const supabaseStore = {
  async ensureSeeded(): Promise<void> {
    if (seeded) return;
    const sb = getClient();
    const { data: existing } = await sb.from('stations').select('id').limit(1);
    if (!existing || existing.length === 0) {
      const todayEAT = getTodayEAT();
      const nowIso = new Date().toISOString();

      await sb.from('stations').upsert(
        HAWASSA_STATIONS_SEED.map((s) => ({
          id: s.id,
          name: s.name,
          brand: s.brand,
          brand_code: s.brandCode,
          area: s.area,
          landmark: s.landmark,
          plus_code: s.plusCode,
          latitude: s.latitude,
          longitude: s.longitude,
          twenty_four_hours: s.twentyFourHours,
          is_open: s.isOpen,
          station_status: s.stationStatus,
          fuel_status: s.fuelStatus,
          active_queue_count: s.activeQueueCount,
          current_serving_number: s.currentServingNumber,
          current_serving_seq: s.currentServingSeq,
          next_ticket_number: s.nextTicketNumber,
          estimated_wait_minutes: s.estimatedWaitMinutes,
          max_queue_capacity: s.maxQueueCapacity,
          minutes_per_car: s.minutesPerCar,
          coordinator_note: s.coordinatorNote,
          updated_at: nowIso,
        })),
        { onConflict: 'id' },
      );

      await sb.from('drivers').upsert(
        buildSeedDrivers(todayEAT).map((d) => ({
          id: d.id,
          user_id: d.userId,
          full_name: d.fullName,
          phone_number: d.phoneNumber,
          plate_number: d.plateNumber,
          vehicle_type: d.vehicleType,
          daily_refill_count: d.dailyRefillCount,
          last_refill_date: d.lastRefillDate,
          is_daily_locked: d.isDailyLocked,
          coordinator_override_active: d.coordinatorOverrideActive,
          last_refill_station_name: d.lastRefillStationName,
          last_refill_receipt_code: d.lastRefillReceiptCode,
          onboarding_completed: d.onboardingCompleted,
          status: d.status,
          created_at: nowIso,
          updated_at: nowIso,
        })),
        { onConflict: 'id' },
      );

      await sb.from('queue_tickets').upsert(
        buildSeedTickets(todayEAT).map((t) => ({
          id: t.id,
          ticket_number: t.ticketNumber,
          queue_number: t.queueNumber,
          driver_id: t.driverId,
          user_id: t.userId,
          driver_name: t.driverName,
          plate_number: t.plateNumber,
          phone_number: t.phoneNumber,
          station_id: t.stationId,
          station_name: t.stationName,
          station_area: t.stationArea,
          fuel_type: t.fuelType,
          estimated_wait_minutes: t.estimatedWaitMinutes,
          current_serving_number: t.currentServingNumber,
          quota_date_eat: t.quotaDateEat,
          status: t.status,
          arrival_window: t.arrivalWindow,
          created_at: t.createdAt.toISOString(),
          checked_in_at: t.checkedInAt ? t.checkedInAt.toISOString() : null,
          completed_at: null,
          updated_at: nowIso,
        })),
        { onConflict: 'id' },
      );

      await sb.from('refill_logs').upsert(
        buildSeedRefillLogs(todayEAT).map((l) => ({
          id: l.id,
          driver_id: l.driverId,
          user_id: l.userId,
          plate_number: l.plateNumber,
          station_id: l.stationId,
          station_name: l.stationName,
          ticket_number: l.ticketNumber,
          receipt_code: l.receiptCode,
          fuel_type: l.fuelType,
          liters_estimate: l.litersEstimate,
          refill_date_eat: l.refillDateEAT,
          verified_by_coordinator: l.verifiedByCoordinator,
          override_reason: l.overrideReason,
          is_override: l.isOverride,
          timestamp: l.timestamp.toISOString(),
        })),
        { onConflict: 'id' },
      );
    }
    seeded = true;
  },

  async getOrCreateCoordinatorUser(uid: string, email: string, displayName?: string): Promise<CoordinatorProfile> {
    const sb = getClient();
    const { data: existing } = await sb.from('coordinator_users').select('*').eq('uid', uid).maybeSingle();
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

    const fullName = displayName?.trim() || email.split('@')[0] || 'Coordinator';
    const { data: inserted, error } = await sb
      .from('coordinator_users')
      .upsert(
        {
          uid,
          email,
          full_name: fullName,
          badge_or_phone: '',
          role: 'CITY_SUPERVISOR',
          assigned_station_id: null,
        },
        { onConflict: 'uid' },
      )
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return {
      uid: String(inserted.uid),
      email: String(inserted.email),
      fullName: String(inserted.full_name),
      badgeOrPhone: String(inserted.badge_or_phone),
      role: inserted.role as CoordinatorRole,
      assignedStationId: inserted.assigned_station_id ? String(inserted.assigned_station_id) : null,
    };
  },

  async updateCoordinatorProfile(
    uid: string,
    input: { fullName: string; badgeOrPhone: string; role: CoordinatorRole; assignedStationId: string | null },
  ): Promise<CoordinatorProfile> {
    const sb = getClient();
    const { data: updated, error } = await sb
      .from('coordinator_users')
      .update({
        full_name: input.fullName,
        badge_or_phone: input.badgeOrPhone,
        role: input.role,
        assigned_station_id: input.role === 'CITY_SUPERVISOR' ? null : input.assignedStationId,
        updated_at: new Date().toISOString(),
      })
      .eq('uid', uid)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return {
      uid: String(updated.uid),
      email: String(updated.email),
      fullName: String(updated.full_name),
      badgeOrPhone: String(updated.badge_or_phone),
      role: updated.role as CoordinatorRole,
      assignedStationId: updated.assigned_station_id ? String(updated.assigned_station_id) : null,
    };
  },

  async listStations(): Promise<Station[]> {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from('stations').select('*').order('id', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapStation);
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
    await this.ensureSeeded();
    const sb = getClient();
    const { data: existing } = await sb.from('stations').select('*').eq('id', stationId).maybeSingle();
    if (!existing) return null;

    const nextIsOpen =
      patch.isOpen !== undefined
        ? patch.isOpen
        : patch.stationStatus !== undefined
          ? patch.stationStatus === 'OPEN'
          : Boolean(existing.is_open);

    const nextStationStatus = patch.stationStatus ?? (nextIsOpen ? 'OPEN' : 'CLOSED');
    const nextFuelStatus = patch.fuelStatus ?? existing.fuel_status;
    const nextMaxCap = patch.maxQueueCapacity ?? Number(existing.max_queue_capacity);
    const nextMinPerCar = patch.minutesPerCar ?? Number(existing.minutes_per_car);
    const nextEstimatedWait = nextIsOpen ? Number(existing.active_queue_count) * nextMinPerCar : 0;

    const { data: updated, error } = await sb
      .from('stations')
      .update({
        is_open: nextIsOpen,
        station_status: nextStationStatus,
        fuel_status: nextFuelStatus,
        max_queue_capacity: nextMaxCap,
        minutes_per_car: nextMinPerCar,
        estimated_wait_minutes: nextEstimatedWait,
        coordinator_note: patch.coordinatorNote !== undefined ? patch.coordinatorNote : existing.coordinator_note,
        updated_at: new Date().toISOString(),
      })
      .eq('id', stationId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const station = mapStation(updated);

    await emitSyncEvent(sb, {
      type: 'STATION_STATUS_UPDATED',
      actor: 'COORDINATOR',
      summary: `Coordinator set ${station.name}: ${station.isOpen ? 'OPEN' : 'CLOSED'} · ${station.fuelStatus}`,
      stationId,
      payload: {
        isOpen: station.isOpen,
        fuelStatus: station.fuelStatus,
        maxQueueCapacity: station.maxQueueCapacity,
        minutesPerCar: station.minutesPerCar,
        estimatedWaitMinutes: station.estimatedWaitMinutes,
        updatedBy: coordinatorName,
      },
    });
    realtimeBus.publish({ kind: 'STATION_UPDATED', stationId });
    return station;
  },

  async listQueueTickets(stationId?: string): Promise<QueueTicket[]> {
    await this.ensureSeeded();
    const sb = getClient();
    let q = sb.from('queue_tickets').select('*').order('created_at', { ascending: true });
    if (stationId) q = q.eq('station_id', stationId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapTicket);
  },

  async transitionQueueTicket(
    ticketId: string,
    action: 'CALL' | 'CHECK_IN' | 'START_REFUEL' | 'COMPLETE' | 'NO_SHOW',
    coordinatorName: string,
  ): Promise<
    | { ticket: QueueTicket; station: Station | null; refillLog?: RefillLog }
    | { error: string; statusCode: 400 | 404 | 409 }
  > {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: ticketRow } = await sb.from('queue_tickets').select('*').eq('id', ticketId).maybeSingle();
    if (!ticketRow) return { error: 'Queue ticket not found', statusCode: 404 };

    const ticket = mapTicket(ticketRow);
    const { data: stationRow } = await sb.from('stations').select('*').eq('id', ticket.stationId).maybeSingle();
    const { data: driverRow } = await sb.from('drivers').select('*').eq('id', ticket.driverId).maybeSingle();
    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();

    if (action === 'COMPLETE') {
      const normalizedPlate = ticket.plateNumber.trim().toUpperCase();
      const { data: plateDrivers } = await sb
        .from('drivers')
        .select('*')
        .ilike('plate_number', normalizedPlate);

      const alreadyLockedToday = (plateDrivers ?? []).some(
        (d) => Boolean(d.is_daily_locked) && String(d.last_refill_date || '') === todayEAT,
      );

      if (
        alreadyLockedToday ||
        (driverRow && driverRow.is_daily_locked && driverRow.last_refill_date === todayEAT)
      ) {
        return {
          error: `Daily quota blocked: ${normalizedPlate} already refueled today (${todayEAT}). Use Emergency Override if authorized.`,
          statusCode: 409,
        };
      }

      const receiptCode = `FOL-${todayEAT.replace(/-/g, '').slice(-4)}-${ticket.queueNumber ?? 1}`;
      const vehicleType = (driverRow?.vehicle_type as VehicleType) || 'SEDAN';
      const litersEstimate = VEHICLE_LITERS[vehicleType] ?? 35;
      const stationName = stationRow?.name ? String(stationRow.name) : ticket.stationName || ticket.stationId;

      const { data: updatedTicket } = await sb
        .from('queue_tickets')
        .update({
          status: 'COMPLETED',
          checked_in_at: ticket.checkedInAt ?? nowIso,
          completed_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', ticketId)
        .select('*')
        .single();

      await sb
        .from('drivers')
        .update({
          daily_refill_count: 1,
          last_refill_date: todayEAT,
          is_daily_locked: true,
          coordinator_override_active: false,
          last_refill_station_name: stationName,
          last_refill_receipt_code: receiptCode,
          status: 'DAILY_LOCKED',
          updated_at: nowIso,
        })
        .eq('id', ticket.driverId);

      const logId = `log-${crypto.randomUUID()}`;
      const { data: insertedLog } = await sb
        .from('refill_logs')
        .insert({
          id: logId,
          driver_id: ticket.driverId,
          user_id: ticket.userId ?? null,
          plate_number: ticket.plateNumber,
          station_id: ticket.stationId,
          station_name: stationName,
          ticket_number: ticket.ticketNumber,
          receipt_code: receiptCode,
          fuel_type: ticket.fuelType ?? 'BENZINE',
          liters_estimate: litersEstimate,
          refill_date_eat: todayEAT,
          verified_by_coordinator: coordinatorName,
          override_reason: null,
          is_override: false,
          timestamp: nowIso,
        })
        .select('*, drivers(full_name, phone_number)')
        .single();

      const updatedStation = await recalculateStation(sb, ticket.stationId);
      await emitSyncEvent(sb, {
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
      realtimeBus.publish({ kind: 'REFILL_LOGGED', stationId: ticket.stationId, ticketId: ticket.id, driverId: ticket.driverId });

      return {
        ticket: mapTicket(updatedTicket!),
        station: updatedStation,
        refillLog: insertedLog ? mapRefillLog(insertedLog) : undefined,
      };
    }

    const nextStatusMap: Record<Exclude<typeof action, 'COMPLETE'>, 'CALLED' | 'CHECKED_IN' | 'REFUELING' | 'NO_SHOW'> = {
      CALL: 'CALLED',
      CHECK_IN: 'CHECKED_IN',
      START_REFUEL: 'REFUELING',
      NO_SHOW: 'NO_SHOW',
    };
    const nextStatus = nextStatusMap[action];
    const { data: updatedTicket } = await sb
      .from('queue_tickets')
      .update({
        status: nextStatus,
        checked_in_at: action === 'CHECK_IN' || action === 'START_REFUEL' ? ticket.checkedInAt ?? nowIso : ticket.checkedInAt,
        arrival_window: action === 'CALL' ? 'Proceed Now (Within 10 min)' : ticket.arrivalWindow,
        updated_at: nowIso,
      })
      .eq('id', ticketId)
      .select('*')
      .single();

    const updatedStation = await recalculateStation(sb, ticket.stationId);
    await emitSyncEvent(sb, {
      type: `TICKET_${nextStatus}`,
      actor: 'COORDINATOR',
      summary: `Coordinator marked ${ticket.ticketNumber} (${ticket.plateNumber}) as ${nextStatus}`,
      stationId: ticket.stationId,
      ticketId: ticket.id,
      driverId: ticket.driverId,
      payload: { ticketNumber: ticket.ticketNumber, plateNumber: ticket.plateNumber, status: nextStatus, coordinatorName },
    });
    realtimeBus.publish({ kind: 'TICKET_UPDATED', stationId: ticket.stationId, ticketId: ticket.id, driverId: ticket.driverId });

    return { ticket: mapTicket(updatedTicket!), station: updatedStation };
  },

  async callNextWaitingDriver(stationId: string, coordinatorName: string) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: nextWaiting } = await sb
      .from('queue_tickets')
      .select('id')
      .eq('station_id', stationId)
      .eq('status', 'WAITING')
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (!nextWaiting) {
      return { error: 'No waiting drivers in this station queue.', statusCode: 404 as const };
    }
    return await this.transitionQueueTicket(String(nextWaiting.id), 'CALL', coordinatorName);
  },

  async listRefillAuditLogs(): Promise<RefillLog[]> {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb
      .from('refill_logs')
      .select('*, drivers(full_name, phone_number)')
      .order('timestamp', { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRefillLog);
  },

  async listDriversOverview(): Promise<Driver[]> {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb
      .from('drivers')
      .select('*')
      .order('is_daily_locked', { ascending: false })
      .order('full_name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapDriver);
  },

  async lookupDriverByPlateOrPhone(query: string): Promise<{ drivers: Driver[]; logs: RefillLog[] }> {
    await this.ensureSeeded();
    const cleaned = query.trim();
    if (!cleaned) return { drivers: [], logs: [] };
    const sb = getClient();
    const { data: matched } = await sb
      .from('drivers')
      .select('*')
      .or(`plate_number.ilike.%${cleaned}%,phone_number.ilike.%${cleaned}%,full_name.ilike.%${cleaned}%`)
      .limit(20);

    const matchedDrivers = (matched ?? []).map(mapDriver);
    if (matchedDrivers.length === 0) return { drivers: [], logs: [] };

    const { data: logs } = await sb
      .from('refill_logs')
      .select('*, drivers(full_name, phone_number)')
      .in('driver_id', matchedDrivers.map((d) => d.id))
      .order('timestamp', { ascending: false })
      .limit(30);

    return { drivers: matchedDrivers, logs: (logs ?? []).map(mapRefillLog) };
  },

  async overrideDriverDailyLock(driverId: string, reason: string, coordinatorName: string) {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: driverRow } = await sb.from('drivers').select('*').eq('id', driverId).maybeSingle();
    if (!driverRow) return { error: 'Driver record not found.', statusCode: 404 as const };

    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();

    const { data: updatedDriver } = await sb
      .from('drivers')
      .update({
        daily_refill_count: 0,
        is_daily_locked: false,
        coordinator_override_active: true,
        status: 'ACTIVE',
        updated_at: nowIso,
      })
      .eq('id', driverId)
      .select('*')
      .single();

    const { data: overrideLog } = await sb
      .from('refill_logs')
      .insert({
        id: `log-${crypto.randomUUID()}`,
        driver_id: driverId,
        user_id: driverRow.user_id ?? null,
        plate_number: driverRow.plate_number,
        station_id: 'station-01',
        station_name: 'Hawassa City Coordinator Override',
        ticket_number: 'OVERRIDE',
        receipt_code: `OVR-${todayEAT.replace(/-/g, '').slice(-4)}`,
        fuel_type: 'BENZINE',
        liters_estimate: 0,
        refill_date_eat: todayEAT,
        verified_by_coordinator: coordinatorName,
        override_reason: reason.trim(),
        is_override: true,
        timestamp: nowIso,
      })
      .select('*')
      .single();

    await emitSyncEvent(sb, {
      type: 'DAILY_LOCK_OVERRIDDEN',
      actor: 'COORDINATOR',
      summary: `Coordinator granted daily refill quota override for ${driverRow.plate_number} (1/1 Eligible)`,
      stationId: 'CITY_WIDE',
      driverId,
      payload: {
        plateNumber: driverRow.plate_number,
        reason: reason.trim(),
        overriddenBy: coordinatorName,
        refillDateEAT: todayEAT,
      },
    });
    realtimeBus.publish({ kind: 'DRIVER_UPDATED', driverId });

    return { driver: mapDriver(updatedDriver!), overrideLog: mapRefillLog(overrideLog!) };
  },

  async listSyncEvents(): Promise<SyncEvent[]> {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from('sync_events').select('*').order('timestamp', { ascending: false }).limit(40);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSyncEvent);
  },

  async listIssueReports(): Promise<IssueReport[]> {
    await this.ensureSeeded();
    const sb = getClient();
    const { data, error } = await sb.from('issue_reports').select('*').order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapIssueReport);
  },

  async getOrCreateDriverByAuth(userId: string, defaultName: string, defaultPhone?: string): Promise<Driver> {
    await this.ensureSeeded();
    const sb = getClient();
    const { data: existing } = await sb.from('drivers').select('*').or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    if (existing) return mapDriver(existing);

    const id = `drv-${userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 28) || crypto.randomUUID().slice(0, 8)}`;
    const nowIso = new Date().toISOString();
    const { data: inserted, error } = await sb
      .from('drivers')
      .insert({
        id,
        user_id: userId,
        full_name: defaultName.trim().slice(0, 60) || 'Hawassa Driver',
        phone_number: defaultPhone?.trim() || '+251900000000',
        plate_number: 'ET-3-PENDING',
        vehicle_type: 'SEDAN',
        daily_refill_count: 0,
        last_refill_date: null,
        is_daily_locked: false,
        coordinator_override_active: false,
        onboarding_completed: false,
        status: 'ACTIVE',
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    realtimeBus.publish({ kind: 'DRIVER_UPDATED', driverId: id, userId });
    return mapDriver(inserted);
  },

  async saveDriverProfile(
    userId: string,
    input: { fullName: string; phoneNumber: string; plateNumber: string; vehicleType: VehicleType },
  ): Promise<Driver> {
    const sb = getClient();
    const current = await this.getOrCreateDriverByAuth(userId, input.fullName, input.phoneNumber);
    const { data: updated, error } = await sb
      .from('drivers')
      .update({
        full_name: input.fullName.trim(),
        phone_number: input.phoneNumber.trim(),
        plate_number: input.plateNumber.trim().toUpperCase(),
        vehicle_type: input.vehicleType,
        onboarding_completed: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', current.id)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    realtimeBus.publish({ kind: 'DRIVER_UPDATED', driverId: current.id, userId });
    return mapDriver(updated);
  },

  async getDriverBootstrap(userId: string, defaultName: string) {
    const sb = getClient();
    const driver = await this.getOrCreateDriverByAuth(userId, defaultName);
    const stations = await this.listStations();
    const { data: tickets } = await sb
      .from('queue_tickets')
      .select('*')
      .or(`driver_id.eq.${driver.id},user_id.eq.${userId}`)
      .order('created_at', { ascending: false });
    const { data: logs } = await sb
      .from('refill_logs')
      .select('*, drivers(full_name, phone_number)')
      .or(`driver_id.eq.${driver.id},user_id.eq.${userId}`)
      .order('timestamp', { ascending: false })
      .limit(30);
    const { data: events } = await sb
      .from('sync_events')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(25);

    return {
      driver,
      stations,
      tickets: (tickets ?? []).map(mapTicket),
      refillLogs: (logs ?? []).map(mapRefillLog),
      syncEvents: (events ?? []).map(mapSyncEvent),
    };
  },

  async joinDriverQueue(userId: string, stationId: string, fuelType: FuelType) {
    await this.ensureSeeded();
    const sb = getClient();
    const todayEAT = getTodayEAT();
    const nowIso = new Date().toISOString();

    const { data: driverRow } = await sb.from('drivers').select('*').or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    if (!driverRow) return { error: 'Driver profile not found.', statusCode: 404 as const };
    const driver = mapDriver(driverRow);
    const normalizedPlate = driver.plateNumber.trim().toUpperCase();

    const { data: plateDrivers } = await sb
      .from('drivers')
      .select('*')
      .ilike('plate_number', normalizedPlate);

    const lockedToday = (plateDrivers ?? []).some(
      (d) => Boolean(d.is_daily_locked) && String(d.last_refill_date || '') === todayEAT,
    );

    if (lockedToday || (driver.isDailyLocked && driver.lastRefillDate === todayEAT)) {
      return { error: 'Daily refill limit reached (0/1 remaining today). Resets at midnight EAT.', statusCode: 409 as const };
    }

    const { data: existingActive } = await sb
      .from('queue_tickets')
      .select('id, ticket_number, station_name')
      .ilike('plate_number', normalizedPlate)
      .in('status', ['WAITING', 'CALLED', 'CHECKED_IN', 'REFUELING'])
      .limit(1)
      .maybeSingle();

    if (existingActive) {
      return {
        error: `You already have an active queue pass (${existingActive.ticket_number}) at ${existingActive.station_name}.`,
        statusCode: 409 as const,
      };
    }

    const { data: stationRow } = await sb.from('stations').select('*').eq('id', stationId).maybeSingle();
    if (!stationRow) return { error: 'Station not found.', statusCode: 404 as const };
    const station = mapStation(stationRow);
    if (!station.isOpen || station.fuelStatus === 'OUT_OF_STOCK') {
      return { error: `${station.name} is currently unavailable.`, statusCode: 409 as const };
    }

    const ticketNum = Math.min(9999, Math.max(1, station.nextTicketNumber ?? station.activeQueueCount + 1));
    const ticketNumber = `#Q-${String(ticketNum).padStart(3, '0')}`;
    const waitMins = Math.max(4, (station.activeQueueCount + 1) * station.minutesPerCar);
    const arrivalWindow = computeArrivalWindowEAT(waitMins);
    const ticketId = `tkt-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

    const { data: inserted, error } = await sb
      .from('queue_tickets')
      .insert({
        id: ticketId,
        ticket_number: ticketNumber,
        queue_number: ticketNum,
        driver_id: driver.id,
        user_id: userId,
        driver_name: driver.fullName,
        plate_number: driver.plateNumber,
        phone_number: driver.phoneNumber,
        station_id: station.id,
        station_name: station.name,
        station_area: station.area,
        fuel_type: fuelType,
        estimated_wait_minutes: waitMins,
        current_serving_number: station.currentServingSeq ?? 1,
        quota_date_eat: todayEAT,
        status: 'WAITING',
        arrival_window: arrivalWindow,
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select('*')
      .single();

    if (error) return { error: error.message, statusCode: 409 as const };

    await sb.from('stations').update({ next_ticket_number: Math.min(9999, ticketNum + 1) }).eq('id', station.id);
    const updatedStation = (await recalculateStation(sb, station.id)) ?? station;

    await emitSyncEvent(sb, {
      type: 'DRIVER_JOINED_QUEUE',
      actor: 'DRIVER',
      summary: `Driver ${driver.plateNumber} joined ${station.name} (${ticketNumber})`,
      stationId: station.id,
      ticketId,
      driverId: driver.id,
      payload: { ticketNumber, plateNumber: driver.plateNumber, driverName: driver.fullName, fuelType, arrivalWindow },
    });
    realtimeBus.publish({ kind: 'TICKET_UPDATED', stationId: station.id, ticketId, driverId: driver.id, userId });

    return { ticket: mapTicket(inserted), station: updatedStation };
  },

  async advanceDriverTicket(
    userId: string,
    ticketId: string,
    newStatus: 'CHECKED_IN' | 'REFUELING' | 'COMPLETED' | 'CANCELLED',
  ) {
    const sb = getClient();
    const { data: ticketRow } = await sb.from('queue_tickets').select('*').eq('id', ticketId).maybeSingle();
    if (!ticketRow) return { error: 'Queue ticket not found.', statusCode: 404 as const };
    const ticket = mapTicket(ticketRow);

    if (newStatus === 'COMPLETED') {
      return await this.transitionQueueTicket(ticketId, 'COMPLETE', `Driver Self-Check (${ticket.plateNumber})`);
    }

    const nowIso = new Date().toISOString();
    const { data: updated } = await sb
      .from('queue_tickets')
      .update({
        status: newStatus,
        checked_in_at: newStatus === 'CHECKED_IN' || newStatus === 'REFUELING' ? ticket.checkedInAt ?? nowIso : ticket.checkedInAt,
        updated_at: nowIso,
      })
      .eq('id', ticketId)
      .select('*')
      .single();

    const updatedStation = await recalculateStation(sb, ticket.stationId);
    await emitSyncEvent(sb, {
      type: newStatus === 'CANCELLED' ? 'QUEUE_CANCELLED' : `DRIVER_MARKED_${newStatus}`,
      actor: 'DRIVER',
      summary: `Driver ${ticket.ticketNumber} (${ticket.plateNumber}) marked ${newStatus}`,
      stationId: ticket.stationId,
      ticketId: ticket.id,
      driverId: ticket.driverId,
      payload: { ticketNumber: ticket.ticketNumber, plateNumber: ticket.plateNumber, status: newStatus },
    });
    realtimeBus.publish({ kind: 'TICKET_UPDATED', stationId: ticket.stationId, ticketId: ticket.id, driverId: ticket.driverId, userId });

    return { ticket: mapTicket(updated!), station: updatedStation };
  },

  async reportStationIssue(userId: string, stationId: string, category: IssueCategory, notes: string) {
    const sb = getClient();
    const { data: driverRow } = await sb.from('drivers').select('*').or(`user_id.eq.${userId},id.eq.${userId}`).maybeSingle();
    const { data: stationRow } = await sb.from('stations').select('*').eq('id', stationId).maybeSingle();
    if (!stationRow) return { error: 'Station not found.', statusCode: 404 as const };

    const reportId = `rep-${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const nowIso = new Date().toISOString();
    const driverId = driverRow ? String(driverRow.id) : userId;
    const plateNumber = driverRow ? String(driverRow.plate_number) : 'UNKNOWN';

    const { data: inserted } = await sb
      .from('issue_reports')
      .insert({
        id: reportId,
        driver_id: driverId,
        user_id: userId,
        plate_number: plateNumber,
        station_id: stationId,
        station_name: stationRow.name,
        category,
        notes: notes.trim(),
        status: 'SUBMITTED',
        created_at: nowIso,
      })
      .select('*')
      .single();

    await emitSyncEvent(sb, {
      type: 'ISSUE_REPORTED',
      actor: 'DRIVER',
      summary: `Driver ${plateNumber} reported ${category} at ${stationRow.name}: ${notes.trim()}`,
      stationId,
      driverId,
      payload: { category, notes: notes.trim(), plateNumber },
    });
    realtimeBus.publish({ kind: 'ISSUE_REPORTED', stationId, driverId, userId });

    return { report: mapIssueReport(inserted!) };
  },
};
