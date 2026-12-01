import * as socialService from '../services/socialService.js';

export async function searchPeople(req, res) {
  return res.json({ data: await socialService.searchPeople(req.userId, req.validated.query) });
}

export async function profile(req, res) {
  return res.json({ data: await socialService.getPublicProfile(req.userId, req.validated.params.username) });
}

export async function follow(req, res) {
  return res.status(201).json({ data: await socialService.followUser(req.userId, req.validated.params.userId) });
}

export async function unfollow(req, res) {
  return res.json({ data: await socialService.unfollowUser(req.userId, req.validated.params.userId) });
}

export async function acceptFollowRequest(req, res) {
  return res.json({ data: await socialService.acceptFollowRequest(req.userId, req.validated.params.userId) });
}
