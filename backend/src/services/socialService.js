import mongoose from 'mongoose';
import { Activity } from '../models/Activity.js';
import { Follow } from '../models/Follow.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, paginatedResponse } from '../utils/pagination.js';

export async function searchPeople(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const search = query.q?.trim();
  if (!search) return paginatedResponse([], 0, page, limit);

  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = {
    _id: { $ne: userId },
    $or: [
      { usernameNormalized: { $regex: `^${escaped.toLowerCase()}` } },
      { displayNameNormalized: { $regex: `^${escaped.toLowerCase()}` } },
    ],
  };
  const [users, total] = await Promise.all([
    User.find(filter).sort({ usernameNormalized: 1 }).skip(skip).limit(limit)
      .select('username displayName avatar bio profileVisibility').lean(),
    User.countDocuments(filter),
  ]);
  const followed = await Follow.find({
    followerId: userId,
    followeeId: { $in: users.map((user) => user._id) },
  }).select('followeeId status').lean();
  const followByUser = new Map(followed.map((item) => [String(item.followeeId), item.status]));

  return paginatedResponse(users.map((user) => ({
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    bio: user.bio,
    followed: followByUser.get(String(user._id)) === 'accepted',
    followPending: followByUser.get(String(user._id)) === 'pending',
  })), total, page, limit);
}

export async function getPublicProfile(viewerId, username) {
  const user = await User.findOne({ usernameNormalized: username.toLowerCase() })
    .select('username displayName avatar bio profileVisibility createdAt').lean();
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'That profile was not found.');

  const isOwner = String(user._id) === String(viewerId);
  const relation = await Follow.findOne({ followerId: viewerId, followeeId: user._id }).select('status').lean();
  const isFollowing = relation?.status === 'accepted';
  const followPending = relation?.status === 'pending';
  const isPrivate = user.profileVisibility === 'private' && !isOwner && !isFollowing;
  const [followers, following] = await Promise.all([
    Follow.countDocuments({ followeeId: user._id, status: 'accepted' }),
    Follow.countDocuments({ followerId: user._id, status: 'accepted' }),
  ]);

  return {
    id: String(user._id),
    username: user.username,
    displayName: user.displayName,
    avatar: user.avatar,
    bio: user.bio,
    private: isPrivate,
    followed: isFollowing,
    followPending,
    followers,
    following,
  };
}

export async function followUser(followerId, followeeId) {
  if (String(followerId) === String(followeeId)) {
    throw new AppError(400, 'INVALID_FOLLOW', 'You cannot follow your own account.');
  }
  const [follower, followee] = await Promise.all([
    User.findById(followerId).select('username displayName'),
    User.findById(followeeId).select('username displayName profileVisibility'),
  ]);
  if (!followee) throw new AppError(404, 'USER_NOT_FOUND', 'That profile was not found.');

  const status = followee.profileVisibility === 'private' ? 'pending' : 'accepted';
  const followResult = await Follow.updateOne(
    { followerId, followeeId },
    { $setOnInsert: { followerId, followeeId, status } },
    { upsert: true },
  );
  if (followResult.upsertedCount) {
    const writes = [Notification.create({
      recipientId: followeeId,
      actorId: followerId,
      type: status === 'pending' ? 'social.follow_request' : 'social.follow',
      text: status === 'pending'
        ? `${follower?.displayName || 'Someone'} requested to follow you`
        : `${follower?.displayName || 'Someone'} followed you`,
    })];
    if (status === 'accepted') {
      writes.push(Activity.create({
        userId: followerId,
        type: 'social.follow',
        text: `Followed @${followee.username}`,
      }));
    }
    await Promise.all(writes);
  }
  const relation = await Follow.findOne({ followerId, followeeId }).select('status').lean();
  return { followed: relation?.status === 'accepted', pending: relation?.status === 'pending' };
}

export async function unfollowUser(followerId, followeeId) {
  const result = await Follow.deleteOne({ followerId, followeeId });
  if (!result.deletedCount) throw new AppError(404, 'FOLLOW_NOT_FOUND', 'You are not following that account.');
  return { followed: false };
}

export async function acceptFollowRequest(followeeId, followerId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const relation = await Follow.findOneAndUpdate(
        { followerId, followeeId, status: 'pending' },
        { $set: { status: 'accepted' } },
        { new: true, session },
      );
      if (!relation) throw new AppError(404, 'FOLLOW_REQUEST_NOT_FOUND', 'That follow request is no longer available.');

      const followee = await User.findById(followeeId).select('displayName').session(session);
      await Notification.updateOne(
        { recipientId: followeeId, actorId: followerId, type: 'social.follow_request' },
        { $set: { type: 'social.follow_request.accepted', readAt: new Date() } },
        { session },
      );
      await Notification.create([{
        recipientId: followerId,
        actorId: followeeId,
        type: 'social.follow_accepted',
        text: `${followee?.displayName || 'A member'} accepted your follow request`,
      }], { session });
    });
  } finally {
    await session.endSession();
  }
  return { accepted: true };
}
