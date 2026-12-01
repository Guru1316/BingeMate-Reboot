import { MediaEntry } from '../models/MediaEntry.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, paginatedResponse } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';

export async function listLibrary(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { userId, inLibrary: true };
  const [entries, total] = await Promise.all([
    MediaEntry.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    MediaEntry.countDocuments(filter),
  ]);
  return paginatedResponse(entries.map(formatMediaEntry), total, page, limit);
}

export async function addToLibrary(userId, input) {
  const entry = await MediaEntry.findOneAndUpdate(
    { userId, seriesId: input.seriesId },
    {
      $set: {
        title: input.title,
        posterPath: input.posterPath || '',
        inLibrary: true,
        status: input.status || 'Plan to Watch',
      },
      $setOnInsert: { currentSeason: 1, currentEpisode: 0, watched: 0, personalRating: 0 },
    },
    { upsert: true, new: true, runValidators: true },
  );
  await recordActivity(userId, 'library.added', `Added ${entry.title} to the library`, entry.seriesId);
  return formatMediaEntry(entry);
}

export async function updateLibraryEntry(userId, seriesId, changes) {
  const entry = await MediaEntry.findOneAndUpdate(
    { userId, seriesId, inLibrary: true },
    { $set: changes },
    { new: true, runValidators: true },
  );
  if (!entry) throw new AppError(404, 'LIBRARY_ENTRY_NOT_FOUND', 'That series is not in your library.');
  return formatMediaEntry(entry);
}

export async function setPersonalRating(userId, seriesId, input) {
  const entry = await MediaEntry.findOneAndUpdate(
    { userId, seriesId },
    {
      $set: {
        title: input.title,
        posterPath: input.posterPath || '',
        personalRating: input.rating,
      },
      $setOnInsert: {
        inLibrary: false,
        inWatchlist: false,
        isFavorite: false,
        status: 'Plan to Watch',
        currentSeason: 1,
        currentEpisode: 0,
        watched: 0,
      },
    },
    { upsert: true, new: true, runValidators: true },
  );
  return { seriesId: String(entry.seriesId), rating: entry.personalRating };
}

export async function clearPersonalRating(userId, seriesId) {
  const entry = await MediaEntry.findOneAndUpdate(
    { userId, seriesId },
    { $set: { personalRating: 0 } },
    { new: true },
  );
  if (entry) await removeEmptyMediaEntry(entry);
  return { seriesId: String(seriesId), rating: 0 };
}

export async function removeFromLibrary(userId, seriesId) {
  const entry = await MediaEntry.findOneAndUpdate(
    { userId, seriesId, inLibrary: true },
    { $set: { inLibrary: false } },
    { new: true },
  );
  if (!entry) throw new AppError(404, 'LIBRARY_ENTRY_NOT_FOUND', 'That series is not in your library.');
  await removeEmptyMediaEntry(entry);
  return { removed: true };
}

export async function setMediaFlag(userId, seriesId, flag, enabled, snapshot = {}) {
  const field = flag === 'favorite' ? 'isFavorite' : 'inWatchlist';
  const existing = await MediaEntry.findOne({ userId, seriesId }).lean();
  const update = {
    $set: {
      [field]: enabled,
      title: snapshot.title || existing?.title || String(seriesId),
      posterPath: snapshot.posterPath ?? existing?.posterPath ?? '',
    },
  };
  const entry = await MediaEntry.findOneAndUpdate(
    { userId, seriesId },
    update,
    { upsert: enabled, new: true, runValidators: true },
  );

  if (!enabled && entry) await removeEmptyMediaEntry(entry);
  return { seriesId: String(seriesId), active: enabled };
}

export function formatMediaEntry(entry) {
  return {
    id: String(entry.seriesId),
    title: entry.title,
    posterPath: entry.posterPath,
    status: entry.status,
    currentSeason: entry.currentSeason,
    currentEpisode: entry.currentEpisode,
    watched: entry.watched,
    personalRating: entry.personalRating,
    addedAt: entry.createdAt,
    updatedAt: entry.updatedAt,
  };
}

async function removeEmptyMediaEntry(entry) {
  if (!entry.inLibrary && !entry.inWatchlist && !entry.isFavorite && !entry.personalRating) {
    await MediaEntry.deleteOne({ _id: entry._id });
  }
}
