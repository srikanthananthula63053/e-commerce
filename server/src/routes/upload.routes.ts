import { Router } from 'express';
import * as uploadController from '../controllers/upload.controller';
import { authenticate } from '../middlewares/authenticate';
import { authorize } from '../middlewares/authorize';
import { uploadImage } from '../middlewares/upload';
import { Role } from '../generated/prisma/enums';

export const uploadRouter = Router();

/**
 * @openapi
 * /uploads/product-image:
 *   post:
 *     summary: Upload a product image to Cloudinary (admin only)
 *     tags: [Uploads]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: "Uploaded — returns { url }" }
 *       400: { description: Missing file or invalid type/size }
 *       503: { description: Image upload is not configured on this server }
 */
uploadRouter.post(
  '/uploads/product-image',
  authenticate,
  authorize(Role.ADMIN),
  uploadImage,
  uploadController.uploadProductImage,
);
