import { Router } from 'express';
import * as libraryController from '../controllers/libraryController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  libraryCreateSchema,
  libraryUpdateSchema,
  paginatedSchema,
  ratingSetSchema,
  seriesIdSchema,
  toggleMediaSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(paginatedSchema), libraryController.list);
router.post('/', validate(libraryCreateSchema), libraryController.create);
router.put('/:seriesId/favorite', validate(toggleMediaSchema), libraryController.setFavorite);
router.delete('/:seriesId/favorite', validate(seriesIdSchema), libraryController.unsetFavorite);
router.put('/:seriesId/watchlist', validate(toggleMediaSchema), libraryController.setWatchlist);
router.delete('/:seriesId/watchlist', validate(seriesIdSchema), libraryController.unsetWatchlist);
router.put('/:seriesId/rating', validate(ratingSetSchema), libraryController.setRating);
router.delete('/:seriesId/rating', validate(seriesIdSchema), libraryController.clearRating);
router.patch('/:seriesId', validate(libraryUpdateSchema), libraryController.update);
router.delete('/:seriesId', validate(seriesIdSchema), libraryController.remove);

export default router;
