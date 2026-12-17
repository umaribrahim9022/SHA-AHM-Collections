export const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'relevant', label: 'Most relevant' },
  { value: 'best-selling', label: 'Best selling' },
  { value: 'alpha-asc', label: 'Alphabetically, A-Z' },
  { value: 'alpha-desc', label: 'Alphabetically, Z-A' },
  { value: 'price-asc', label: 'Price, low to high' },
  { value: 'price-desc', label: 'Price, high to low' },
  { value: 'date-asc', label: 'Date, old to new' },
  { value: 'date-desc', label: 'Date, new to old' },
];

const getProductTimestamp = (prod) => {
  if (prod?.createdAt) {
    const t = new Date(prod.createdAt).getTime();
    if (!Number.isNaN(t)) return t;
  }
  const id = String(prod?.id || prod?._id || '');
  if (/^[0-9a-fA-F]{24}$/.test(id)) {
    return parseInt(id.slice(0, 8), 16) * 1000;
  }
  return 0;
};

export const sortProductList = (items, sortOrder, getEffectivePrice, searchQuery = '') => {
  const list = [...items];
  const q = searchQuery.trim().toLowerCase();

  switch (sortOrder) {
    case 'featured':
      return list.sort((a, b) => {
        const scoreA = (a.isTrending ? 2 : 0) + (Number(a.Discount) > 0 ? 1 : 0);
        const scoreB = (b.isTrending ? 2 : 0) + (Number(b.Discount) > 0 ? 1 : 0);
        return scoreB - scoreA;
      });

    case 'relevant':
      return list.sort((a, b) => {
        const titleA = (a.title || a.name || '').toLowerCase();
        const titleB = (b.title || b.name || '').toLowerCase();
        if (q) {
          const scoreA = titleA.startsWith(q) ? 3 : titleA.includes(q) ? 2 : 1;
          const scoreB = titleB.startsWith(q) ? 3 : titleB.includes(q) ? 2 : 1;
          if (scoreB !== scoreA) return scoreB - scoreA;
        }
        return (Number(b.Discount) || 0) - (Number(a.Discount) || 0);
      });

    case 'best-selling':
      return list.sort((a, b) => {
        const trendDiff = (b.isTrending ? 1 : 0) - (a.isTrending ? 1 : 0);
        if (trendDiff !== 0) return trendDiff;
        const salesDiff = Number(b.salesCount || b.sold || 0) - Number(a.salesCount || a.sold || 0);
        if (salesDiff !== 0) return salesDiff;
        return (Number(b.Discount) || 0) - (Number(a.Discount) || 0);
      });

    case 'alpha-asc':
      return list.sort((a, b) =>
        (a.title || a.name || '').localeCompare(b.title || b.name || '', undefined, { sensitivity: 'base' })
      );

    case 'alpha-desc':
      return list.sort((a, b) =>
        (b.title || b.name || '').localeCompare(a.title || a.name || '', undefined, { sensitivity: 'base' })
      );

    case 'price-asc':
      return list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));

    case 'price-desc':
      return list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));

    case 'date-asc':
      return list.sort((a, b) => getProductTimestamp(a) - getProductTimestamp(b));

    case 'date-desc':
      return list.sort((a, b) => getProductTimestamp(b) - getProductTimestamp(a));

    default:
      return list;
  }
};

export const getGridColsClass = (cols) => {
  switch (cols) {
    case 2:
      return 'grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6';
    case 6:
      return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4';
    case 4:
    default:
      return 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6';
  }
};

