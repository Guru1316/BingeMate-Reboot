import * as userService from '../services/userService.js';

export async function updateProfile(req, res) {
  return res.json({ data: await userService.updateProfile(req.userId, req.validated.body) });
}

export async function statistics(req, res) {
  return res.json({ data: await userService.getStatistics(req.userId) });
}

export async function exportData(req, res) {
  return res.json({ data: await userService.exportUserData(req.userId) });
}

export async function activity(req, res) {
  return res.json({ data: await userService.listActivity(req.userId, req.validated.query) });
}

export async function notifications(req, res) {
  return res.json({ data: await userService.listNotifications(req.userId, req.validated.query) });
}

export async function markNotificationRead(req, res) {
  return res.json({ data: await userService.markNotificationRead(req.userId, req.validated.params.notificationId) });
}

export async function deleteNotification(req, res) {
  return res.json({ data: await userService.deleteNotification(req.userId, req.validated.params.notificationId) });
}
