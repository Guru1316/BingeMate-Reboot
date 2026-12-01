import { Router } from 'express';
import * as reviewController from '../controllers/reviewController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  paginatedSchema,
  reviewCreateSchema,
  reviewIdSchema,
  reviewUpdateSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(paginatedSchema), reviewController.list);
router.post('/', validate(reviewCreateSchema), reviewController.create);
router.patch('/:reviewId', validate(reviewUpdateSchema), reviewController.update);
router.delete('/:reviewId', validate(reviewIdSchema), reviewController.remove);

export default router;
