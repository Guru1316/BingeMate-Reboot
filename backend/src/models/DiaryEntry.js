import mongoose from 'mongoose';

const diaryEntrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seriesId: { type: Number, required: true },
  title: { type: String, required: true, maxlength: 200 },
  posterPath: { type: String, default: '', maxlength: 300 },
  seasonNumber: { type: Number, required: true, min: 0 },
  episodeNumber: { type: Number, required: true, min: 1 },
  episodeName: { type: String, default: '', maxlength: 200 },
  loggedAt: { type: Date, default: Date.now },
  rewatch: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false });

diaryEntrySchema.index({ userId: 1, loggedAt: -1 });
diaryEntrySchema.index({ userId: 1, seriesId: 1, seasonNumber: 1, episodeNumber: 1 });

export const DiaryEntry = mongoose.models.DiaryEntry || mongoose.model('DiaryEntry', diaryEntrySchema);
