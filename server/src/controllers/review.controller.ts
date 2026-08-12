import type { Request, Response } from 'express';
import * as reviewService from '../services/review.service';
import { success } from '../utils/apiResponse';

export async function list(req: Request, res: Response): Promise<void> {
  const reviews = await reviewService.listReviews(req.params.productId);
  res.json(success({ reviews }));
}

export async function create(req: Request, res: Response): Promise<void> {
  const review = await reviewService.createReview(req.params.productId, req.user!.id, req.body);
  res.status(201).json(success({ review }));
}
