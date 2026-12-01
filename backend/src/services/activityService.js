import { Activity } from '../models/Activity.js';

export async function recordActivity(userId, type, text, seriesId = null, session = undefined) {
  const [activity] = await Activity.create([{
    userId,
    type,
    text,
    seriesId,
  }], session ? { session } : undefined);
  return activity;
}
