import mongoose from 'mongoose';

const seriesListSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  description: { type: String, default: '', maxlength: 180 },
  visibility: { type: String, enum: ['private', 'public'], default: 'private' },
  coverId: { type: Number, default: null },
}, { timestamps: true, versionKey: false });

seriesListSchema.index({ userId: 1, updatedAt: -1 });

export const SeriesList = mongoose.models.SeriesList || mongoose.model('SeriesList', seriesListSchema);
