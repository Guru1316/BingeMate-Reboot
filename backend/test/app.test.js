import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import { validate } from '../src/middleware/validate.js';
import {
  diaryCreateSchema,
  diaryListSchema,
  paginatedSchema,
  ratingSetSchema,
  reviewCreateSchema,
} from '../src/validators/schemas.js';

test('health endpoint reports disconnected database without leaking configuration', async () => {
  const response = await request(app).get('/api/v1/health');

  assert.equal(response.status, 503);
  assert.deepEqual(response.body.data, { status: 'starting', database: 'disconnected' });
  assert.equal(JSON.stringify(response.body).includes('MONGODB_URI'), false);
});

test('API returns a structured not-found response', async () => {
  const response = await request(app).get('/api/v1/not-a-route');

  assert.equal(response.status, 404);
  assert.equal(response.body.error.code, 'NOT_FOUND');
});

test('protected feature routes require an authenticated session', async () => {
  const response = await request(app).get('/api/v1/library');

  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'UNAUTHENTICATED');
});

test('signup validates input before accessing MongoDB', async () => {
  const response = await request(app)
    .post('/api/v1/auth/signup')
    .send({ username: 'x', displayName: 'Test', password: 'short' });

  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'VALIDATION_ERROR');
});

test('mutating API requests reject untrusted browser origins', async () => {
  const response = await request(app)
    .post('/api/v1/auth/login')
    .set('Origin', 'https://untrusted.example')
    .send({ username: 'tester', password: 'not-a-real-password' });

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, 'ORIGIN_NOT_ALLOWED');
});

test('validation accepts routes that have no request body', () => {
  const req = { body: undefined, params: {}, query: {} };
  const res = {
    status(status) {
      this.statusCode = status;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    },
  };
  let continued = false;

  validate(paginatedSchema)(req, res, () => {
    continued = true;
  });

  assert.equal(continued, true);
  assert.deepEqual(req.validated.body, {});
  assert.equal(req.validated.query.page, 1);
});

test('diary entries validate watched dates and rewatch state', () => {
  const parsed = diaryCreateSchema.safeParse({
    body: {
      seriesId: 123,
      title: 'Example series',
      seasonNumber: 1,
      episodeNumber: 2,
      loggedAt: '2026-12-01T12:00:00.000Z',
      rewatch: true,
    },
    params: {},
    query: {},
  });

  assert.equal(parsed.success, true);
  assert.equal(parsed.data.body.rewatch, true);
  assert.equal(parsed.data.body.loggedAt.toISOString(), '2026-12-01T12:00:00.000Z');
});

test('rating and spoiler-review payloads are independent', () => {
  const review = reviewCreateSchema.safeParse({
    body: { seriesId: 123, title: 'Example series', text: 'A written review.', spoilerWarning: true },
    params: {},
    query: {},
  });
  const rating = ratingSetSchema.safeParse({
    body: { title: 'Example series', rating: 4 },
    params: { seriesId: '123' },
    query: {},
  });
  const invalidRating = ratingSetSchema.safeParse({
    body: { title: 'Example series', rating: 4.2 },
    params: { seriesId: '123' },
    query: {},
  });
  const filteredDiary = diaryListSchema.safeParse({
    body: {},
    params: {},
    query: { seriesId: '123', seasonNumber: '1' },
  });

  assert.equal(review.success, true);
  assert.equal('rating' in review.data.body, false);
  assert.equal(rating.success, true);
  assert.equal(rating.data.params.seriesId, 123);
  assert.equal(invalidRating.success, false);
  assert.equal(filteredDiary.success, true);
  assert.equal(filteredDiary.data.query.seasonNumber, 1);
});
