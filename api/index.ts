import type { IncomingMessage, ServerResponse } from 'node:http';
import { createCoordinatorApp } from '../src/app.ts';

let appPromise: ReturnType<typeof createCoordinatorApp> | null = null;

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (!appPromise) {
    appPromise = createCoordinatorApp();
  }
  const app = await appPromise;
  return app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
}
