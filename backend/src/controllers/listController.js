import * as listService from '../services/listService.js';

export async function list(req, res) {
  return res.json({ data: await listService.listLists(req.userId, req.validated.query) });
}

export async function create(req, res) {
  return res.status(201).json({ data: await listService.createList(req.userId, req.validated.body) });
}

export async function update(req, res) {
  return res.json({
    data: await listService.updateList(req.userId, req.validated.params.listId, req.validated.body),
  });
}

export async function remove(req, res) {
  return res.json({ data: await listService.deleteList(req.userId, req.validated.params.listId) });
}

export async function addItem(req, res) {
  return res.json({
    data: await listService.addListItem(req.userId, req.validated.params.listId, req.validated.body.seriesId),
  });
}

export async function removeItem(req, res) {
  return res.json({
    data: await listService.removeListItem(req.userId, req.validated.params.listId, req.validated.params.seriesId),
  });
}
