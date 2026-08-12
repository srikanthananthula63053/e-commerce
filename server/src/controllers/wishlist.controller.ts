import type { Request, Response } from 'express';
import * as wishlistService from '../services/wishlist.service';
import { success } from '../utils/apiResponse';

export async function list(req: Request, res: Response): Promise<void> {
  const wishlist = await wishlistService.listWishlist(req.user!.id);
  res.json(success({ wishlist }));
}

export async function add(req: Request, res: Response): Promise<void> {
  const item = await wishlistService.addToWishlist(req.user!.id, req.params.productId);
  res.status(201).json(success({ item }));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await wishlistService.removeFromWishlist(req.user!.id, req.params.productId);
  res.status(204).send();
}
