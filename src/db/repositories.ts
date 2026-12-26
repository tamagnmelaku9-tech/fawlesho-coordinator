import type { sqliteStore as SqliteStoreType } from './sqliteStore.ts';
import { isSupabaseConfigured, supabaseStore } from './supabaseStore.ts';

type StoreImpl = typeof SqliteStoreType;

let cachedSqliteStore: StoreImpl | null = null;

async function getStore(): Promise<StoreImpl> {
  if (isSupabaseConfigured()) {
    return supabaseStore as unknown as StoreImpl;
  }
  if (process.env.VERCEL) {
    throw new Error(
      'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Project Settings -> Environment Variables and redeploy.',
    );
  }
  if (!cachedSqliteStore) {
    const mod = await import('./sqliteStore.ts');
    cachedSqliteStore = mod.sqliteStore;
  }
  return cachedSqliteStore;
}

export function getActiveStorageMode():
  | 'SUPABASE_REALTIME'
  | 'SQLITE_SHARED_HUB'
  | 'SUPABASE_ENV_MISSING' {
  if (isSupabaseConfigured()) return 'SUPABASE_REALTIME';
  if (process.env.VERCEL) return 'SUPABASE_ENV_MISSING';
  return 'SQLITE_SHARED_HUB';
}

export const ensureSeeded = async () => (await getStore()).ensureSeeded();

export const getOrCreateCoordinatorUser = async (
  uid: string,
  email: string,
  displayName?: string,
) => (await getStore()).getOrCreateCoordinatorUser(uid, email, displayName);

export const updateCoordinatorProfile = async (
  uid: string,
  input: Parameters<StoreImpl['updateCoordinatorProfile']>[1],
) => (await getStore()).updateCoordinatorProfile(uid, input);

export const listStations = async () => (await getStore()).listStations();

export const updateStationControls = async (
  stationId: string,
  patch: Parameters<StoreImpl['updateStationControls']>[1],
  coordinatorName: string,
) => (await getStore()).updateStationControls(stationId, patch, coordinatorName);

export const listQueueTickets = async (stationId?: string) =>
  (await getStore()).listQueueTickets(stationId);

export const transitionQueueTicket = async (
  ticketId: string,
  action: Parameters<StoreImpl['transitionQueueTicket']>[1],
  coordinatorName: string,
) => (await getStore()).transitionQueueTicket(ticketId, action, coordinatorName);

export const callNextWaitingDriver = async (stationId: string, coordinatorName: string) =>
  (await getStore()).callNextWaitingDriver(stationId, coordinatorName);

export const listRefillAuditLogs = async () => (await getStore()).listRefillAuditLogs();

export const lookupDriverByPlateOrPhone = async (query: string) =>
  (await getStore()).lookupDriverByPlateOrPhone(query);

export const listDriversOverview = async () => (await getStore()).listDriversOverview();

export const overrideDriverDailyLock = async (
  driverId: string,
  reason: string,
  coordinatorName: string,
) => (await getStore()).overrideDriverDailyLock(driverId, reason, coordinatorName);

export const listSyncEvents = async () => (await getStore()).listSyncEvents();

export const listIssueReports = async () => (await getStore()).listIssueReports();

export const getOrCreateDriverByAuth = async (
  userId: string,
  defaultName: string,
  defaultPhone?: string,
) => (await getStore()).getOrCreateDriverByAuth(userId, defaultName, defaultPhone);

export const saveDriverProfile = async (
  userId: string,
  input: Parameters<StoreImpl['saveDriverProfile']>[1],
) => (await getStore()).saveDriverProfile(userId, input);

export const getDriverBootstrap = async (userId: string, defaultName: string) =>
  (await getStore()).getDriverBootstrap(userId, defaultName);

export const joinDriverQueue = async (
  userId: string,
  stationId: string,
  fuelType: Parameters<StoreImpl['joinDriverQueue']>[2],
) => (await getStore()).joinDriverQueue(userId, stationId, fuelType);

export const advanceDriverTicket = async (
  userId: string,
  ticketId: string,
  newStatus: Parameters<StoreImpl['advanceDriverTicket']>[2],
) => (await getStore()).advanceDriverTicket(userId, ticketId, newStatus);

export const reportStationIssue = async (
  userId: string,
  stationId: string,
  category: Parameters<StoreImpl['reportStationIssue']>[2],
  notes: string,
) => (await getStore()).reportStationIssue(userId, stationId, category, notes);
