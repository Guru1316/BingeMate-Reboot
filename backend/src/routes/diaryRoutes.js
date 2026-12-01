import { Router } from 'express';
import * as diaryController from '../controllers/diaryController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import {
  diaryCreateSchema,
  diaryListSchema,
  diaryUpdateSchema,
  entryIdSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/', validate(diaryListSchema), diaryController.list);
router.post('/', validate(diaryCreateSchema), diaryController.create);
router.patch('/:entryId', validate(diaryUpdateSchema), diaryController.update);
router.delete('/:entryId', validate(entryIdSchema), diaryController.remove);

export default router;
