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
import { formatDiaryEntry } from './diaryService.js';
import { formatMediaEntry } from './libraryService.js';

const INITIAL_PAGE_SIZE = 100;

export async function getBootstrap(userId) {
  const user = await User.findById(userId).lean();
  if (!user) throw new AppError(401, 'ACCOUNT_NOT_FOUND', 'This account is no longer available.');

  const [
    trackerEntries,
    watchlistEntries,
    favoriteEntries,
    ratingEntries,
    diaryEntries,
    reviews,
    lists,
    follows,
    notifications,
    activity,
    trackerCount,
    completedCount,
    watchingCount,
    favoriteCount,
    ratingCount,
    watchlistCount,
    diaryCount,
    reviewCount,
    listCount,
  ] = await Promise.all([
    MediaEntry.find({ userId, inLibrary: true }).sort({ updatedAt: -1 }).limit(INITIAL_PAGE_SIZE).lean(),
    MediaEntry.find({ userId, inWatchlist: true }).sort({ updatedAt: -1 }).limit(INITIAL_PAGE_SIZE).select('seriesId').lean(),
    MediaEntry.find({ userId, isFavorite: true }).sort({ updatedAt: -1 }).limit(INITIAL_PAGE_SIZE).select('seriesId').lean(),
    MediaEntry.find({ userId, personalRating: { $gt: 0 } }).sort({ updatedAt: -1 }).limit(INITIAL_PAGE_SIZE)
      .select('seriesId title posterPath personalRating updatedAt').lean(),
    DiaryEntry.find({ userId }).sort({ loggedAt: -1, createdAt: -1 }).limit(INITIAL_PAGE_SIZE).lean(),
    Review.find({ userId }).sort({ createdAt: -1 }).limit(INITIAL_PAGE_SIZE).lean(),
    SeriesList.find({ userId }).sort({ updatedAt: -1 }).limit(INITIAL_PAGE_SIZE).lean(),
    Follow.find({ followerId: userId, status: 'accepted' }).sort({ createdAt: -1 }).limit(INITIAL_PAGE_SIZE).select('followeeId').lean(),
    Notification.find({ recipientId: userId }).sort({ createdAt: -1 }).limit(50).lean(),
    Activity.find({ userId }).sort({ createdAt: -1 }).limit(50).lean(),
    MediaEntry.countDocuments({ userId, inLibrary: true }),
    MediaEntry.countDocuments({ userId, inLibrary: true, status: 'Completed' }),
    MediaEntry.countDocuments({ userId, inLibrary: true, status: 'Watching' }),
    MediaEntry.countDocuments({ userId, isFavorite: true }),
    MediaEntry.countDocuments({ userId, personalRating: { $gt: 0 } }),
    MediaEntry.countDocuments({ userId, inWatchlist: true }),
    DiaryEntry.countDocuments({ userId }),
    Review.countDocuments({ userId }),
    SeriesList.countDocuments({ userId }),
  ]);

  const listIds = lists.map((list) => list._id);
  const listItems = listIds.length
    ? await ListItem.find({ userId, listId: { $in: listIds } }).sort({ createdAt: 1 }).limit(5000).lean()
    : [];
  const itemsByList = new Map();
  for (const item of listItems) {
    const key = String(item.listId);
    itemsByList.set(key, [...(itemsByList.get(key) || []), String(item.seriesId)]);
  }

  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    bio: user.bio,
    favoriteGenres: user.favoriteGenres,
    preferredLanguage: user.preferredLanguage,
    profileVisibility: user.profileVisibility,
    defaultTrackerView: user.defaultTrackerView,
    settings: user.settings,
    createdAt: user.createdAt,
    data: {
      tracker: trackerEntries.map(formatMediaEntry),
      diary: diaryEntries.map(formatDiaryEntry),
      watchlist: watchlistEntries.map((entry) => String(entry.seriesId)),
      favorites: favoriteEntries.map((entry) => String(entry.seriesId)),
      ratings: ratingEntries.map((entry) => ({
        seriesId: String(entry.seriesId),
        title: entry.title,
        posterPath: entry.posterPath,
        rating: entry.personalRating,
        updatedAt: entry.updatedAt,
      })),
      reviews: reviews.map((review) => ({
        id: String(review._id),
        seriesId: String(review.seriesId),
        title: review.title,
        text: review.text,
        spoilerWarning: review.spoilerWarning,
        createdAt: review.createdAt,
        likes: 0,
      })),
      lists: lists.map((list) => ({
        id: String(list._id),
        name: list.name,
        description: list.description,
        visibility: list.visibility,
        series: itemsByList.get(String(list._id)) || [],
        coverId: list.coverId ? String(list.coverId) : null,
      })),
      follows: follows.map((follow) => String(follow.followeeId)),
      notifications: notifications.map((item) => ({
        id: String(item._id),
        actorId: item.actorId ? String(item.actorId) : null,
        text: item.text,
        type: item.type,
        read: Boolean(item.readAt),
        createdAt: item.createdAt,
      })),
      activity: activity.map((item) => ({
        id: String(item._id),
        text: item.text,
        type: item.type,
        time: item.createdAt,
      })),
      stats: {
        trackerCount,
        completedCount,
        watchingCount,
        favoriteCount,
        ratingCount,
        watchlistCount,
        diaryCount,
        reviewCount,
        listCount,
      },
    },
  };
}
