import { Router } from 'express';
import * as socialController from '../controllers/socialController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { peopleSearchSchema, userIdSchema, usernameSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/people', validate(peopleSearchSchema), socialController.searchPeople);
router.get('/people/:username', validate(usernameSchema), socialController.profile);
router.patch('/follows/:userId/accept', validate(userIdSchema), socialController.acceptFollowRequest);
router.post('/follows/:userId', validate(userIdSchema), socialController.follow);
router.delete('/follows/:userId', validate(userIdSchema), socialController.unfollow);

export default router;
