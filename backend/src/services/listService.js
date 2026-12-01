import { ListItem } from '../models/ListItem.js';
import { SeriesList } from '../models/SeriesList.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, paginatedResponse } from '../utils/pagination.js';

async function formatLists(lists) {
  const items = lists.length
    ? await ListItem.find({ listId: { $in: lists.map((list) => list._id) } }).sort({ createdAt: 1 }).lean()
    : [];
  const itemsByList = new Map();
  for (const item of items) {
    const key = String(item.listId);
    itemsByList.set(key, [...(itemsByList.get(key) || []), String(item.seriesId)]);
  }
  return lists.map((list) => {
    const series = itemsByList.get(String(list._id)) || [];
    return {
      id: String(list._id),
      name: list.name,
      description: list.description,
      visibility: list.visibility,
      series,
      coverId: list.coverId ? String(list.coverId) : series[0] || null,
      createdAt: list.createdAt,
      updatedAt: list.updatedAt,
    };
  });
}

async function formatList(list) {
  return (await formatLists([list]))[0];
}

export async function listLists(userId, query) {
  const { page, limit, skip } = getPagination(query);
  const filter = { userId };
  const [lists, total] = await Promise.all([
    SeriesList.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
    SeriesList.countDocuments(filter),
  ]);
  return paginatedResponse(await formatLists(lists), total, page, limit);
}

export async function createList(userId, input) {
  return formatList(await SeriesList.create({ ...input, userId }));
}

export async function updateList(userId, listId, changes) {
  const list = await SeriesList.findOneAndUpdate(
    { _id: listId, userId },
    { $set: changes },
    { new: true, runValidators: true },
  );
  if (!list) throw new AppError(404, 'LIST_NOT_FOUND', 'That list was not found.');
  return formatList(list);
}

export async function deleteList(userId, listId) {
  const list = await SeriesList.findOneAndDelete({ _id: listId, userId });
  if (!list) throw new AppError(404, 'LIST_NOT_FOUND', 'That list was not found.');
  await ListItem.deleteMany({ listId: list._id, userId });
  return { deleted: true };
}

export async function addListItem(userId, listId, seriesId) {
  const list = await SeriesList.findOne({ _id: listId, userId });
  if (!list) throw new AppError(404, 'LIST_NOT_FOUND', 'That list was not found.');
  await ListItem.updateOne(
    { userId, listId, seriesId },
    { $setOnInsert: { userId, listId, seriesId } },
    { upsert: true },
  );
  if (!list.coverId) {
    list.coverId = seriesId;
    await list.save();
  }
  return formatList(list);
}

export async function removeListItem(userId, listId, seriesId) {
  const list = await SeriesList.findOne({ _id: listId, userId });
  if (!list) throw new AppError(404, 'LIST_NOT_FOUND', 'That list was not found.');
  await ListItem.deleteOne({ userId, listId, seriesId });
  const items = await ListItem.find({ userId, listId }).sort({ createdAt: 1 }).select('seriesId').lean();
  if (String(list.coverId) === String(seriesId)) {
    list.coverId = items[0]?.seriesId || null;
    await list.save();
  }
  return formatList(list);
}
