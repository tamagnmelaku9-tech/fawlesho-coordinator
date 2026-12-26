import crypto from 'node:crypto';
import express from 'express';
import { realtimeBus } from './db/realtimeBus.ts';
import {
  advanceDriverTicket,
  callNextWaitingDriver,
  ensureSeeded,
  getActiveStorageMode,
  getDriverBootstrap,
  getOrCreateCoordinatorUser,
  joinDriverQueue,
  listDriversOverview,
  listIssueReports,
  listQueueTickets,
  listRefillAuditLogs,
  listStations,
  listSyncEvents,
  lookupDriverByPlateOrPhone,
  overrideDriverDailyLock,
  reportStationIssue,
  saveDriverProfile,
  transitionQueueTicket,
  updateCoordinatorProfile,
  updateStationControls,
} from './db/repositories.ts';
import {
  issueLocalSessionToken,
  requireAuth,
  type AuthRequest,
} from './middleware/auth.ts';
import type { FuelType, IssueCategory, VehicleType } from './types/fawlesho.ts';

const VALID_FUEL_STATUSES = new Set(['AVAILABLE', 'LIMITED', 'OUT_OF_STOCK']);
const VALID_ROLES = new Set(['STATION_COORDINATOR', 'CITY_SUPERVISOR']);
const VALID_TICKET_ACTIONS = new Set([
  'CALL',
  'CHECK_IN',
  'START_REFUEL',
  'COMPLETE',
  'NO_SHOW',
]);
const VALID_DRIVER_ACTIONS = new Set([
  'CHECK_IN',
  'REFUELING',
  'COMPLETED',
  'CANCELLED',
]);
const VALID_FUEL_TYPES = new Set(['BENZINE', 'DIESEL']);
const VALID_VEHICLE_TYPES = new Set([
  'SEDAN',
  'BAJAJ',
  'MINIBUS',
  'SUV_PICKUP',
  'TRUCK',
  'MOTORCYCLE',
]);
const VALID_ISSUE_CATEGORIES = new Set([
  'ROAD_BLOCKED',
  'PUMP_DOWN',
  'FUEL_EMPTY',
  'QUEUE_MISMATCH',
  'OTHER',
]);

export async function createCoordinatorApp(): Promise<express.Express> {
  try {
    await ensureSeeded();
  } catch (err) {
    console.error('Initial seed check failed:', err);
  }

  const app = express();
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'fawlesho-coordinator-portal',
      storageMode: getActiveStorageMode(),
      realtimeClients: realtimeBus.clientCount,
    });
  });

  app.post('/api/auth/local-session', async (req, res) => {
    try {
      const { roleHint, name, phoneNumber, email } = req.body ?? {};
      const role: 'DRIVER' | 'COORDINATOR' =
        roleHint === 'DRIVER' ? 'DRIVER' : 'COORDINATOR';

      const cleanName =
        typeof name === 'string' && name.trim().length >= 2
          ? name.trim().slice(0, 60)
          : role === 'DRIVER'
            ? 'Hawassa Driver'
            : 'Hawassa Coordinator';

      const cleanPhone =
        typeof phoneNumber === 'string' && phoneNumber.trim()
          ? phoneNumber.trim().replace(/\s+/g, '')
          : '';

      const cleanEmail =
        typeof email === 'string' && email.trim()
          ? email.trim().toLowerCase()
          : role === 'DRIVER'
            ? `${cleanPhone || 'driver'}@driver.fawlesho.local`
            : `coordinator@fawlesho.local`;

      const identitySeed =
        role === 'DRIVER'
          ? `drv-lan-${cleanPhone || cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}`
          : `coord-lan-${cleanEmail}`;

      const uid =
        identitySeed.length > 10
          ? identitySeed.slice(0, 48)
          : `lan-${crypto.randomUUID().slice(0, 12)}`;

      const token = issueLocalSessionToken({
        uid,
        email: cleanEmail,
        name: cleanName,
        roleHint: role,
      });

      res.json({
        token,
        user: {
          uid,
          email: cleanEmail,
          displayName: cleanName,
          roleHint: role,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create local session';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/realtime/stream', requireAuth, (req: AuthRequest, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const hello = {
      kind: 'CONNECTED',
      storageMode: getActiveStorageMode(),
      timestamp: new Date().toISOString(),
    };
    res.write(`event: connected\ndata: ${JSON.stringify(hello)}\n\n`);

    const detach = realtimeBus.addClient(res);
    req.on('close', () => {
      detach();
    });
  });

  app.get('/api/coordinator/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || 'coordinator@fawlesho.et';
      if (!uid) {
        return res.status(401).json({ error: 'Invalid coordinator session' });
      }
      const user = await getOrCreateCoordinatorUser(uid, email, req.user?.name);
      res.json({ profile: user });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load profile';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/coordinator/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) {
        return res.status(401).json({ error: 'Invalid coordinator session' });
      }
      const { fullName, badgeOrPhone, role, assignedStationId } = req.body ?? {};
      if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 80) {
        return res.status(400).json({ error: 'Coordinator name must be between 2 and 80 characters.' });
      }
      if (typeof badgeOrPhone !== 'string' || badgeOrPhone.trim().length > 40) {
        return res.status(400).json({ error: 'Phone or ID badge must be 40 characters or fewer.' });
      }
      if (typeof role !== 'string' || !VALID_ROLES.has(role)) {
        return res.status(400).json({ error: 'Invalid coordinator role.' });
      }
      if (
        role === 'STATION_COORDINATOR' &&
        (typeof assignedStationId !== 'string' || !assignedStationId.startsWith('station-'))
      ) {
        return res.status(400).json({ error: 'Please select a valid assigned Hawassa station.' });
      }

      const email = req.user?.email || 'coordinator@fawlesho.et';
      await getOrCreateCoordinatorUser(uid, email, fullName.trim());

      const updated = await updateCoordinatorProfile(uid, {
        fullName: fullName.trim(),
        badgeOrPhone: badgeOrPhone.trim(),
        role: role as 'STATION_COORDINATOR' | 'CITY_SUPERVISOR',
        assignedStationId: role === 'CITY_SUPERVISOR' ? null : assignedStationId,
      });

      res.json({ profile: updated });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/stations', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const data = await listStations();
      res.json({ stations: data });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load stations';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/stations/:stationId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const stationId = String(req.params.stationId);
      const {
        isOpen,
        fuelStatus,
        maxQueueCapacity,
        minutesPerCar,
        coordinatorName,
        coordinatorNote,
      } = req.body ?? {};

      const patch: {
        isOpen?: boolean;
        fuelStatus?: 'AVAILABLE' | 'LIMITED' | 'OUT_OF_STOCK';
        maxQueueCapacity?: number;
        minutesPerCar?: number;
        coordinatorNote?: string | null;
      } = {};

      if (typeof isOpen === 'boolean') {
        patch.isOpen = isOpen;
      }
      if (fuelStatus !== undefined) {
        if (typeof fuelStatus !== 'string' || !VALID_FUEL_STATUSES.has(fuelStatus)) {
          return res.status(400).json({ error: 'Invalid fuel status value.' });
        }
        patch.fuelStatus = fuelStatus as 'AVAILABLE' | 'LIMITED' | 'OUT_OF_STOCK';
      }
      if (maxQueueCapacity !== undefined) {
        const cap = Number(maxQueueCapacity);
        if (!Number.isInteger(cap) || cap < 5 || cap > 200) {
          return res.status(400).json({ error: 'Max queue capacity must be an integer between 5 and 200.' });
        }
        patch.maxQueueCapacity = cap;
      }
      if (minutesPerCar !== undefined) {
        const mins = Number(minutesPerCar);
        if (!Number.isInteger(mins) || mins < 1 || mins > 30) {
          return res.status(400).json({ error: 'Minutes per car must be an integer between 1 and 30.' });
        }
        patch.minutesPerCar = mins;
      }
      if (coordinatorNote !== undefined) {
        patch.coordinatorNote =
          typeof coordinatorNote === 'string' && coordinatorNote.trim()
            ? coordinatorNote.trim().slice(0, 200)
            : null;
      }

      const actorName =
        typeof coordinatorName === 'string' && coordinatorName.trim()
          ? coordinatorName.trim()
          : req.user?.name || req.user?.email || 'Coordinator';

      const updated = await updateStationControls(stationId, patch, actorName);
      if (!updated) {
        return res.status(404).json({ error: 'Station not found.' });
      }
      res.json({ station: updated });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update station';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/queue', requireAuth, async (req: AuthRequest, res) => {
    try {
      const stationId =
        typeof req.query.stationId === 'string' && req.query.stationId.trim()
          ? req.query.stationId.trim()
          : undefined;
      const tickets = await listQueueTickets(stationId);
      res.json({ tickets });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load queue';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/queue/:stationId/call-next', requireAuth, async (req: AuthRequest, res) => {
    try {
      const stationId = String(req.params.stationId);
      const actorName =
        typeof req.body?.coordinatorName === 'string' && req.body.coordinatorName.trim()
          ? req.body.coordinatorName.trim()
          : req.user?.name || req.user?.email || 'Coordinator';

      const result = await callNextWaitingDriver(stationId, actorName);
      if ('error' in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to call next driver';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/queue/tickets/:ticketId/action', requireAuth, async (req: AuthRequest, res) => {
    try {
      const ticketId = String(req.params.ticketId);
      const { action, coordinatorName } = req.body ?? {};
      if (typeof action !== 'string' || !VALID_TICKET_ACTIONS.has(action)) {
        return res.status(400).json({ error: 'Invalid queue ticket action.' });
      }
      const actorName =
        typeof coordinatorName === 'string' && coordinatorName.trim()
          ? coordinatorName.trim()
          : req.user?.name || req.user?.email || 'Coordinator';

      const result = await transitionQueueTicket(
        ticketId,
        action as 'CALL' | 'CHECK_IN' | 'START_REFUEL' | 'COMPLETE' | 'NO_SHOW',
        actorName,
      );
      if ('error' in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update ticket';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/refills/logs', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const logs = await listRefillAuditLogs();
      res.json({ logs });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load refill logs';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/drivers', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const list = await listDriversOverview();
      res.json({ drivers: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load drivers';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/drivers/lookup', requireAuth, async (req: AuthRequest, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      if (q.length > 60) {
        return res.status(400).json({ error: 'Search query too long.' });
      }
      const result = await lookupDriverByPlateOrPhone(q);
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to search drivers';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/drivers/:driverId/override', requireAuth, async (req: AuthRequest, res) => {
    try {
      const driverId = String(req.params.driverId);
      const { reason, coordinatorName } = req.body ?? {};
      if (typeof reason !== 'string' || reason.trim().length < 5 || reason.trim().length > 240) {
        return res
          .status(400)
          .json({ error: 'Emergency override reason must be between 5 and 240 characters.' });
      }
      const actorName =
        typeof coordinatorName === 'string' && coordinatorName.trim()
          ? coordinatorName.trim()
          : req.user?.name || req.user?.email || 'Coordinator';

      const result = await overrideDriverDailyLock(driverId, reason, actorName);
      if ('error' in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to override daily lock';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/sync-events', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const events = await listSyncEvents();
      res.json({ events });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load sync events';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/issues', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const reports = await listIssueReports();
      res.json({ reports });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load issue reports';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/driver/bootstrap', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Driver authentication required.' });
      const data = await getDriverBootstrap(uid, req.user?.name || 'Hawassa Driver');
      res.json(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to sync driver state';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/driver/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Driver authentication required.' });

      const { fullName, phoneNumber, plateNumber, vehicleType } = req.body ?? {};
      if (typeof fullName !== 'string' || fullName.trim().length < 2 || fullName.trim().length > 60) {
        return res.status(400).json({ error: 'Driver name must be 2–60 characters.' });
      }
      if (typeof phoneNumber !== 'string' || !phoneNumber.trim().startsWith('+251') || phoneNumber.trim().length < 11) {
        return res.status(400).json({ error: 'Enter a valid Ethiopian phone number (+251...).' });
      }
      if (typeof plateNumber !== 'string' || plateNumber.trim().length < 3 || plateNumber.trim().length > 20) {
        return res.status(400).json({ error: 'Enter a valid vehicle plate number.' });
      }
      if (typeof vehicleType !== 'string' || !VALID_VEHICLE_TYPES.has(vehicleType)) {
        return res.status(400).json({ error: 'Invalid vehicle category.' });
      }

      const driver = await saveDriverProfile(uid, {
        fullName,
        phoneNumber,
        plateNumber,
        vehicleType: vehicleType as VehicleType,
      });
      res.json({ driver });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save driver profile';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/driver/queue/join', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Driver authentication required.' });
      const { stationId, fuelType } = req.body ?? {};
      if (typeof stationId !== 'string' || !stationId.trim()) {
        return res.status(400).json({ error: 'Station ID is required.' });
      }
      const chosenFuel =
        typeof fuelType === 'string' && VALID_FUEL_TYPES.has(fuelType)
          ? (fuelType as FuelType)
          : 'BENZINE';

      const result = await joinDriverQueue(uid, stationId.trim(), chosenFuel);
      if ('error' in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not join virtual queue';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/driver/tickets/:ticketId/advance', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Driver authentication required.' });
      const ticketId = String(req.params.ticketId);
      const { status } = req.body ?? {};
      if (typeof status !== 'string' || !VALID_DRIVER_ACTIONS.has(status)) {
        return res.status(400).json({ error: 'Invalid driver ticket status transition.' });
      }

      const result = await advanceDriverTicket(
        uid,
        ticketId,
        status as 'CHECKED_IN' | 'REFUELING' | 'COMPLETED' | 'CANCELLED',
      );
      if ('error' in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update pass status';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/driver/issues', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      if (!uid) return res.status(401).json({ error: 'Driver authentication required.' });
      const { stationId, category, notes } = req.body ?? {};
      if (typeof stationId !== 'string' || !stationId.trim()) {
        return res.status(400).json({ error: 'Station ID is required.' });
      }
      if (typeof category !== 'string' || !VALID_ISSUE_CATEGORIES.has(category)) {
        return res.status(400).json({ error: 'Invalid issue category.' });
      }
      if (typeof notes !== 'string') {
        return res.status(400).json({ error: 'Notes are required.' });
      }

      const result = await reportStationIssue(
        uid,
        stationId.trim(),
        category as IssueCategory,
        notes,
      );
      if ('error' in result) {
        return res.status(result.statusCode ?? 400).json({ error: result.error });
      }
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to report issue';
      res.status(500).json({ error: message });
    }
  });

  return app;
}
