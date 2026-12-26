export const UNDERGARMENT_SIZES = [
  '32',
  '34',
  '36',
  '38',
  '40',
  '42',
  '44',
  '46',
  '48',
  '50',
  '52',
].map((size) => ({
  code: size,
  label: size,
  hint: '',
}));

export const CLOTHING_SIZES = [
  { code: 'XS', label: 'XS', hint: 'Chest 34"' },
  { code: 'S', label: 'S', hint: 'Chest 36"' },
  { code: 'M', label: 'M', hint: 'Chest 38"' },
  { code: 'L', label: 'L', hint: 'Chest 41"' },
  { code: 'XL', label: 'XL', hint: 'Chest 44"' },
  { code: 'XXL', label: 'XXL', hint: 'Chest 47"' },
  { code: 'Free Size', label: 'Free Size', hint: 'Fits S to L' },
];

export const SILICON_SIZE_TIERS = [
  {
    code: 'Small',
    label: 'Small',
    hint: 'Sizes 2–4 (150g–250g)',
    originalPrice: 12000,
    finalPrice: 10000,
    stock: 10,
  },
  {
    code: 'Medium',
    label: 'Medium',
    hint: 'Sizes 5–8 (300g–600g)',
    originalPrice: 15000,
    finalPrice: 12000,
    stock: 10,
  },
  {
    code: 'Large',
    label: 'Large',
    hint: 'Sizes 9–12 (700g–1000g)',
    originalPrice: 18000,
    finalPrice: 15000,
    stock: 10,
  },
];

export const UNDERGARMENT_SIZE_CHART_ROWS = [
  { size: '32', underbust: '27" – 28"', bust: '32" – 33"' },
  { size: '34', underbust: '29" – 30"', bust: '34" – 35"' },
  { size: '36', underbust: '31" – 32"', bust: '36" – 37"' },
  { size: '38', underbust: '33" – 34"', bust: '38" – 39"' },
  { size: '40', underbust: '35" – 36"', bust: '40" – 41"' },
  { size: '42', underbust: '37" – 38"', bust: '42" – 43"' },
  { size: '44', underbust: '39" – 40"', bust: '44" – 45"' },
  { size: '46', underbust: '41" – 42"', bust: '46" – 47"' },
  { size: '48', underbust: '43" – 44"', bust: '48" – 49"' },
  { size: '50', underbust: '45" – 46"', bust: '50" – 51"' },
  { size: '52', underbust: '47" – 48"', bust: '52" – 53"' },
];

export const CLOTHING_SIZE_CHART_ROWS = [
  { size: 'XS', chest: '34"', waist: '28"', hip: '36"', shoulder: '13.5"', shirtLength: '38"', trouserLength: '37"' },
  { size: 'S', chest: '36"', waist: '30"', hip: '38"', shoulder: '14"', shirtLength: '39"', trouserLength: '38"' },
  { size: 'M', chest: '38"', waist: '32"', hip: '40"', shoulder: '14.5"', shirtLength: '40"', trouserLength: '38.5"' },
  { size: 'L', chest: '41"', waist: '35"', hip: '43"', shoulder: '15"', shirtLength: '41"', trouserLength: '39"' },
  { size: 'XL', chest: '44"', waist: '38"', hip: '46"', shoulder: '16"', shirtLength: '42"', trouserLength: '39.5"' },
  { size: 'XXL', chest: '47"', waist: '41"', hip: '49"', shoulder: '17"', shirtLength: '43"', trouserLength: '40"' },
  { size: 'Free Size', chest: '36" – 41"', waist: '30" – 35"', hip: '38" – 43"', shoulder: '14.5" – 15"', shirtLength: '40" – 41"', trouserLength: '38.5"' },
];

export const SILICON_SIZE_CHART_ROWS = [
  { size: '2', group: 'Small', braSizes: '30B, 32A, 34AA', weight: '150g', height: '11.5', width: '13.5', depth: '3' },
  { size: '3', group: 'Small', braSizes: '30C, 32B, 34A, 36AA', weight: '200g', height: '12', width: '14', depth: '3.5' },
  { size: '4', group: 'Small', braSizes: '30D, 32C, 34B, 36A', weight: '250g', height: '12.5', width: '14.5', depth: '3.5' },
  { size: '5', group: 'Medium', braSizes: '30DD, 32D, 34C, 36B, 38A', weight: '300g', height: '13', width: '15', depth: '4.5' },
  { size: '6', group: 'Medium', braSizes: '30E, 32DD, 34D, 36C, 38B', weight: '400g', height: '13.5', width: '15.5', depth: '5.5' },
  { size: '7', group: 'Medium', braSizes: '30F, 32E, 34DD, 36D, 38C', weight: '500g', height: '14.5', width: '17', depth: '6.5' },
  { size: '8', group: 'Medium', braSizes: '30FF, 32F, 34E, 36DD, 38D', weight: '600g', height: '15', width: '17.5', depth: '7' },
  { size: '9', group: 'Large', braSizes: '32FF, 34F, 36E, 38DD, 40D', weight: '700g', height: '16', width: '17.5', depth: '7.5' },
  { size: '10', group: 'Large', braSizes: '32G, 34FF, 36F, 38E, 40DD', weight: '800g', height: '16', width: '18', depth: '8' },
  { size: '11', group: 'Large', braSizes: '34G, 36FF, 38F, 40E, 42DD', weight: '900g', height: '17', width: '18', depth: '8.5' },
  { size: '12', group: 'Large', braSizes: '36G, 38FF, 40F, 42E, 44DD', weight: '1000g', height: '17.5', width: '18.5', depth: '9' },
];

export const SILICON_CHART_SIZES = SILICON_SIZE_CHART_ROWS.map((row) => ({
  code: `Size ${row.size}`,
  label: `Size ${row.size}`,
  hint: `${row.group} · ${row.weight} (${row.braSizes})`,
  stock: 5,
  originalPrice: 0,
  finalPrice: 0,
}));

const SIZE_CHART_START = '[[SIZE_CHART_JSON]]';
const SIZE_CHART_END = '[[/SIZE_CHART_JSON]]';

const normalizeChartRow = (row = {}) => ({
  size: String(row?.size ?? '').trim(),
  group: String(row?.group ?? '').trim(),
  braSizes: String(row?.braSizes ?? '').trim(),
  weight: String(row?.weight ?? '').trim(),
  height: String(row?.height ?? '').trim(),
  width: String(row?.width ?? '').trim(),
  depth: String(row?.depth ?? '').trim(),
});

export const parseInstructionsAndChart = (rawInstructions = '') => {
  const source = String(rawInstructions || '');
  const startIdx = source.indexOf(SIZE_CHART_START);
  const endIdx = source.indexOf(SIZE_CHART_END);

  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return { careText: source.trim(), chartRows: null };
  }

  const jsonStr = source.slice(startIdx + SIZE_CHART_START.length, endIdx).trim();
  const careText = `${source.slice(0, startIdx)}${source.slice(endIdx + SIZE_CHART_END.length)}`.trim();

  try {
    const parsed = JSON.parse(jsonStr);
    if (!Array.isArray(parsed)) {
      return { careText, chartRows: null };
    }
    const cleaned = parsed
      .map(normalizeChartRow)
      .filter((r) => r.size || r.group || r.braSizes);
    return { careText, chartRows: cleaned.length > 0 ? cleaned : null };
  } catch {
    return { careText, chartRows: null };
  }
};

export const serializeInstructionsAndChart = (careText = '', chartRows = null) => {
  const cleanCare = String(careText || '').trim();
  const cleanedRows = Array.isArray(chartRows)
    ? chartRows
        .map(normalizeChartRow)
        .filter((r) => r.size || r.group || r.braSizes)
    : [];

  if (cleanedRows.length > 0) {
    const block = `${SIZE_CHART_START}${JSON.stringify(cleanedRows)}${SIZE_CHART_END}`;
    return cleanCare ? `${cleanCare}\n${block}` : block;
  }
  return cleanCare || null;
};

export const DEFAULT_CARE_INSTRUCTIONS = `Daily Cleaning: Wash gently with mild lukewarm soapy water and pat dry with a soft towel.
Compatible Fit: Designed for mastectomy pocket bras and supportive everyday bras.
Safe Storage: Store inside the provided cradle box when not in use to keep its natural contour intact.
Precaution: Keep away from sharp objects, pins, and direct heat.`;

export const isUndergarmentCategory = (catName = '', title = '') => {
  const combined = `${catName || ''} ${title || ''}`;
  return /(under\s*garment|undergarment|lingerie|\bbra\b|inner\s*wear)/i.test(combined);
};

export const isSiliconCategory = (catName = '', title = '') => {
  return /silicon/i.test(catName || '') || /silicone\s*breast\s*form/i.test(title || '');
};

export const hasCustomSizePricing = (sizePricing) => {
  return (
    Array.isArray(sizePricing) &&
    sizePricing.some((t) => Number(t?.finalPrice) > 0 || Number(t?.originalPrice) > 0)
  );
};

export const hasPerSizeStock = (sizePricing) => {
  return (
    Array.isArray(sizePricing) &&
    sizePricing.some((t) => t?.stock !== undefined && t?.stock !== null && t?.stock !== '')
  );
};

export const computeTotalStockFromSizes = (sizeEntries, fallbackStock = 0) => {
  if (hasPerSizeStock(sizeEntries)) {
    return sizeEntries.reduce(
      (sum, t) => sum + Math.max(0, Math.floor(Number(t?.stock) || 0)),
      0
    );
  }
  return Math.max(0, Math.floor(Number(fallbackStock) || 0));
};

export const getPresetKeyForCategory = (catName = '', title = '') => {
  if (isSiliconCategory(catName, title)) return 'silicon';
  if (isUndergarmentCategory(catName, title)) return 'undergarments';
  return 'clothing';
};

export const getPresetSizes = (presetKey) => {
  if (presetKey === 'silicon') return SILICON_SIZE_TIERS.map((t) => ({ ...t }));
  if (presetKey === 'silicon-numeric') return SILICON_CHART_SIZES.map((t) => ({ ...t }));
  if (presetKey === 'undergarments') return UNDERGARMENT_SIZES.map((t) => ({ ...t, stock: 5, originalPrice: 0, finalPrice: 0 }));
  return CLOTHING_SIZES.map((t) => ({ ...t, stock: 5, originalPrice: 0, finalPrice: 0 }));
};

export const detectPresetKeyFromSizes = (sizeEntries, catName = '', title = '') => {
  if (Array.isArray(sizeEntries) && sizeEntries.length > 0) {
    const codes = sizeEntries.map((s) => String(s?.code || s?.label || '').trim());
    if (codes.some((c) => /^size\s*\d{1,2}$/i.test(c))) {
      return 'silicon-numeric';
    }
    if (codes.some((c) => /^(32|34|36|38|40|42|44|46|48|50|52)$/.test(c))) {
      return 'undergarments';
    }
    if (codes.some((c) => /^(Small|Medium|Large)$/i.test(c))) {
      return 'silicon';
    }
    return 'clothing';
  }
  return getPresetKeyForCategory(catName, title);
};

