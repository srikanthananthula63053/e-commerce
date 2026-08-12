import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary';
import { AppError } from '../utils/AppError';

export function uploadProductImage(buffer: Buffer): Promise<{ url: string }> {
  if (!isCloudinaryConfigured) {
    throw new AppError(
      503,
      'IMAGE_UPLOAD_NOT_CONFIGURED',
      'Image upload is not configured on this server. Set CLOUDINARY_CLOUD_NAME, ' +
        'CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET, or supply an image URL directly.',
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'pern-ecommerce/products' },
      (error, result) => {
        if (error || !result) {
          reject(new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Image upload failed'));
          return;
        }
        resolve({ url: result.secure_url });
      },
    );
    stream.end(buffer);
  });
}
