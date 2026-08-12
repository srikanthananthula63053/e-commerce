import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/tokens';

// Like authenticate, but never rejects — cart/wishlist-adjacent routes need to work for
// both guests and logged-in users. Sets req.user when a valid token is present, otherwise
// silently proceeds as anonymous.
export function optionalAuthenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (header?.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length);
    try {
      const payload = verifyAccessToken(token);
      req.user = { id: payload.sub, role: payload.role };
    } catch {
      // Invalid/expired token on an optional-auth route — proceed as anonymous rather
      // than reject; the caller can still use the route as a guest.
    }
  }

  next();
}
