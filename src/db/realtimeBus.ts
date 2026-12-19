import { EventEmitter } from 'node:events';
import type { Response } from 'express';

export interface RealtimeBroadcastPayload {
  kind:
    | 'CONNECTED'
    | 'STATION_UPDATED'
    | 'TICKET_UPDATED'
    | 'DRIVER_UPDATED'
    | 'REFILL_LOGGED'
    | 'ISSUE_REPORTED'
    | 'SYNC_EVENT';
  stationId?: string;
  driverId?: string;
  userId?: string;
  ticketId?: string;
  timestamp: string;
}

class FawleshoRealtimeBus extends EventEmitter {
  private clients = new Set<Response>();

  addClient(res: Response): () => void {
    this.clients.add(res);
    const keepAlive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepAlive);
        this.clients.delete(res);
      }
    }, 20_000);

    return () => {
      clearInterval(keepAlive);
      this.clients.delete(res);
    };
  }

  publish(payload: Omit<RealtimeBroadcastPayload, 'timestamp'>): void {
    const event: RealtimeBroadcastPayload = {
      ...payload,
      timestamp: new Date().toISOString(),
    };
    this.emit('mutation', event);
    const serialized = `event: mutation\ndata: ${JSON.stringify(event)}\n\n`;
    for (const client of this.clients) {
      try {
        client.write(serialized);
      } catch {
        this.clients.delete(client);
      }
    }
  }

  get clientCount(): number {
    return this.clients.size;
  }
}

export const realtimeBus = new FawleshoRealtimeBus();
