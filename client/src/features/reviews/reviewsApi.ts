import { api } from '../../lib/axios';

export interface ReviewDTO {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  user: { id: string; name: string };
}

export async function listReviews(productId: string): Promise<ReviewDTO[]> {
  const res = await api.get<{ success: true; data: { reviews: ReviewDTO[] } }>(
    `/products/${productId}/reviews`,
  );
  return res.data.data.reviews;
}

export async function createReview(
  productId: string,
  input: { rating: number; comment?: string },
): Promise<ReviewDTO> {
  const res = await api.post<{ success: true; data: { review: ReviewDTO } }>(
    `/products/${productId}/reviews`,
    input,
  );
  return res.data.data.review;
}
