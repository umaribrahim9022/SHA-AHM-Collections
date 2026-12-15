// Shared Pakistan City-Wise Delivery & Free Shipping Rules
export const FREE_SHIPPING_THRESHOLD = 5000; // Rs. 5,000+ order unlocks FREE delivery
export const FREE_SHIPPING_MIN_ITEMS = 3; // 3+ items also unlocks FREE delivery
export const TWIN_CITIES_SHIPPING_FEE = 180; // Islamabad / Rawalpindi (Rs. 150–200 bracket)
export const OTHER_CITIES_SHIPPING_FEE = 280; // Lahore, Karachi, Faisalabad, Multan & all other cities (Rs. 250–300 bracket)

export const POPULAR_PAKISTAN_CITIES = [
  'Islamabad',
  'Rawalpindi',
  'Lahore',
  'Karachi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Sialkot',
  'Gujranwala',
  'Quetta',
  'Bahawalpur',
  'Sargodha',
  'Hyderabad',
  'Abbottabad',
];

const TWIN_CITIES_ALIASES = [
  'islamabad',
  'isb',
  'rawalpindi',
  'rwp',
  'pindi',
  'bahria town rawalpindi',
  'dha islamabad',
  'chaklala',
  'taxila',
  'wah cantt',
];

export const isTwinCity = (city = '') => {
  const normalized = String(city || '').trim().toLowerCase();
  if (!normalized) return false;
  return TWIN_CITIES_ALIASES.some((alias) => normalized.includes(alias));
};

/**
 * Calculates shipping fee & free-shipping progress based on order amount and city.
 * - Orders >= FREE_SHIPPING_THRESHOLD (Rs. 5,000) get FREE delivery across Pakistan.
 * - Islamabad / Rawalpindi: Rs. 180
 * - Other cities (Lahore, Karachi, etc.): Rs. 280
 */
export const calculateShippingDetails = ({ subtotal = 0, city = '', itemCount = 0 } = {}) => {
  const cleanSubtotal = Math.max(0, Number(subtotal) || 0);
  const cleanItemCount = Math.max(0, Number(itemCount) || 0);
  const amountRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - cleanSubtotal);
  const itemsRemaining = Math.max(0, FREE_SHIPPING_MIN_ITEMS - cleanItemCount);
  const isFreeByAmount = cleanSubtotal >= FREE_SHIPPING_THRESHOLD && cleanSubtotal > 0;
  const isFreeByItems = cleanItemCount >= FREE_SHIPPING_MIN_ITEMS && cleanSubtotal > 0;
  const isFreeShipping = isFreeByAmount || isFreeByItems;
  const twinCity = isTwinCity(city);

  const baseRate = twinCity ? TWIN_CITIES_SHIPPING_FEE : OTHER_CITIES_SHIPPING_FEE;
  const shippingFee = cleanSubtotal === 0 ? 0 : isFreeShipping ? 0 : baseRate;

  const progressPercent = isFreeShipping
    ? 100
    : Math.min(
        100,
        Math.max(
          Math.round((cleanSubtotal / FREE_SHIPPING_THRESHOLD) * 100),
          Math.round((cleanItemCount / FREE_SHIPPING_MIN_ITEMS) * 100)
        )
      );

  const itemsNeeded = isFreeShipping ? 0 : Math.max(1, itemsRemaining || 1);

  return {
    threshold: FREE_SHIPPING_THRESHOLD,
    minItems: FREE_SHIPPING_MIN_ITEMS,
    amountRemaining,
    itemsRemaining,
    isFreeByAmount,
    isFreeByItems,
    isFreeShipping,
    progressPercent,
    shippingFee,
    baseRate,
    isTwinCity: twinCity,
    cityZoneLabel: twinCity ? 'Islamabad / Rawalpindi' : city?.trim() ? city.trim() : 'Standard Nationwide',
    itemsNeeded,
  };
};
