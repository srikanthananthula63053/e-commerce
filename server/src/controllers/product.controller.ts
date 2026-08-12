import type { Request, Response } from 'express';
import * as productService from '../services/product.service';
import { success } from '../utils/apiResponse';
import { parseOrThrow } from '../utils/parseOrThrow';
import { productQuerySchema } from '../validators/product.validators';

export async function list(req: Request, res: Response): Promise<void> {
  const query = parseOrThrow(productQuerySchema, req.query);
  const { products, meta } = await productService.listProducts(query);
  res.json(success({ products }, meta));
}

export async function getBySlug(req: Request, res: Response): Promise<void> {
  const product = await productService.getProductBySlug(req.params.slug);
  res.json(success({ product }));
}

export async function create(req: Request, res: Response): Promise<void> {
  const product = await productService.createProduct(req.body);
  res.status(201).json(success({ product }));
}

export async function update(req: Request, res: Response): Promise<void> {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.json(success({ product }));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await productService.deleteProduct(req.params.id);
  res.status(204).send();
}
