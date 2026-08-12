import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { ACCESS_TOKEN_TTL } from '../config/constants';
import type { Role } from '../generated/prisma/enums';

export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TOKEN_TTL });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

// Refresh and password-reset tokens are opaque random strings, not JWTs — we always
// check them against a hashed record in the DB anyway, so a verifiable-offline JWT
// would add complexity without adding security.
export function generateOpaqueToken(): string {
  return crypto.randomBytes(48).toString('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
