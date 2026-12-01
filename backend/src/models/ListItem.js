import mongoose from 'mongoose';

const listItemSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  listId: { type: mongoose.Schema.Types.ObjectId, ref: 'SeriesList', required: true },
  seriesId: { type: Number, required: true },
}, { timestamps: true, versionKey: false });

listItemSchema.index({ listId: 1, seriesId: 1 }, { unique: true });
listItemSchema.index({ userId: 1, listId: 1, createdAt: -1 });

export const ListItem = mongoose.models.ListItem || mongoose.model('ListItem', listItemSchema);
