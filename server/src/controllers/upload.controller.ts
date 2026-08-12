import type { Request, Response } from 'express';
import * as imageUploadService from '../services/imageUpload.service';
import { AppError } from '../utils/AppError';
import { success } from '../utils/apiResponse';

export async function uploadProductImage(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new AppError(400, 'NO_FILE_PROVIDED', 'No image file was provided');
  }
  const result = await imageUploadService.uploadProductImage(req.file.buffer);
  res.status(201).json(success(result));
}
