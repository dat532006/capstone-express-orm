export const toSkipTake = ({ page, pageSize }) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export const toPage = (items, totalItems, { page, pageSize }) => ({
  items,
  pagination: { page, pageSize, totalItems, totalPages: Math.ceil(totalItems / pageSize) },
});
