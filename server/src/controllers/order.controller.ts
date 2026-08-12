import type { Request, Response } from 'express';
import * as orderService from '../services/order.service';
import { success } from '../utils/apiResponse';
import { parseOrThrow } from '../utils/parseOrThrow';
import { adminOrderQuerySchema } from '../validators/order.validators';

export async function checkout(req: Request, res: Response): Promise<void> {
  const order = await orderService.checkout(req.user!.id, req.cart!, req.body.addressId);
  res.status(201).json(success({ order }));
}

export async function list(req: Request, res: Response): Promise<void> {
  const page = Number(req.query.page ?? 1);
  const pageSize = Number(req.query.pageSize ?? 20);
  const { orders, meta } = await orderService.listOrders(req.user!.id, page, pageSize);
  res.json(success({ orders }, meta));
}

export async function getById(req: Request, res: Response): Promise<void> {
  const order = await orderService.getOrder(req.user!.id, req.params.id);
  res.json(success({ order }));
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const order = await orderService.cancelOrder(req.user!.id, req.params.id);
  res.json(success({ order }));
}

export async function listAdmin(req: Request, res: Response): Promise<void> {
  const query = parseOrThrow(adminOrderQuerySchema, req.query);
  const { orders, meta } = await orderService.listOrdersAdmin(
    { status: query.status, search: query.search },
    query.page,
    query.pageSize,
  );
  res.json(success({ orders }, meta));
}

export async function updateStatusAdmin(req: Request, res: Response): Promise<void> {
  const order = await orderService.updateOrderStatusAdmin(req.params.id, req.body.status);
  res.json(success({ order }));
}
