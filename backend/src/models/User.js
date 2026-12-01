import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, minlength: 3, maxlength: 20 },
  usernameNormalized: { type: String, required: true, unique: true },
  displayName: { type: String, required: true, trim: true, maxlength: 40 },
  displayNameNormalized: { type: String, required: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  avatar: { type: String, default: '🎬', maxlength: 80 },
  bio: { type: String, default: 'New BingeMate fan.', maxlength: 300 },
  favoriteGenres: { type: [String], default: [] },
  preferredLanguage: { type: String, default: 'en', maxlength: 12 },
  profileVisibility: { type: String, enum: ['public', 'private'], default: 'public' },
  defaultTrackerView: { type: String, enum: ['grid', 'list'], default: 'grid' },
  settings: {
    spoilerMode: { type: String, enum: ['hide', 'show'], default: 'hide' },
    defaultSort: { type: String, default: 'date_added' },
    privacy: { type: String, enum: ['public', 'private'], default: 'public' },
  },
}, { timestamps: true, versionKey: false });

userSchema.set('toJSON', {
  transform(_doc, result) {
    delete result.passwordHash;
    delete result.usernameNormalized;
    delete result.displayNameNormalized;
    return result;
  },
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
