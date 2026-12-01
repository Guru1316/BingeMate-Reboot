import { z } from 'zod';

const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
}).passthrough();

const seriesSnapshot = z.object({
  seriesId: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  posterPath: z.string().max(300).optional().default(''),
});
const halfStarRating = z.number().min(0.5).max(5).refine((value) => Number.isInteger(value * 2), 'Ratings must use half-star increments.');

export const ratingSetSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1).max(200),
    posterPath: z.string().max(300).optional().default(''),
    rating: halfStarRating,
  }),
  params: z.object({ seriesId: z.coerce.number().int().positive() }),
  query: z.object({}).passthrough(),
});

const emptyBody = z.object({}).passthrough();

export const signupSchema = z.object({
  body: z.object({
    username: z.string().trim().regex(/^[A-Za-z0-9_]{3,20}$/, 'Username must be 3–20 letters, numbers, or underscores.'),
    displayName: z.string().trim().min(1).max(40),
    password: z.string().min(8).max(72),
    bio: z.string().max(300).optional(),
    avatar: z.string().max(80).optional(),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const loginSchema = z.object({
  body: z.object({
    username: z.string().trim().min(1).max(40),
    password: z.string().min(1).max(72),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const seriesIdSchema = z.object({
  body: emptyBody,
  params: z.object({ seriesId: z.coerce.number().int().positive() }),
  query: z.object({}).passthrough(),
});

export const paginatedSchema = z.object({
  body: emptyBody,
  params: z.object({}).passthrough(),
  query: pagination,
});

export const diaryListSchema = z.object({
  body: emptyBody,
  params: z.object({}).passthrough(),
  query: pagination.extend({
    seriesId: z.coerce.number().int().positive().optional(),
    seasonNumber: z.coerce.number().int().min(0).optional(),
  }),
});

export const libraryCreateSchema = z.object({
  body: seriesSnapshot.extend({
    status: z.enum(['Watching', 'Completed', 'On Hold', 'Dropped', 'Plan to Watch']).optional(),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const libraryUpdateSchema = z.object({
  body: z.object({
    status: z.enum(['Watching', 'Completed', 'On Hold', 'Dropped', 'Plan to Watch']).optional(),
    currentSeason: z.number().int().min(0).optional(),
    currentEpisode: z.number().int().min(0).optional(),
    watched: z.number().int().min(0).optional(),
    personalRating: z.number().min(0).max(5).optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required.'),
  params: z.object({ seriesId: z.coerce.number().int().positive() }),
  query: z.object({}).passthrough(),
});

export const toggleMediaSchema = z.object({
  body: seriesSnapshot.pick({ title: true, posterPath: true }).partial().default({}),
  params: z.object({ seriesId: z.coerce.number().int().positive() }),
  query: z.object({}).passthrough(),
});

export const diaryCreateSchema = z.object({
  body: seriesSnapshot.extend({
    seasonNumber: z.number().int().min(0),
    episodeNumber: z.number().int().positive(),
    episodeName: z.string().max(200).optional().default(''),
    loggedAt: z.coerce.date().optional(),
    rewatch: z.boolean().optional().default(false),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const diaryUpdateSchema = z.object({
  body: z.object({
    seasonNumber: z.number().int().min(0).optional(),
    episodeNumber: z.number().int().positive().optional(),
    episodeName: z.string().max(200).optional(),
    loggedAt: z.coerce.date().optional(),
    rewatch: z.boolean().optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required.'),
  params: z.object({ entryId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const entryIdSchema = z.object({
  body: emptyBody,
  params: z.object({ entryId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const reviewCreateSchema = z.object({
  body: seriesSnapshot.extend({
    text: z.string().trim().min(1).max(4000),
    spoilerWarning: z.boolean().optional().default(false),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const reviewUpdateSchema = z.object({
  body: z.object({
    text: z.string().trim().min(1).max(4000).optional(),
    spoilerWarning: z.boolean().optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required.'),
  params: z.object({ reviewId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const reviewIdSchema = z.object({
  body: emptyBody,
  params: z.object({ reviewId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const listCreateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(60),
    description: z.string().max(180).optional().default(''),
    visibility: z.enum(['private', 'public']).optional().default('private'),
  }),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const listUpdateSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1).max(60).optional(),
    description: z.string().max(180).optional(),
    visibility: z.enum(['private', 'public']).optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required.'),
  params: z.object({ listId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const listIdSchema = z.object({
  body: emptyBody,
  params: z.object({ listId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const listItemSchema = z.object({
  body: z.object({ seriesId: z.coerce.number().int().positive() }),
  params: z.object({ listId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const listSeriesSchema = z.object({
  body: emptyBody,
  params: z.object({
    listId: z.string().regex(/^[a-f\d]{24}$/i),
    seriesId: z.coerce.number().int().positive(),
  }),
  query: z.object({}).passthrough(),
});

export const profileUpdateSchema = z.object({
  body: z.object({
    displayName: z.string().trim().min(1).max(40).optional(),
    avatar: z.string().max(80).optional(),
    bio: z.string().max(300).optional(),
    favoriteGenres: z.array(z.string().max(60)).max(30).optional(),
    preferredLanguage: z.string().max(12).optional(),
    profileVisibility: z.enum(['public', 'private']).optional(),
    defaultTrackerView: z.enum(['grid', 'list']).optional(),
    settings: z.object({
      spoilerMode: z.enum(['hide', 'show']).optional(),
      defaultSort: z.string().max(40).optional(),
      privacy: z.enum(['public', 'private']).optional(),
    }).optional(),
  }).refine((value) => Object.keys(value).length > 0, 'At least one field is required.'),
  params: z.object({}).passthrough(),
  query: z.object({}).passthrough(),
});

export const peopleSearchSchema = z.object({
  body: emptyBody,
  params: z.object({}).passthrough(),
  query: pagination.extend({ q: z.string().trim().max(40).optional().default('') }),
});

export const usernameSchema = z.object({
  body: emptyBody,
  params: z.object({ username: z.string().min(3).max(20) }),
  query: z.object({}).passthrough(),
});

export const userIdSchema = z.object({
  body: emptyBody,
  params: z.object({ userId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});

export const notificationIdSchema = z.object({
  body: emptyBody,
  params: z.object({ notificationId: z.string().regex(/^[a-f\d]{24}$/i) }),
  query: z.object({}).passthrough(),
});
