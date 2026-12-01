import { Review } from '../models/Review.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, paginatedResponse } from '../utils/pagination.js';

function formatReview(review) {
  return {
    id: String(review._id),
    seriesId: String(review.seriesId),
    title: review.title,
    text: review.text,
    spoilerWarning: review.spoilerWarning,
    createdAt: review.createdAt,
    likes: 0,
  };
}

export async function listReviews(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { userId };
  const [reviews, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Review.countDocuments(filter),
  ]);
  return paginatedResponse(reviews.map(formatReview), total, page, limit);
}

export async function createReview(userId, input) {
  return formatReview(await Review.create({ ...input, userId }));
}

export async function updateReview(userId, reviewId, changes) {
  const review = await Review.findOneAndUpdate(
    { _id: reviewId, userId },
    { $set: changes },
    { new: true, runValidators: true },
  );
  if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'That review was not found.');
  return formatReview(review);
}

export async function deleteReview(userId, reviewId) {
  const review = await Review.findOneAndDelete({ _id: reviewId, userId });
  if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'That review was not found.');
  return { deleted: true };
}
