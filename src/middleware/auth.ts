import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  name?: string;
  roleHint?: 'DRIVER' | 'COORDINATOR';
  authSource: 'firebase' | 'local';
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

const LOCAL_SECRET =
  process.env.FAWLESHO_SESSION_SECRET?.trim() ||
  crypto
    .createHash('sha256')
    .update(`fawlesho-hawassa-local-hub-${process.cwd()}`)
    .digest('hex');

export function issueLocalSessionToken(payload: {
  uid: string;
  email: string;
  name: string;
  roleHint: 'DRIVER' | 'COORDINATOR';
}): string {
  const data = {
    ...payload,
    iat: Date.now(),
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', LOCAL_SECRET).update(encoded).digest('base64url');
  return `local:${encoded}.${sig}`;
}

export function verifyLocalSessionToken(token: string): AuthenticatedUser | null {
  if (!token.startsWith('local:')) return null;
  const raw = token.slice('local:'.length);
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = raw.slice(0, dotIdx);
  const sig = raw.slice(dotIdx + 1);
  const expected = crypto.createHmac('sha256', LOCAL_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      uid?: string;
      email?: string;
      name?: string;
      roleHint?: 'DRIVER' | 'COORDINATOR';
      exp?: number;
    };
    if (!parsed.uid || (parsed.exp && parsed.exp < Date.now())) {
      return null;
    }
    return {
      uid: parsed.uid,
      email: parsed.email,
      name: parsed.name,
      roleHint: parsed.roleHint,
      authSource: 'local',
    };
  } catch {
    return null;
  }
}

export async function verifyBearerOrQueryToken(token: string): Promise<AuthenticatedUser | null> {
  const localUser = verifyLocalSessionToken(token);
  if (localUser) return localUser;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name,
      authSource: 'firebase',
    };
  } catch {
    return null;
  }
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : '';
  const token =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.split('Bearer ')[1]
      : queryToken;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const verified = await verifyBearerOrQueryToken(token);
  if (!verified) {
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }

  req.user = verified;
  next();
};
