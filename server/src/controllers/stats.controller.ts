import type { Request, Response } from 'express';
import * as statsService from '../services/stats.service';
import { success } from '../utils/apiResponse';

export async function summary(_req: Request, res: Response): Promise<void> {
  const stats = await statsService.getSummary();
  res.json(success(stats));
}
