import * as diaryService from '../services/diaryService.js';

export async function list(req, res) {
  return res.json({ data: await diaryService.listDiary(req.userId, req.validated.query) });
}

export async function create(req, res) {
  return res.status(201).json({ data: await diaryService.createDiaryEntry(req.userId, req.validated.body) });
}

export async function update(req, res) {
  return res.json({
    data: await diaryService.updateDiaryEntry(req.userId, req.validated.params.entryId, req.validated.body),
  });
}

export async function remove(req, res) {
  return res.json({ data: await diaryService.deleteDiaryEntry(req.userId, req.validated.params.entryId) });
}
