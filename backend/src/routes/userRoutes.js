import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { notificationIdSchema, paginatedSchema, profileUpdateSchema } from '../validators/schemas.js';

const router = Router();

router.use(authenticate);
router.get('/me/export', userController.exportData);
router.get('/me/statistics', userController.statistics);
router.get('/me/activity', validate(paginatedSchema), userController.activity);
router.get('/me/notifications', validate(paginatedSchema), userController.notifications);
router.patch('/me/notifications/:notificationId/read', validate(notificationIdSchema), userController.markNotificationRead);
router.delete('/me/notifications/:notificationId', validate(notificationIdSchema), userController.deleteNotification);
router.patch('/me', validate(profileUpdateSchema), userController.updateProfile);

export default router;
