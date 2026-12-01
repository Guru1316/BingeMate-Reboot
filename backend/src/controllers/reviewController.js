import * as reviewService from '../services/reviewService.js';

export async function list(req, res) {
  return res.json({ data: await reviewService.listReviews(req.userId, req.validated.query) });
}

export async function create(req, res) {
  return res.status(201).json({ data: await reviewService.createReview(req.userId, req.validated.body) });
}

export async function update(req, res) {
  return res.json({
    data: await reviewService.updateReview(req.userId, req.validated.params.reviewId, req.validated.body),
  });
}

export async function remove(req, res) {
  return res.json({ data: await reviewService.deleteReview(req.userId, req.validated.params.reviewId) });
}
