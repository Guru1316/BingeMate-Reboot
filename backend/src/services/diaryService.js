import mongoose from 'mongoose';
import { Activity } from '../models/Activity.js';
import { DiaryEntry } from '../models/DiaryEntry.js';
import { MediaEntry } from '../models/MediaEntry.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, paginatedResponse } from '../utils/pagination.js';

export async function listDiary(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = {
    userId,
    ...(query.seriesId !== undefined ? { seriesId: query.seriesId } : {}),
    ...(query.seasonNumber !== undefined ? { seasonNumber: query.seasonNumber } : {}),
  };
  const [entries, total] = await Promise.all([
    DiaryEntry.find(filter).sort({ loggedAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    DiaryEntry.countDocuments(filter),
  ]);
  return paginatedResponse(entries.map(formatDiaryEntry), total, page, limit);
}

export async function createDiaryEntry(userId, input) {
  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      const previous = await DiaryEntry.exists({
        userId,
        seriesId: input.seriesId,
        seasonNumber: input.seasonNumber,
        episodeNumber: input.episodeNumber,
      }).session(session);
      const previousEpisodes = await DiaryEntry.find({ userId, seriesId: input.seriesId })
        .select('seasonNumber episodeNumber')
        .session(session)
        .lean();
      const watchedEpisodes = new Set(previousEpisodes.map((entry) => `${entry.seasonNumber}:${entry.episodeNumber}`));
      watchedEpisodes.add(`${input.seasonNumber}:${input.episodeNumber}`);
      [created] = await DiaryEntry.create([{
        ...input,
        rewatch: Boolean(input.rewatch || previous),
        loggedAt: input.loggedAt || new Date(),
      }], { session });
      const latest = await DiaryEntry.findOne({ userId, seriesId: input.seriesId })
        .sort({ loggedAt: -1, createdAt: -1 })
        .session(session)
        .lean();
      await MediaEntry.findOneAndUpdate(
        { userId, seriesId: input.seriesId },
        {
          $set: {
            title: input.title,
            posterPath: input.posterPath || '',
            inLibrary: true,
            status: 'Watching',
            currentSeason: latest.seasonNumber,
            currentEpisode: latest.episodeNumber,
            watched: watchedEpisodes.size,
          },
          $setOnInsert: { inWatchlist: false, isFavorite: false, personalRating: 0 },
        },
        { upsert: true, new: true, runValidators: true, session },
      );
      await Activity.create([{
        userId,
        type: 'diary.logged',
        text: `${created.rewatch ? 'Rewatched' : 'Logged'} ${input.title} · S${input.seasonNumber} E${input.episodeNumber}`,
        seriesId: input.seriesId,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  return formatDiaryEntry(created);
}

export async function updateDiaryEntry(userId, entryId, changes) {
  const entry = await DiaryEntry.findOneAndUpdate(
    { _id: entryId, userId },
    { $set: changes },
    { new: true, runValidators: true },
  );
  if (!entry) throw new AppError(404, 'DIARY_ENTRY_NOT_FOUND', 'That diary entry was not found.');
  await syncLibraryProgress(userId, entry.seriesId);
  return formatDiaryEntry(entry);
}

export async function deleteDiaryEntry(userId, entryId) {
  const entry = await DiaryEntry.findOneAndDelete({ _id: entryId, userId });
  if (!entry) throw new AppError(404, 'DIARY_ENTRY_NOT_FOUND', 'That diary entry was not found.');
  await syncLibraryProgress(userId, entry.seriesId);
  return { deleted: true };
}

export function formatDiaryEntry(entry) {
  const loggedAt = entry.loggedAt instanceof Date ? entry.loggedAt.toISOString() : entry.loggedAt;
  return {
    id: String(entry._id),
    seriesId: String(entry.seriesId),
    title: entry.title,
    posterPath: entry.posterPath,
    seasonNumber: entry.seasonNumber,
    episodeNumber: entry.episodeNumber,
    episodeName: entry.episodeName,
    date: loggedAt?.slice(0, 10),
    loggedAt,
    rewatch: entry.rewatch,
  };
}

async function syncLibraryProgress(userId, seriesId) {
  const [entries, latest] = await Promise.all([
    DiaryEntry.find({ userId, seriesId }).select('seasonNumber episodeNumber').lean(),
    DiaryEntry.findOne({ userId, seriesId }).sort({ loggedAt: -1, createdAt: -1 }).lean(),
  ]);
  const watched = new Set(entries.map((entry) => `${entry.seasonNumber}:${entry.episodeNumber}`)).size;
  const update = latest
    ? { $set: { watched, currentSeason: latest.seasonNumber, currentEpisode: latest.episodeNumber } }
    : { $set: { watched: 0, currentSeason: 1, currentEpisode: 0 } };
  await MediaEntry.updateOne({ userId, seriesId, inLibrary: true }, update);
}
