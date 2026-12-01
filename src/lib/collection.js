export function sortItems(items, sortKey, accessors = {}) {
  if (!Array.isArray(items)) return [];
  const list = [...items];
  if (!sortKey || !accessors[sortKey]) return list;

  const { getValue, direction = 'asc', type = 'string' } = accessors[sortKey];
  const dir = direction === 'desc' ? -1 : 1;

  return list.sort((a, b) => {
    const valA = getValue(a);
    const valB = getValue(b);

    if (type === 'number') {
      return (Number(valA || 0) - Number(valB || 0)) * dir;
    }
    return String(valA || '').localeCompare(String(valB || '')) * dir;
  });
}

export function paginateItems(items, page = 1, pageSize = 6) {
  const totalItems = Array.isArray(items) ? items.length : 0;
  const safeLimit = Math.max(1, Number(pageSize) || 6);
  const totalPages = Math.max(1, Math.ceil(totalItems / safeLimit));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const startIndex = (safePage - 1) * safeLimit;
  const endIndex = Math.min(startIndex + safeLimit, totalItems);
  const data = items.slice(startIndex, endIndex);

  return {
    data,
    page: safePage,
    pageSize: safeLimit,
    totalItems,
    totalPages,
    startIndex: totalItems === 0 ? 0 : startIndex + 1,
    endIndex,
    hasPrev: safePage > 1,
    hasNext: safePage < totalPages,
  };
}

export function isValidHexColor(hex) {
  return typeof hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
}

export function darkenHex(hex, amount = 0.16) {
  if (!isValidHexColor(hex)) return '#094B4E';
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * (1 - amount)));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * (1 - amount)));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * (1 - amount)));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
