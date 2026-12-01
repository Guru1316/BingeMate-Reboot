import * as libraryService from '../services/libraryService.js';

export async function list(req, res) {
  return res.json({ data: await libraryService.listLibrary(req.userId, req.validated.query) });
}

export async function create(req, res) {
  return res.status(201).json({ data: await libraryService.addToLibrary(req.userId, req.validated.body) });
}

export async function update(req, res) {
  return res.json({
    data: await libraryService.updateLibraryEntry(req.userId, req.validated.params.seriesId, req.validated.body),
  });
}

export async function setRating(req, res) {
  return res.json({
    data: await libraryService.setPersonalRating(req.userId, req.validated.params.seriesId, req.validated.body),
  });
}

export async function clearRating(req, res) {
  return res.json({
    data: await libraryService.clearPersonalRating(req.userId, req.validated.params.seriesId),
  });
}

export async function remove(req, res) {
  return res.json({ data: await libraryService.removeFromLibrary(req.userId, req.validated.params.seriesId) });
}

export async function setFavorite(req, res) {
  return res.json({
    data: await libraryService.setMediaFlag(req.userId, req.validated.params.seriesId, 'favorite', true, req.validated.body),
  });
}

export async function unsetFavorite(req, res) {
  return res.json({
    data: await libraryService.setMediaFlag(req.userId, req.validated.params.seriesId, 'favorite', false),
  });
}

export async function setWatchlist(req, res) {
  return res.json({
    data: await libraryService.setMediaFlag(req.userId, req.validated.params.seriesId, 'watchlist', true, req.validated.body),
  });
}

export async function unsetWatchlist(req, res) {
  return res.json({
    data: await libraryService.setMediaFlag(req.userId, req.validated.params.seriesId, 'watchlist', false),
  });
}
