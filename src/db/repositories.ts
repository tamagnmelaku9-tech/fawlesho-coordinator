import { sqliteStore } from './sqliteStore.ts';
import { isSupabaseConfigured, supabaseStore } from './supabaseStore.ts';

const activeStore = isSupabaseConfigured() ? supabaseStore : sqliteStore;

export function getActiveStorageMode(): 'SUPABASE_REALTIME' | 'SQLITE_SHARED_HUB' {
  return isSupabaseConfigured() ? 'SUPABASE_REALTIME' : 'SQLITE_SHARED_HUB';
}

export const ensureSeeded = () => activeStore.ensureSeeded();

export const getOrCreateCoordinatorUser = (
  uid: string,
  email: string,
  displayName?: string,
) => activeStore.getOrCreateCoordinatorUser(uid, email, displayName);

export const updateCoordinatorProfile = (
  uid: string,
  input: Parameters<typeof activeStore.updateCoordinatorProfile>[1],
) => activeStore.updateCoordinatorProfile(uid, input);

export const listStations = () => activeStore.listStations();

export const updateStationControls = (
  stationId: string,
  patch: Parameters<typeof activeStore.updateStationControls>[1],
  coordinatorName: string,
) => activeStore.updateStationControls(stationId, patch, coordinatorName);

export const listQueueTickets = (stationId?: string) =>
  activeStore.listQueueTickets(stationId);

export const transitionQueueTicket = (
  ticketId: string,
  action: Parameters<typeof activeStore.transitionQueueTicket>[1],
  coordinatorName: string,
) => activeStore.transitionQueueTicket(ticketId, action, coordinatorName);

export const callNextWaitingDriver = (stationId: string, coordinatorName: string) =>
  activeStore.callNextWaitingDriver(stationId, coordinatorName);

export const listRefillAuditLogs = () => activeStore.listRefillAuditLogs();

export const lookupDriverByPlateOrPhone = (query: string) =>
  activeStore.lookupDriverByPlateOrPhone(query);

export const listDriversOverview = () => activeStore.listDriversOverview();

export const overrideDriverDailyLock = (
  driverId: string,
  reason: string,
  coordinatorName: string,
) => activeStore.overrideDriverDailyLock(driverId, reason, coordinatorName);

export const listSyncEvents = () => activeStore.listSyncEvents();

export const listIssueReports = () => activeStore.listIssueReports();

// Driver App Shared Methods
export const getOrCreateDriverByAuth = (
  userId: string,
  defaultName: string,
  defaultPhone?: string,
) => activeStore.getOrCreateDriverByAuth(userId, defaultName, defaultPhone);

export const saveDriverProfile = (
  userId: string,
  input: Parameters<typeof activeStore.saveDriverProfile>[1],
) => activeStore.saveDriverProfile(userId, input);

export const getDriverBootstrap = (userId: string, defaultName: string) =>
  activeStore.getDriverBootstrap(userId, defaultName);

export const joinDriverQueue = (
  userId: string,
  stationId: string,
  fuelType: Parameters<typeof activeStore.joinDriverQueue>[2],
) => activeStore.joinDriverQueue(userId, stationId, fuelType);

export const advanceDriverTicket = (
  userId: string,
  ticketId: string,
  newStatus: Parameters<typeof activeStore.advanceDriverTicket>[2],
) => activeStore.advanceDriverTicket(userId, ticketId, newStatus);

export const reportStationIssue = (
  userId: string,
  stationId: string,
  category: Parameters<typeof activeStore.reportStationIssue>[2],
  notes: string,
) => activeStore.reportStationIssue(userId, stationId, category, notes);
