import mongoose from 'mongoose';

const mediaEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seriesId: { type: Number, required: true },
  title: { type: String, required: true, maxlength: 200 },
  posterPath: { type: String, default: '', maxlength: 300 },
  inLibrary: { type: Boolean, default: false },
  inWatchlist: { type: Boolean, default: false },
  isFavorite: { type: Boolean, default: false },
  status: { type: String, enum: ['Watching', 'Completed', 'On Hold', 'Dropped', 'Plan to Watch'], default: 'Plan to Watch' },
  currentSeason: { type: Number, default: 1, min: 0 },
  currentEpisode: { type: Number, default: 0, min: 0 },
  watched: { type: Number, default: 0, min: 0 },
  personalRating: { type: Number, default: 0, min: 0, max: 5 },
}, { timestamps: true, versionKey: false });

mediaEntrySchema.index({ userId: 1, seriesId: 1 }, { unique: true });
mediaEntrySchema.index({ userId: 1, inLibrary: 1, updatedAt: -1 });
mediaEntrySchema.index({ userId: 1, inWatchlist: 1, updatedAt: -1 });
mediaEntrySchema.index({ userId: 1, isFavorite: 1, updatedAt: -1 });

export const MediaEntry = mongoose.models.MediaEntry || mongoose.model('MediaEntry', mediaEntrySchema);
