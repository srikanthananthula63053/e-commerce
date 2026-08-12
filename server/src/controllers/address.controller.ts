import type { Request, Response } from 'express';
import * as addressService from '../services/address.service';
import { success } from '../utils/apiResponse';

export async function list(req: Request, res: Response): Promise<void> {
  const addresses = await addressService.listAddresses(req.user!.id);
  res.json(success({ addresses }));
}

export async function create(req: Request, res: Response): Promise<void> {
  const address = await addressService.createAddress(req.user!.id, req.body);
  res.status(201).json(success({ address }));
}

export async function update(req: Request, res: Response): Promise<void> {
  const address = await addressService.updateAddress(req.user!.id, req.params.id, req.body);
  res.json(success({ address }));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await addressService.deleteAddress(req.user!.id, req.params.id);
  res.status(204).send();
}
