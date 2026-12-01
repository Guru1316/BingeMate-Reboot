import { Activity } from '../models/Activity.js';
import { DiaryEntry } from '../models/DiaryEntry.js';
import { Follow } from '../models/Follow.js';
import { ListItem } from '../models/ListItem.js';
import { MediaEntry } from '../models/MediaEntry.js';
import { Notification } from '../models/Notification.js';
import { Review } from '../models/Review.js';
import { SeriesList } from '../models/SeriesList.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, paginatedResponse } from '../utils/pagination.js';

export async function updateProfile(userId, input) {
  const changes = { ...input };
  if (changes.displayName) {
    changes.displayNameNormalized = changes.displayName.toLowerCase();
  }
  if (changes.settings) {
    for (const [key, value] of Object.entries(changes.settings)) {
      changes[`settings.${key}`] = value;
    }
    delete changes.settings;
  }
  const user = await User.findByIdAndUpdate(userId, { $set: changes }, { new: true, runValidators: true });
  if (!user) throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'This account is no longer available.');
  return user.toJSON();
}

export async function getStatistics(userId) {
  const [tracked, completed, watching, diaryEntries, reviews, favorites, ratings, watchlist, lists] = await Promise.all([
    MediaEntry.countDocuments({ userId, inLibrary: true }),
    MediaEntry.countDocuments({ userId, inLibrary: true, status: 'Completed' }),
    MediaEntry.countDocuments({ userId, inLibrary: true, status: 'Watching' }),
    DiaryEntry.countDocuments({ userId }),
    Review.countDocuments({ userId }),
    MediaEntry.countDocuments({ userId, isFavorite: true }),
    MediaEntry.countDocuments({ userId, personalRating: { $gt: 0 } }),
    MediaEntry.countDocuments({ userId, inWatchlist: true }),
    SeriesList.countDocuments({ userId }),
  ]);
  return { tracked, completed, watching, diaryEntries, reviews, favorites, ratings, watchlist, lists };
}

export async function exportUserData(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new AppError(404, 'ACCOUNT_NOT_FOUND', 'This account is no longer available.');
  const [library, diary, reviews, lists, follows, notifications, activity] = await Promise.all([
    MediaEntry.find({ userId }).lean(),
    DiaryEntry.find({ userId }).sort({ loggedAt: -1 }).lean(),
    Review.find({ userId }).sort({ createdAt: -1 }).lean(),
    SeriesList.find({ userId }).lean(),
    Follow.find({ followerId: userId }).lean(),
    Notification.find({ recipientId: userId }).lean(),
    Activity.find({ userId }).sort({ createdAt: -1 }).lean(),
  ]);
  const listItems = lists.length ? await ListItem.find({ userId, listId: { $in: lists.map((list) => list._id) } }).lean() : [];

  return {
    profile: {
      username: user.username,
      displayName: user.displayName,
      avatar: user.avatar,
      bio: user.bio,
      favoriteGenres: user.favoriteGenres,
      preferredLanguage: user.preferredLanguage,
      profileVisibility: user.profileVisibility,
      settings: user.settings,
    },
    library,
    diary,
    reviews,
    lists,
    listItems,
    follows,
    notifications,
    activity,
  };
}

export async function listActivity(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const following = await Follow.find({ followerId: userId, status: 'accepted' }).select('followeeId').lean();
  const followedIds = following.map((follow) => follow.followeeId);
  const filter = { $or: [{ userId }, { userId: { $in: followedIds }, visibility: 'public' }] };
  const [items, total] = await Promise.all([
    Activity.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Activity.countDocuments(filter),
  ]);
  return paginatedResponse(items.map((item) => ({
    id: String(item._id),
    actorId: item.actorId ? String(item.actorId) : null,
    text: item.text,
    type: item.type,
    time: item.createdAt,
  })), total, page, limit);
}

export async function listNotifications(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { recipientId: userId };
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
  ]);
  return paginatedResponse(items.map((item) => ({
    id: String(item._id),
    text: item.text,
    type: item.type,
    read: Boolean(item.readAt),
    createdAt: item.createdAt,
  })), total, page, limit);
}

export async function markNotificationRead(userId, notificationId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipientId: userId },
    { $set: { readAt: new Date() } },
    { new: true },
  );
  if (!notification) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'That notification was not found.');
  return { id: String(notification._id), read: true };
}

export async function deleteNotification(userId, notificationId) {
  const result = await Notification.deleteOne({ _id: notificationId, recipientId: userId });
  if (!result.deletedCount) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'That notification was not found.');
  return { deleted: true };
}
