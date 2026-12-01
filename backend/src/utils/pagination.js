export function getPagination(query = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
  return { page, limit, skip: (page - 1) * limit };
}

export function paginatedResponse(items, total, page, limit) {
  return {
    items,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit),
  };
}
