import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  seriesId: { type: Number, required: true },
  title: { type: String, required: true, maxlength: 200 },
  rating: { type: Number, min: 0.5, max: 5, default: undefined },
  text: { type: String, required: true, maxlength: 4000 },
  spoilerWarning: { type: Boolean, default: false },
}, { timestamps: true, versionKey: false });

reviewSchema.index({ userId: 1, createdAt: -1 });
reviewSchema.index({ seriesId: 1, createdAt: -1 });

export const Review = mongoose.models.Review || mongoose.model('Review', reviewSchema);
