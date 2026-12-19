import { auth } from '../lib/firebase';
import { getBrowserSupabaseClient } from '../lib/supabaseClient';
import type {
  CoordinatorProfile,
  CoordinatorRole,
  Driver,
  FuelStatus,
  QueueTicket,
  RefillLog,
  Station,
  SyncEvent,
} from '../types/fawlesho';

const LOCAL_TOKEN_KEY = 'fawlesho_coord_local_token';
const LOCAL_USER_KEY = 'fawlesho_coord_local_user';

export interface LocalAuthUser {
  uid: string;
  email: string;
  displayName: string;
}

export function getStoredLocalSession(): { token: string; user: LocalAuthUser } | null {
  try {
    const token = localStorage.getItem(LOCAL_TOKEN_KEY);
    const rawUser = localStorage.getItem(LOCAL_USER_KEY);
    if (!token || !rawUser) return null;
    return { token, user: JSON.parse(rawUser) as LocalAuthUser };
  } catch {
    return null;
  }
}

export function clearStoredLocalSession(): void {
  localStorage.removeItem(LOCAL_TOKEN_KEY);
  localStorage.removeItem(LOCAL_USER_KEY);
}

export async function getActiveAuthToken(): Promise<string> {
  const firebaseUser = auth.currentUser;
  if (firebaseUser) {
    return await firebaseUser.getIdToken();
  }
  const local = getStoredLocalSession();
  if (local?.token) {
    return local.token;
  }
  throw new Error('Coordinator authentication required.');
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const token = await getActiveAuthToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(url, {
    ...options,
    headers: {
      ...headers,
      ...(options?.headers ?? {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status})`);
  }
  return payload as T;
}

export const localCoordinatorAuthService = {
  async signInLocal(name: string, email?: string): Promise<{ token: string; user: LocalAuthUser }> {
    const response = await fetch('/api/auth/local-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        roleHint: 'COORDINATOR',
        name,
        email,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.token || !payload.user) {
      throw new Error(payload.error || 'Failed to start local coordinator session.');
    }
    localStorage.setItem(LOCAL_TOKEN_KEY, payload.token);
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(payload.user));
    return { token: payload.token, user: payload.user };
  },
};

export function subscribeRealtimeMutations(
  onMutation: () => void,
  onStatusChange?: (connected: boolean) => void,
): () => void {
  const supabase = getBrowserSupabaseClient();
  if (supabase) {
    const channel = supabase
      .channel('coordinator-realtime-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stations' }, () => onMutation())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_tickets' }, () => onMutation())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, () => onMutation())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'refill_logs' }, () => onMutation())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sync_events' }, () => onMutation())
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          onStatusChange?.(true);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatusChange?.(false);
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  let closed = false;
  let source: EventSource | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const connect = async () => {
    if (closed) return;
    try {
      const token = await getActiveAuthToken();
      if (closed) return;
      source = new EventSource(`/api/realtime/stream?token=${encodeURIComponent(token)}`);
      source.addEventListener('connected', () => {
        onStatusChange?.(true);
      });
      source.addEventListener('mutation', () => {
        onMutation();
      });
      source.onerror = () => {
        onStatusChange?.(false);
        source?.close();
        source = null;
        if (!closed) {
          reconnectTimer = setTimeout(() => {
            void connect();
          }, 2500);
        }
      };
    } catch {
      onStatusChange?.(false);
    }
  };

  void connect();

  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    source?.close();
  };
}

export const coordinatorProfileService = {
  async getProfile(): Promise<CoordinatorProfile> {
    const data = await apiRequest<{ profile: CoordinatorProfile }>('/api/coordinator/profile');
    return data.profile;
  },

  async updateProfile(input: {
    fullName: string;
    badgeOrPhone: string;
    role: CoordinatorRole;
    assignedStationId: string | null;
  }): Promise<CoordinatorProfile> {
    const data = await apiRequest<{ profile: CoordinatorProfile }>('/api/coordinator/profile', {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    return data.profile;
  },
};

export const stationService = {
  async listStations(): Promise<Station[]> {
    const data = await apiRequest<{ stations: Station[] }>('/api/stations');
    return data.stations;
  },

  async updateStationControls(
    stationId: string,
    patch: {
      isOpen?: boolean;
      fuelStatus?: FuelStatus;
      maxQueueCapacity?: number;
      minutesPerCar?: number;
      coordinatorName?: string;
    },
  ): Promise<Station> {
    const data = await apiRequest<{ station: Station }>(
      `/api/stations/${encodeURIComponent(stationId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    );
    return data.station;
  },
};

export const queueService = {
  async listQueueTickets(stationId?: string): Promise<QueueTicket[]> {
    const query = stationId ? `?stationId=${encodeURIComponent(stationId)}` : '';
    const data = await apiRequest<{ tickets: QueueTicket[] }>(`/api/queue${query}`);
    return data.tickets;
  },

  async callNextDriver(
    stationId: string,
    coordinatorName: string,
  ): Promise<{ ticket: QueueTicket; station: Station | null }> {
    return await apiRequest<{ ticket: QueueTicket; station: Station | null }>(
      `/api/queue/${encodeURIComponent(stationId)}/call-next`,
      {
        method: 'POST',
        body: JSON.stringify({ coordinatorName }),
      },
    );
  },

  async performTicketAction(
    ticketId: string,
    action: 'CALL' | 'CHECK_IN' | 'START_REFUEL' | 'COMPLETE' | 'NO_SHOW',
    coordinatorName: string,
  ): Promise<{ ticket: QueueTicket; station: Station | null; refillLog?: RefillLog }> {
    return await apiRequest<{
      ticket: QueueTicket;
      station: Station | null;
      refillLog?: RefillLog;
    }>(`/api/queue/tickets/${encodeURIComponent(ticketId)}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, coordinatorName }),
    });
  },
};

export const refillAuditService = {
  async listRefillLogs(): Promise<RefillLog[]> {
    const data = await apiRequest<{ logs: RefillLog[] }>('/api/refills/logs');
    return data.logs;
  },

  async listDrivers(): Promise<Driver[]> {
    const data = await apiRequest<{ drivers: Driver[] }>('/api/drivers');
    return data.drivers;
  },

  async lookupDriver(query: string): Promise<{ drivers: Driver[]; logs: RefillLog[] }> {
    return await apiRequest<{ drivers: Driver[]; logs: RefillLog[] }>(
      `/api/drivers/lookup?q=${encodeURIComponent(query)}`,
    );
  },

  async overrideDailyLock(
    driverId: string,
    reason: string,
    coordinatorName: string,
  ): Promise<{ driver: Driver; overrideLog: RefillLog }> {
    return await apiRequest<{ driver: Driver; overrideLog: RefillLog }>(
      `/api/drivers/${encodeURIComponent(driverId)}/override`,
      {
        method: 'POST',
        body: JSON.stringify({ reason, coordinatorName }),
      },
    );
  },

  async listSyncEvents(): Promise<SyncEvent[]> {
    const data = await apiRequest<{ events: SyncEvent[] }>('/api/sync-events');
    return data.events;
  },
};
