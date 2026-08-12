import type { Request, Response } from 'express';
import * as cartService from '../services/cart.service';
import { success } from '../utils/apiResponse';
import { CART_COOKIE_NAME, CART_COOKIE_PATH } from '../config/constants';

export async function getCart(req: Request, res: Response): Promise<void> {
  const cart = await cartService.hydrateCart(req.cart!);
  res.json(success({ cart }));
}

export async function addItem(req: Request, res: Response): Promise<void> {
  const { productId, variantId, quantity } = req.body;
  const cart = await cartService.addItem(req.cart!, productId, variantId, quantity);
  res.status(201).json(success({ cart }));
}

export async function updateItem(req: Request, res: Response): Promise<void> {
  const cart = await cartService.updateItemQuantity(req.cart!, req.params.id, req.body.quantity);
  res.json(success({ cart }));
}

export async function removeItem(req: Request, res: Response): Promise<void> {
  const cart = await cartService.removeItem(req.cart!, req.params.id);
  res.json(success({ cart }));
}

export async function clearCart(req: Request, res: Response): Promise<void> {
  const cart = await cartService.clearCart(req.cart!);
  res.json(success({ cart }));
}

// Mounted behind authenticate + resolveCart, so req.user and req.cart (the user's cart,
// created if needed) are always set here.
export async function mergeCart(req: Request, res: Response): Promise<void> {
  const guestToken = req.cookies?.[CART_COOKIE_NAME];

  if (!guestToken) {
    // Nothing to merge — just return the user's current cart.
    const cart = await cartService.hydrateCart(req.cart!);
    res.json(success({ cart }));
    return;
  }

  const cart = await cartService.mergeGuestCartIntoUser(guestToken, req.user!.id);
  res.clearCookie(CART_COOKIE_NAME, { path: CART_COOKIE_PATH });
  res.json(success({ cart }));
}
