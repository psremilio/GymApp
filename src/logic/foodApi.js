const OFF_PRODUCT_FIELDS = [
  'code',
  'product_name',
  'product_name_en',
  'brands',
  'serving_size',
  'image_front_small_url',
  'image_front_thumb_url',
  'nutriments',
].join(',');

const OFF_BASE_URL = 'https://world.openfoodfacts.org';

const roundValue = (value, digits = 1) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Number(numeric.toFixed(digits));
};

const normalizeBarcode = (value = '') => value.replace(/\D/g, '');

const pickFirstNumber = (nutriments, keys) => {
  for (const key of keys) {
    const value = nutriments?.[key];
    if (value !== undefined && value !== null && value !== '') {
      const numeric = Number(value);
      if (Number.isFinite(numeric)) return numeric;
    }
  }
  return 0;
};

const pickFirstText = (...values) => values.find((value) => typeof value === 'string' && value.trim().length > 0)?.trim() || '';

const mapMicros = (nutriments) => {
  const magnesium = pickFirstNumber(nutriments, ['magnesium_serving', 'magnesium_100g']);
  const zinc = pickFirstNumber(nutriments, ['zinc_serving', 'zinc_100g']);

  return {
    ...(magnesium > 0 ? { mg: roundValue(magnesium, 2) } : {}),
    ...(zinc > 0 ? { zn: roundValue(zinc, 2) } : {}),
  };
};

const buildServingMeta = (product) => {
  const nutriments = product?.nutriments || {};
  const hasServingValues = [
    nutriments['energy-kcal_serving'],
    nutriments.proteins_serving,
    nutriments.carbohydrates_serving,
    nutriments.fat_serving,
  ].some((value) => Number.isFinite(Number(value)));

  return hasServingValues
    ? {
        label: pickFirstText(product.serving_size, '1 serving'),
        suffix: 'serving',
      }
    : {
        label: '100g',
        suffix: '100g',
      };
};

export const normalizeOpenFoodFactsProduct = (product) => {
  if (!product) return null;

  const barcode = normalizeBarcode(product.code || '');
  const name = pickFirstText(product.product_name, product.product_name_en);
  if (!name) return null;

  const brand = pickFirstText(product.brands);
  const displayName = brand ? `${brand} ${name}` : name;
  const nutriments = product.nutriments || {};
  const servingMeta = buildServingMeta(product);
  const suffix = servingMeta.suffix;

  const kcal = pickFirstNumber(nutriments, [`energy-kcal_${suffix}`, 'energy-kcal_100g', 'energy-kcal']);
  const protein = pickFirstNumber(nutriments, [`proteins_${suffix}`, 'proteins_100g']);
  const carbs = pickFirstNumber(nutriments, [`carbohydrates_${suffix}`, 'carbohydrates_100g']);
  const fat = pickFirstNumber(nutriments, [`fat_${suffix}`, 'fat_100g']);

  return {
    id: barcode ? `off-${barcode}` : `off-${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    barcode,
    name: displayName,
    brand,
    kcal: roundValue(kcal),
    p: roundValue(protein),
    c: roundValue(carbs),
    f: roundValue(fat),
    micros: mapMicros(nutriments),
    tags: ['open-food-facts', 'online'],
    source: 'Open Food Facts',
    servingLabel: servingMeta.label,
    imageUrl: pickFirstText(product.image_front_small_url, product.image_front_thumb_url),
  };
};

const parseJson = async (response) => {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
};

export const fetchFoodByBarcode = async (rawBarcode) => {
  const barcode = normalizeBarcode(rawBarcode);
  if (barcode.length < 8) {
    throw new Error('ungueltiger-barcode');
  }

  const url = `${OFF_BASE_URL}/api/v2/product/${barcode}.json?fields=${OFF_PRODUCT_FIELDS}`;
  const data = await parseJson(await fetch(url));
  if (!data?.product) return null;
  return normalizeOpenFoodFactsProduct({ ...data.product, code: barcode });
};

export const searchFoodsByQuery = async (query) => {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    search_terms: trimmed,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: '8',
    fields: OFF_PRODUCT_FIELDS,
  });

  const data = await parseJson(await fetch(`${OFF_BASE_URL}/cgi/search.pl?${params.toString()}`));
  const products = Array.isArray(data?.products) ? data.products : [];

  return products
    .map(normalizeOpenFoodFactsProduct)
    .filter(Boolean);
};

export const isBarcodeQuery = (value = '') => normalizeBarcode(value).length >= 8;
export const cleanBarcode = normalizeBarcode;
