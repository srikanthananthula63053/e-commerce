import type { Request, Response } from 'express';
import * as categoryService from '../services/category.service';
import { success } from '../utils/apiResponse';

export async function list(_req: Request, res: Response): Promise<void> {
  const categories = await categoryService.listCategories();
  res.json(success({ categories }));
}

export async function getBySlug(req: Request, res: Response): Promise<void> {
  const category = await categoryService.getCategoryBySlug(req.params.slug);
  res.json(success({ category }));
}

export async function create(req: Request, res: Response): Promise<void> {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json(success({ category }));
}

export async function update(req: Request, res: Response): Promise<void> {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.json(success({ category }));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await categoryService.deleteCategory(req.params.id);
  res.status(204).send();
}
