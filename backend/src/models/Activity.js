import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true, maxlength: 40 },
  text: { type: String, required: true, maxlength: 240 },
  seriesId: { type: Number, default: null },
  visibility: { type: String, enum: ['public', 'private'], default: 'public' },
}, { timestamps: true, versionKey: false });

activitySchema.index({ userId: 1, createdAt: -1 });

export const Activity = mongoose.models.Activity || mongoose.model('Activity', activitySchema);
