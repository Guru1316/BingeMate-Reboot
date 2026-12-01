import { Router } from 'express';
import * as listController from '../controllers/listController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  listCreateSchema,
  listIdSchema,
  listItemSchema,
  listSeriesSchema,
  listUpdateSchema,
  paginatedSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(paginatedSchema), listController.list);
router.post('/', validate(listCreateSchema), listController.create);
router.put('/:listId/items', validate(listItemSchema), listController.addItem);
router.delete('/:listId/items/:seriesId', validate(listSeriesSchema), listController.removeItem);
router.patch('/:listId', validate(listUpdateSchema), listController.update);
router.delete('/:listId', validate(listIdSchema), listController.remove);

export default router;
