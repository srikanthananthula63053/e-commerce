import type { Request, Response } from 'express';
import { isDatabaseConnected } from '../services/health.service';
import { AppError } from '../utils/AppError';
import { success } from '../utils/apiResponse';

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const dbConnected = await isDatabaseConnected();

  if (!dbConnected) {
    throw new AppError(503, 'DB_UNAVAILABLE', 'Database connection is unavailable');
  }

  res.json(
    success({
      status: 'ok',
      uptimeSeconds: Math.round(process.uptime()),
      db: 'connected',
    }),
  );
}
