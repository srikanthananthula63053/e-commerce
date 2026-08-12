import type { NextFunction, Request, Response } from 'express';
import * as cartRepository from '../repositories/cart.repository';
import { generateOpaqueToken } from '../utils/tokens';
import { env } from '../config/env';
import { CART_COOKIE_NAME, CART_COOKIE_PATH, GUEST_CART_TTL_MS } from '../config/constants';

const guestCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: CART_COOKIE_PATH,
  maxAge: GUEST_CART_TTL_MS,
};

// Must run after optionalAuthenticate — relies on req.user being set (or not) to decide
// between a user cart and a guest cart. Attaches the resolved cart as req.cart.
export async function resolveCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (req.user) {
    let cart = await cartRepository.findByUserId(req.user.id);
    if (!cart) {
      cart = await cartRepository.createForUser(req.user.id);
    }
    req.cart = cart;
    next();
    return;
  }

  const existingToken = req.cookies?.[CART_COOKIE_NAME] as string | undefined;
  let cart = existingToken ? await cartRepository.findByGuestToken(existingToken) : null;

  if (!cart) {
    const guestToken = generateOpaqueToken();
    cart = await cartRepository.createGuest(guestToken);
    res.cookie(CART_COOKIE_NAME, guestToken, guestCookieOptions);
  } else {
    // Sliding expiration: keep an active guest cart's cookie alive.
    res.cookie(CART_COOKIE_NAME, existingToken!, guestCookieOptions);
  }

  req.cart = cart;
  next();
}
