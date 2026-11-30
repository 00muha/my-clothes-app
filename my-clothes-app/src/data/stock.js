// Helpers for the stock records the admin dashboard keeps in localStorage.

const toCount = (value) => Math.max(0, Number(value) || 0);

// A product with no stock record is untracked, so it stays available.
export const getSoldOut = (record) => {
  if (record === undefined || record === null) return { Medium: false, Large: false };
  if (typeof record === 'object') {
    return { Medium: toCount(record.medium) === 0, Large: toCount(record.large) === 0 };
  }
  return { Medium: toCount(record) === 0, Large: true };
};

export const isFullySoldOut = (product) =>
  Boolean(product.soldOut?.Medium && product.soldOut?.Large);
