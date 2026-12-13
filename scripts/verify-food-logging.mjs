import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const APP_URL = process.env.GYMAPP_URL || process.env.GYM_APP_URL || 'http://localhost:8090';
const CHANNEL = process.env.PLAYWRIGHT_CHANNEL || 'chrome';
const FOOD_SEARCH_PLACEHOLDER = 'z. B. Skyr, Hähnchenbrust oder 3274080005003';
const MOBILE_NUTRITION_SCREENSHOT_PATH = path.join(os.tmpdir(), 'gymapp-nutrition-log-mobile.png');
const SEEDED_PRODUCT_BARCODE = '3017620422003';
const STRICT_PRODUCT_SEARCH_QUERY = 'testmarke pudding';
const PARTIAL_PRODUCT_SEARCH_QUERY = 'falschemarke protein pudding';
const PARTIAL_SAVED_FOOD_SEARCH_QUERY = 'whey protein pudding';
const UNMATCHED_PRODUCT_SEARCH_QUERY = 'phantomprodukt';
const COMPOUND_PRODUCT_SEARCH_QUERY = 'muller milchreis';
const COMPACT_SEEDED_PRODUCT_SEARCH_QUERY = 'mullermilchreis';
const SEED_SEARCH_FALLBACK_QUERY = 'ja milchreis';
const PRODUCT_WITH_LOCAL_ALIAS_QUERY = 'barilla spaghetti';
const COMPOUND_TOKEN_PRODUCT_SEARCH_QUERY = 'testmarke nussriegel';
const REGIONAL_PRODUCT_SEARCH_QUERY = 'milka joghurt';
const SEEDED_PRODUCT_EXTRA_TERM_QUERY = 'milka joghurt erdbeer';
const BRAND_ANCHORED_NEAR_PRODUCT_SEARCH_QUERY = 'milka joghurt himbeer';
const PRODUCT_ALIAS_MODIFIER_SEARCH_QUERY = 'skyr vanille';
const BROWSER_PROXY_PRODUCT_SEARCH_QUERY = 'proxyonly pudding';
const GENERIC_PROTEIN_PUDDING_QUERY = 'protein pudding';
const DUPLICATE_PRODUCT_SEARCH_QUERY = 'barilla pesto';
const TWO_TERM_BRAND_PRODUCT_SEARCH_QUERY = 'ehrmann pudding';
const BRAND_VARIANT_PRODUCT_SEARCH_QUERY = 'high protein pudding ehrmann';
const MIDDLE_BRAND_PRODUCT_SEARCH_QUERY = 'pudding ehrmann vanille';
const LOCALIZED_PRODUCT_NAME_SEARCH_QUERY = 'ehrmann pudding kirsche';
const GERMAN_PRODUCT_ALIAS_SEARCH_QUERY = 'ehrmann eiweiss pudding';
const GERMAN_FLAVOR_PRODUCT_ALIAS_SEARCH_QUERY = 'ehrmann eiweiss pudding schoko';
const GERMAN_CARAMEL_FLAVOR_PRODUCT_SEARCH_QUERY = 'ehrmann eiweiss pudding karamell';
const EHRMANN_SEEDED_CHOCOLATE_QUERY = 'ehrmann high protein pudding schoko';
const REWE_CHOCOLATE_PROTEIN_PUDDING_QUERY = 'rewe high protein pudding schoko';
const MULLER_STRAWBERRY_MILK_RICE_QUERY = 'muller milchreis erdbeer';
const FANTA_ZERO_QUERY = 'fanta zero';
const DR_OETKER_PUDDING_QUERY = 'dr oetker pudding';
const MONSTER_ENERGY_QUERY = 'monster energy';
const JA_PROTEIN_PUDDING_QUERY = 'ja protein pudding';
const BIFI_ROLL_QUERY = 'bifi roll';
const RELEVANCE_FIRST_PRODUCT_SEARCH_QUERY = 'kinder pingui';
const GENERIC_PROTEIN_BAR_SEARCH_QUERY = 'protein bar';
const GERMAN_PROTEIN_BAR_SEARCH_QUERY = 'eiweissriegel';
const AMBIGUOUS_PREFIX_PRODUCT_SEARCH_QUERY = 'chocolate protein bar';
const SHORT_POPULAR_PRODUCT_SEARCH_QUERY = 'monte';
const GERMAN_UMLAUT_PRODUCT_SEARCH_QUERY = 'mueller joghurt erdbeere';
const CUSTOM_SAVED_FOOD_NAME = 'Hüttenkäse Spezial';
const CUSTOM_SAVED_FOOD_QUERY = 'huettenkaese spezial';

const seededNutellaProduct = {
  code: SEEDED_PRODUCT_BARCODE,
  product_name: 'Nutella',
  product_name_en: 'Nutella',
  brands: 'Nutella',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 539,
    proteins_100g: 6.3,
    carbohydrates_100g: 57.5,
    fat_100g: 30.9,
    salt_100g: 0.1,
    magnesium_100g: 62,
    zinc_100g: 0.8,
  },
};

const strictSearchProduct = {
  code: '4001234567890',
  product_name: 'High Protein Pudding',
  product_name_en: 'High Protein Pudding',
  brands: 'Testmarke',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 96,
    proteins_100g: 10,
    carbohydrates_100g: 8.2,
    fat_100g: 2.1,
    salt_100g: 0.32,
  },
};

const unrelatedApiProduct = {
  code: '6111246721261',
  product_name: 'Fromage Blanc Nature',
  brands: 'Milky Food Professional',
  nutriments: {
    'energy-kcal_100g': 74,
    proteins_100g: 7,
    carbohydrates_100g: 5,
    fat_100g: 2,
  },
};

const regionalProduct = {
  code: '4025700001450',
  product_name: 'Schokolade Joghurt',
  product_name_en: 'Chocolate Yogurt',
  brands: 'Milka',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 566,
    proteins_100g: 5.7,
    carbohydrates_100g: 52,
    fat_100g: 36,
    salt_100g: 0.24,
  },
};

const seededProductExtraTermMatch = {
  code: '4025700001467',
  product_name: 'Joghurt Erdbeer',
  product_name_en: 'Strawberry Yogurt',
  brands: 'Milka',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 548,
    proteins_100g: 5.9,
    carbohydrates_100g: 54,
    fat_100g: 34,
    salt_100g: 0.23,
  },
};

const brandAnchoredNearProduct = {
  code: '7622201768999',
  product_name: 'Joghurt Himbeere',
  product_name_en: 'Yogurt Raspberry',
  brands: 'Milka',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 540,
    proteins_100g: 5.4,
    carbohydrates_100g: 56,
    fat_100g: 32,
    salt_100g: 0.26,
  },
};

const conflictingFlavorBrandProduct = {
  code: '4025700001459',
  product_name: 'Schokolade Joghurt',
  product_name_en: 'Chocolate Yogurt',
  brands: 'Milka',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 566,
    proteins_100g: 5.7,
    carbohydrates_100g: 52,
    fat_100g: 36,
    salt_100g: 0.24,
  },
};

const compoundNameProduct = {
  code: '40255699',
  product_name: 'Milchreis Klassik',
  product_name_en: 'Rice Pudding Classic',
  brands: 'Muller',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 112,
    proteins_100g: 3.3,
    carbohydrates_100g: 18,
    fat_100g: 2.6,
    salt_100g: 0.13,
  },
};

const seedSearchFallbackProduct = {
  code: '4337256770200',
  product_name: 'Milchreis Classic',
  product_name_en: 'Rice Pudding Classic',
  brands: 'ja!',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 113,
    proteins_100g: 3.1,
    carbohydrates_100g: 19,
    fat_100g: 2.4,
    salt_100g: 0.12,
  },
};

const productWithLocalAlias = {
  code: '8076800195057',
  product_name: 'Spaghetti N.5',
  product_name_en: 'Spaghetti N.5',
  brands: 'Barilla',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 359,
    proteins_100g: 12.8,
    carbohydrates_100g: 70.9,
    fat_100g: 2,
    salt_100g: 0.013,
  },
};

const compoundTokenProduct = {
  code: '4001234567891',
  product_name: 'Nuss Riegel',
  product_name_en: 'Nut Bar',
  brands: 'Testmarke',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 421,
    proteins_100g: 9.4,
    carbohydrates_100g: 46,
    fat_100g: 21,
    salt_100g: 0.22,
  },
};

const productWithAliasModifier = {
  code: '3023290030608',
  product_name: 'Skyr Vanille',
  product_name_en: 'Skyr Vanilla',
  brands: 'Siggis',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 89,
    proteins_100g: 9.5,
    carbohydrates_100g: 10,
    fat_100g: 0.2,
    salt_100g: 0.11,
  },
};

const brandVariantProduct = {
  code: '4002971247602',
  product_name: 'High Protein Pudding Vanille',
  product_name_en: 'High Protein Pudding Vanilla',
  brands: 'Ehrmann',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 76,
    proteins_100g: 10,
    carbohydrates_100g: 5.5,
    fat_100g: 1.5,
    salt_100g: 0.18,
  },
};

const localizedNameProduct = {
  code: '4002971280308',
  product_name_de: 'High Protein Pudding Kirsche',
  product_name: 'Dessert',
  product_name_en: 'High Protein Pudding Cherry',
  generic_name_de: 'Proteinpudding Kirsche',
  brands: 'Ehrmann',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 79,
    proteins_100g: 10,
    carbohydrates_100g: 6,
    fat_100g: 1.5,
    salt_100g: 0.2,
  },
};

const englishFlavorProduct = {
  code: '4002971243703',
  product_name: 'High Protein Pudding Chocolate',
  product_name_en: 'High Protein Pudding Chocolate',
  brands: 'Ehrmann',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 78,
    proteins_100g: 10,
    carbohydrates_100g: 5.8,
    fat_100g: 1.5,
    salt_100g: 0.2,
  },
};

const caramelFlavorProduct = {
  code: '4002971280310',
  product_name: 'High Protein Pudding Caramel',
  product_name_en: 'High Protein Pudding Caramel',
  brands: 'Ehrmann',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 80,
    proteins_100g: 10,
    carbohydrates_100g: 6.2,
    fat_100g: 1.5,
    salt_100g: 0.2,
  },
};

const reweChocolateProteinPuddingProduct = {
  code: '4337256382564',
  product_name: 'High-Protein-Pudding - Schoko',
  product_name_en: 'High Protein Pudding Chocolate',
  brands: 'REWE Beste Wahl',
  serving_size: '200 g',
  countries_tags: ['en:germany'],
  stores_tags: ['rewe'],
  nutriments: {
    'energy-kcal_100g': 75.5,
    proteins_100g: 10,
    carbohydrates_100g: 5.1,
    fat_100g: 1.5,
    salt_100g: 0.2,
  },
};

const mullerStrawberryMilkRiceProduct = {
  code: '40255613',
  product_name: 'Muller Milch Reis Erdbeere',
  product_name_en: 'Muller Rice Pudding Strawberry',
  brands: 'Muller',
  serving_size: '200 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 102.1,
    proteins_100g: 2.9,
    carbohydrates_100g: 17.9,
    fat_100g: 2.1,
    salt_100g: 0.24,
  },
};

const fantaZeroProduct = {
  code: '54491397',
  product_name: 'Fanta zero sugar orange',
  product_name_en: 'Fanta Zero Orange',
  brands: 'Fanta',
  serving_size: '500 ml',
  countries_tags: ['en:germany', 'en:switzerland'],
  nutriments: {
    'energy-kcal_100g': 3,
    proteins_100g: 0,
    carbohydrates_100g: 0.4,
    fat_100g: 0,
    salt_100g: 0,
  },
};

const drOetkerProteinPuddingProduct = {
  code: '4023600013498',
  product_name: 'High Protein Pudding Bourbon Vanille',
  product_name_en: 'High Protein Pudding Bourbon Vanilla',
  brands: 'Dr. Oetker',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 79,
    proteins_100g: 10,
    carbohydrates_100g: 6.1,
    fat_100g: 1.4,
    salt_100g: 0.19,
  },
};

const monsterEnergyProduct = {
  code: '5060337504072',
  product_name: 'Monster Energy',
  product_name_en: 'Monster Energy',
  brands: 'Monster energy',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 37,
    proteins_100g: 0,
    carbohydrates_100g: 9.4,
    fat_100g: 0,
    salt_100g: 0.2,
  },
};

const jaProteinPuddingProduct = {
  code: '4337527655564',
  product_name: 'High Protein Pudding Schokolade',
  product_name_en: 'High Protein Pudding Chocolate',
  brands: 'JA!',
  serving_size: '200 g',
  countries_tags: ['en:germany'],
  stores_tags: ['rewe'],
  nutriments: {
    'energy-kcal_100g': 76,
    proteins_100g: 10,
    carbohydrates_100g: 5.1,
    fat_100g: 1.5,
    salt_100g: 0.22,
  },
};

const bifiRollProduct = {
  code: '4251097410289',
  product_name: 'Bifi roll',
  product_name_en: 'Bifi roll',
  brands: 'Bifi',
  serving_size: '1 serving',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 482,
    proteins_100g: 14,
    carbohydrates_100g: 31,
    fat_100g: 34,
    salt_100g: 2.3,
  },
};

const browserProxyProduct = {
  code: '4001234567894',
  product_name: 'Pudding Vanille',
  product_name_en: 'Pudding Vanilla',
  brands: 'ProxyOnly',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 88,
    proteins_100g: 8.8,
    carbohydrates_100g: 9.1,
    fat_100g: 1.6,
    salt_100g: 0.2,
  },
};

const genericProteinPuddingPowderProduct = {
  code: '4001234567895',
  product_name: 'Protein Pudding',
  product_name_en: 'Protein Pudding',
  brands: '',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 360,
    proteins_100g: 75,
    carbohydrates_100g: 4.3,
    fat_100g: 4.7,
    salt_100g: 0.1,
  },
};

const readyProteinPuddingProduct = {
  code: '4056489472261',
  product_name: 'High Protein Pudding Haselnuss',
  product_name_en: 'High Protein Pudding Hazelnut',
  brands: 'Milbona',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  stores_tags: ['lidl'],
  nutriments: {
    'energy-kcal_100g': 77,
    proteins_100g: 10,
    carbohydrates_100g: 5.8,
    fat_100g: 1.5,
    salt_100g: 0.19,
  },
};

const duplicatePestoProduct = {
  code: '8076809513753',
  product_name: 'Pesto',
  product_name_en: 'Pesto',
  brands: 'Barilla',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 482,
    proteins_100g: 4.6,
    carbohydrates_100g: 7.8,
    fat_100g: 46,
    salt_100g: 3.1,
  },
};

const duplicatePestoProductAltBarcode = {
  ...duplicatePestoProduct,
  code: '8076809513760',
};

const variantPestoProduct = {
  code: '8076809529006',
  product_name: 'Pesto Rustico Pomodori Secchi',
  product_name_en: 'Pesto Rustico Sun-Dried Tomato',
  brands: 'Barilla',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 285,
    proteins_100g: 4.9,
    carbohydrates_100g: 10,
    fat_100g: 24,
    salt_100g: 2.9,
  },
};

const exactProteinBarProduct = {
  code: '4001234567892',
  product_name: 'Protein Bar Chocolate',
  product_name_en: 'Protein Bar Chocolate',
  brands: 'Testmarke',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 365,
    proteins_100g: 32,
    carbohydrates_100g: 31,
    fat_100g: 12,
    salt_100g: 0.42,
  },
};

const seededGenericProteinBarProduct = {
  code: '4058172969362',
  product_name: 'Proteinriegel 50% - Crispy Stracciatella',
  product_name_en: 'Protein Bar 50% Crispy Stracciatella',
  brands: 'profitness',
  serving_size: '45 g',
  nutriments: {
    'energy-kcal_100g': 381,
    proteins_100g: 51.3,
    carbohydrates_100g: 30,
    fat_100g: 11,
    salt_100g: 0.5,
  },
};

const ambiguousPrefixProduct = {
  code: '4001234567893',
  product_name: 'Protein Pasta',
  product_name_en: 'Protein Pasta',
  brands: 'Barilla',
  serving_size: '100 g',
  nutriments: {
    'energy-kcal_100g': 352,
    proteins_100g: 15,
    carbohydrates_100g: 62,
    fat_100g: 2.8,
    salt_100g: 0.01,
  },
};

const popularGermanShortProduct = {
  code: '4014500036830',
  product_name: 'Monte MAXI',
  product_name_en: 'Monte MAXI',
  brands: 'Zott Monte',
  serving_size: '100 g',
  countries_tags: ['en:germany', 'en:austria'],
  stores_tags: ['rewe', 'edeka'],
  nutriments: {
    'energy-kcal_100g': 174,
    proteins_100g: 2.8,
    carbohydrates_100g: 18,
    fat_100g: 10,
    salt_100g: 0.15,
  },
};

const ambiguousGlobalShortProduct = {
  code: '8004880810058',
  product_name: 'Monte Regale Italian Spaghetti',
  product_name_en: 'Monte Regale Italian Spaghetti',
  brands: 'Monte Regale',
  serving_size: '100 g',
  countries_tags: ['en:morocco'],
  nutriments: {
    'energy-kcal_100g': 351,
    proteins_100g: 12,
    carbohydrates_100g: 72,
    fat_100g: 1.5,
    salt_100g: 0.02,
  },
};

const germanUmlautProduct = {
  code: '4002701001001',
  product_name_de: 'Joghurt Erdbeere',
  product_name: 'Joghurt Erdbeere',
  product_name_en: 'Strawberry Yogurt',
  brands: 'Müller',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 104,
    proteins_100g: 3.8,
    carbohydrates_100g: 14,
    fat_100g: 3.2,
    salt_100g: 0.13,
  },
};

const germanUmlautPartialProduct = {
  code: '4002701001002',
  product_name_de: 'Joghurt Banane',
  product_name: 'Joghurt Banane',
  product_name_en: 'Banana Yogurt',
  brands: 'Müller',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 106,
    proteins_100g: 3.7,
    carbohydrates_100g: 15,
    fat_100g: 3.1,
    salt_100g: 0.13,
  },
};

const relevanceFirstProduct = {
  code: '4008400290423',
  product_name: 'Kinder Pingui',
  product_name_en: 'Kinder Pingui',
  brands: 'Kinder',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  stores_tags: ['rewe', 'edeka'],
  nutriments: {
    'energy-kcal_100g': 420,
    proteins_100g: 6.8,
    carbohydrates_100g: 34,
    fat_100g: 28,
    salt_100g: 0.25,
  },
};

const popularityDistractorProduct = {
  code: '4008400123456',
  product_name: 'Kinder Schokolade',
  product_name_en: 'Kinder Chocolate',
  brands: 'Kinder',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 566,
    proteins_100g: 8.7,
    carbohydrates_100g: 53,
    fat_100g: 35,
    salt_100g: 0.31,
  },
};

const genericOnlyRelevanceDistractorProduct = {
  code: '4008400999999',
  product_name: 'Milky Food Professional',
  product_name_en: 'Milky Food Professional',
  generic_name: 'Kinder Pingui Dessert',
  brands: 'Foodservice',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 390,
    proteins_100g: 4.2,
    carbohydrates_100g: 41,
    fat_100g: 22,
    salt_100g: 0.4,
  },
};

const partialIdentityGenericDistractorProduct = {
  code: '4008400888888',
  product_name: 'Kinder Dessert Snack',
  product_name_en: 'Kinder Dessert Snack',
  generic_name: 'Pingui Dessert',
  brands: 'Kinder',
  serving_size: '100 g',
  countries_tags: ['en:germany'],
  nutriments: {
    'energy-kcal_100g': 455,
    proteins_100g: 6.1,
    carbohydrates_100g: 38,
    fat_100g: 30,
    salt_100g: 0.32,
  },
};

const fail = (message) => {
  throw new Error(message);
};

const expectVisible = async (locator, label, timeout = 5000) => {
  try {
    await locator.waitFor({ state: 'visible', timeout });
  } catch {
    fail(`${label} ist nicht sichtbar.`);
  }
};

const expectHidden = async (locator, label, timeout = 5000) => {
  try {
    await locator.waitFor({ state: 'hidden', timeout });
  } catch {
    fail(`${label} sollte nicht sichtbar sein.`);
  }
};

const closeFirstLaunchOnboarding = async (page, label = 'First-launch') => {
  await expectVisible(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding`);
  await expectVisible(page.getByLabel('Profil einrichten, Schritt 1 von 3: Profil & Ziel', { exact: true }), `${label} Onboarding Schrittanzeige`);
  await page.getByRole('button', { name: 'Profil-Dialog schließen' }).click();
  await expectHidden(page.getByText('Ziele einrichten', { exact: true }), `${label} Onboarding nach Schließen`);
};

const expectAnyVisible = async (locator, label, timeout = 5000) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const count = await locator.count();
    for (let index = 0; index < count; index += 1) {
      if (await locator.nth(index).isVisible()) return;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  fail(`${label} ist nicht sichtbar.`);
};

const expectNoHorizontalOverflow = async (page, label) => {
  const overflow = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return Math.max(root.scrollWidth - root.clientWidth, body.scrollWidth - body.clientWidth);
  });

  if (overflow > 2) {
    fail(`${label} hat horizontalen Overflow: ${overflow}px.`);
  }
};

const fillInputLikeUser = async (locator, value, label) => {
  await locator.click();
  await locator.fill('');
  await locator.pressSequentially(value, { delay: 8 });
  const currentValue = await locator.inputValue();
  if (currentValue !== value) {
    fail(`${label} wurde nicht korrekt eingegeben. Erwartet: ${value}, erhalten: ${currentValue}`);
  }
};

const expectLocatorText = async (locator, expected, blocked, label) => {
  const text = await locator.innerText();
  if (!text.includes(expected)) {
    fail(`${label} enthaelt nicht "${expected}". Erhalten: ${text}`);
  }
  if (blocked && text.includes(blocked)) {
    fail(`${label} enthaelt noch "${blocked}". Erhalten: ${text}`);
  }
};

const observedOpenFoodFactsProductSearchRequests = [];

const mockOpenFoodFactsProductSearch = async (page) => {
  const handleProductSearchRoute = async (route) => {
    const requestUrl = route.request().url();
    const proxiedSearchUrl = requestUrl.includes('corsproxy.io/?')
      ? decodeURIComponent(new URL(requestUrl).search.slice(1))
      : requestUrl;
    const parsedUrl = new URL(proxiedSearchUrl);
    const searchTerm = (parsedUrl.searchParams.get('search_terms') || parsedUrl.searchParams.get('q') || '').toLowerCase();
    const brandTag = (parsedUrl.searchParams.get('tag_0') || parsedUrl.searchParams.get('brands_tags') || '').toLowerCase();
    const sortBy = (parsedUrl.searchParams.get('sort_by') || '').toLowerCase();
    const callbackName = parsedUrl.searchParams.get('callback');
    const isLegacySearchRequest = proxiedSearchUrl.includes('/cgi/search.pl');
    const isSearchIndexRequest = proxiedSearchUrl.includes('search.openfoodfacts.org/search');
    const isApiSearchRequest = proxiedSearchUrl.includes('/api/v2/search');
    const isProductSearchRequest = isLegacySearchRequest || isSearchIndexRequest || isApiSearchRequest;
    if (isProductSearchRequest) {
      observedOpenFoodFactsProductSearchRequests.push({
        searchTerm,
        hasCallback: Boolean(callbackName),
        url: requestUrl,
        proxiedUrl: proxiedSearchUrl,
      });
    }
    const responseHeaders = {
      'access-control-allow-origin': '*',
      'content-type': 'application/json',
    };

    const fulfillProductSearch = async (products) => {
      await route.fulfill({
        status: 200,
        headers: {
          ...responseHeaders,
          'content-type': callbackName ? 'text/javascript' : 'application/json',
        },
        body: isSearchIndexRequest
          ? JSON.stringify({ hits: products })
          : callbackName
            ? `${callbackName}(${JSON.stringify({ products })});`
            : JSON.stringify({ products }),
      });
    };

    if (requestUrl.includes(`/api/v2/product/${SEEDED_PRODUCT_BARCODE}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: seededNutellaProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${seededGenericProteinBarProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: seededGenericProteinBarProduct }),
      });
      return;
    }

    if (requestUrl.includes('/api/v2/product/4056489491248.json')) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: productWithAliasModifier }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${productWithLocalAlias.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: productWithLocalAlias }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${duplicatePestoProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: duplicatePestoProduct }),
      });
      return;
    }

    if (
      requestUrl.includes('/api/v2/product/8076809523547.json') ||
      requestUrl.includes('/api/v2/product/8076809545396.json')
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: variantPestoProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${compoundNameProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: compoundNameProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${seedSearchFallbackProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ status: 0, product: null }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${regionalProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: regionalProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${popularGermanShortProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: popularGermanShortProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${relevanceFirstProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: relevanceFirstProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${brandVariantProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: brandVariantProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${englishFlavorProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: englishFlavorProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${reweChocolateProteinPuddingProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: reweChocolateProteinPuddingProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${mullerStrawberryMilkRiceProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: mullerStrawberryMilkRiceProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${fantaZeroProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: fantaZeroProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${drOetkerProteinPuddingProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: drOetkerProteinPuddingProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${monsterEnergyProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: monsterEnergyProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${jaProteinPuddingProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: jaProteinPuddingProduct }),
      });
      return;
    }

    if (requestUrl.includes(`/api/v2/product/${bifiRollProduct.code}.json`)) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ product: bifiRollProduct }),
      });
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(SEEDED_PRODUCT_EXTRA_TERM_QUERY) ||
        searchTerm.includes('milka joghurt strawberry')
      )
    ) {
      await fulfillProductSearch([regionalProduct, seededProductExtraTermMatch]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(BRAND_ANCHORED_NEAR_PRODUCT_SEARCH_QUERY) ||
        searchTerm.includes('milka joghurt raspberry')
      )
    ) {
      await fulfillProductSearch([conflictingFlavorBrandProduct, unrelatedApiProduct, brandAnchoredNearProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(REGIONAL_PRODUCT_SEARCH_QUERY)
    ) {
      if (isLegacySearchRequest || isSearchIndexRequest) {
        await fulfillProductSearch([regionalProduct]);
        return;
      }
      await fulfillProductSearch([]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(SHORT_POPULAR_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch(sortBy === 'popularity_key'
        ? [popularGermanShortProduct, ambiguousGlobalShortProduct]
        : [ambiguousGlobalShortProduct, popularGermanShortProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(RELEVANCE_FIRST_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch(isLegacySearchRequest && !sortBy
        ? [genericOnlyRelevanceDistractorProduct, partialIdentityGenericDistractorProduct, relevanceFirstProduct]
        : [popularityDistractorProduct, genericOnlyRelevanceDistractorProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(GERMAN_UMLAUT_PRODUCT_SEARCH_QUERY) ||
        searchTerm.includes('muller joghurt erdbeere') ||
        searchTerm.includes('mueller joghurt strawberry') ||
        searchTerm.includes('muller joghurt strawberry') ||
        (brandTag.includes('mueller') && searchTerm.includes('joghurt erdbeere')) ||
        (brandTag.includes('muller') && searchTerm.includes('joghurt erdbeere'))
      )
    ) {
      await fulfillProductSearch([germanUmlautPartialProduct, germanUmlautProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(PRODUCT_ALIAS_MODIFIER_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([productWithAliasModifier, unrelatedApiProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(BROWSER_PROXY_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([unrelatedApiProduct, browserProxyProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm === GENERIC_PROTEIN_PUDDING_QUERY
    ) {
      await fulfillProductSearch([genericProteinPuddingPowderProduct, readyProteinPuddingProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(DUPLICATE_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([
        duplicatePestoProduct,
        duplicatePestoProductAltBarcode,
        variantPestoProduct,
      ]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(LOCALIZED_PRODUCT_NAME_SEARCH_QUERY) ||
        searchTerm.includes('ehrmann pudding cherry')
      )
    ) {
      await fulfillProductSearch([unrelatedApiProduct, localizedNameProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
        brandTag.includes('proxyonly')
    ) {
      await fulfillProductSearch([]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        (searchTerm.includes('ehrmann protein pudding') && !searchTerm.includes('caramel')) ||
        searchTerm.includes(GERMAN_FLAVOR_PRODUCT_ALIAS_SEARCH_QUERY) ||
        searchTerm.includes('ehrmann protein pudding chocolate') ||
        (brandTag.includes('ehrmann') && searchTerm.includes('protein pudding chocolate'))
      )
    ) {
      await fulfillProductSearch(searchTerm.includes('chocolate')
        ? [unrelatedApiProduct, englishFlavorProduct]
        : [brandVariantProduct, unrelatedApiProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(GERMAN_CARAMEL_FLAVOR_PRODUCT_SEARCH_QUERY) ||
        searchTerm.includes('ehrmann protein pudding caramel') ||
        (brandTag.includes('ehrmann') && searchTerm.includes('protein pudding caramel'))
      )
    ) {
      await fulfillProductSearch([brandVariantProduct, caramelFlavorProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      brandTag.includes('ehrmann') &&
      (
        searchTerm.includes('pudding') ||
        searchTerm.includes('high protein pudding') ||
        searchTerm.includes('pudding vanille')
      )
    ) {
      await fulfillProductSearch([brandVariantProduct, unrelatedApiProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(AMBIGUOUS_PREFIX_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([ambiguousPrefixProduct, exactProteinBarProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(TWO_TERM_BRAND_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([unrelatedApiProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(BRAND_VARIANT_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([unrelatedApiProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(MIDDLE_BRAND_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([unrelatedApiProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(STRICT_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([strictSearchProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(COMPOUND_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([compoundNameProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(SEED_SEARCH_FALLBACK_QUERY) ||
        searchTerm.includes('ja rice pudding') ||
        (brandTag.includes('ja') && searchTerm.includes('milchreis'))
      )
    ) {
      await fulfillProductSearch([seedSearchFallbackProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(PRODUCT_WITH_LOCAL_ALIAS_QUERY)
    ) {
      await fulfillProductSearch([productWithLocalAlias]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(COMPOUND_TOKEN_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([compoundTokenProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      (
        searchTerm.includes(PARTIAL_SAVED_FOOD_SEARCH_QUERY) ||
        (brandTag.includes('whey') && searchTerm.includes('pudding'))
      )
    ) {
      await fulfillProductSearch([strictSearchProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(PARTIAL_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([strictSearchProduct]);
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes(UNMATCHED_PRODUCT_SEARCH_QUERY)
    ) {
      await fulfillProductSearch([unrelatedApiProduct]);
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(AMBIGUOUS_PREFIX_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [ambiguousPrefixProduct, exactProteinBarProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(TWO_TERM_BRAND_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [unrelatedApiProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(STRICT_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [unrelatedApiProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(COMPOUND_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [compoundNameProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(PRODUCT_WITH_LOCAL_ALIAS_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [unrelatedApiProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(COMPOUND_TOKEN_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [unrelatedApiProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(PARTIAL_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [strictSearchProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      searchTerm.includes(UNMATCHED_PRODUCT_SEARCH_QUERY)
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [unrelatedApiProduct] }),
      });
      return;
    }

    if (
      proxiedSearchUrl.includes('/api/v2/search') &&
      proxiedSearchUrl.toLowerCase().includes('nutella')
    ) {
      await route.fulfill({
        status: 200,
        headers: responseHeaders,
        body: JSON.stringify({ products: [] }),
      });
      return;
    }

    if (
      isProductSearchRequest &&
      searchTerm.includes('nutella')
    ) {
      await fulfillProductSearch([]);
      return;
    }

    if (isProductSearchRequest) {
      await fulfillProductSearch([]);
      return;
    }

    await route.continue();
  };

  await page.route('**/*openfoodfacts.org/**', handleProductSearchRoute);
  await page.route('**/*corsproxy.io/**', handleProductSearchRoute);
};

const main = async () => {
  const browser = await chromium.launch({ channel: CHANNEL, headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const logs = [];
  const mobileLogs = [];

  await mockOpenFoodFactsProductSearch(page);

  page.on('console', (message) => {
    if (['error', 'warning', 'warn'].includes(message.type())) {
      logs.push({ type: message.type(), text: message.text() });
    }
  });

  try {
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.evaluate(() => window.localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page);

    await expectVisible(page.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Home');
    await expectVisible(page.getByText(/Noch \d+ kcal bis zum Tagesziel\./), 'Home Hero Tagesziel-Restcopy');
    await expectHidden(page.getByText(/\d+ kcal offen für dein Tagesziel\./), 'Home alte Tagesziel-Restcopy');
    await expectVisible(page.getByRole('button', { name: 'Neues Training planen öffnen' }), 'Home Hero Planer-Label');
    await expectVisible(page.getByRole('button', { name: 'Ernährung erfassen öffnen' }), 'Home Hero Nutrition-Label');
    await expectHidden(page.getByRole('button', { name: 'Profil einrichten öffnen' }), 'Home Profilsetup-Label');
    await expectAnyVisible(page.getByRole('button', { name: 'Regenerationskarte öffnen' }), 'Home Recovery-Karten-Label');
    await expectVisible(page.getByRole('button', { name: 'Training mit Auswahl planen öffnen' }), 'Home Schnellzugriff Planer-Label');
    await expectVisible(page.getByRole('button', { name: 'Leistungsdaten öffnen' }), 'Home Schnellzugriff Daten-Label');
    await page.getByRole('tab', { name: 'Einstellungen öffnen' }).click();
    await expectVisible(page.getByRole('heading', { name: 'Einstellungen', exact: true }), 'Einstellungen');
    await expectVisible(page.getByRole('button', { name: 'Profil einrichten öffnen' }), 'Settings Profilsetup-Label');
    await page.getByRole('tab', { name: 'Start öffnen' }).click();
    await expectVisible(page.getByText('Noch kein Trainingsverlauf', { exact: true }), 'Home Recovery Kontext ohne Daten');
    await expectHidden(page.getByText('Recovery map', { exact: true }), 'Recovery Map vor Klick');
    await page.getByRole('button', { name: 'Regenerationskarte öffnen' }).first().click();
    await expectVisible(page.getByRole('heading', { name: 'Regeneration', exact: true }), 'Recovery Modal Heading');
    const recoveryEmptyPanel = page.getByLabel(/Regeneration: Noch kein Trainingsverlauf/);
    await expectVisible(recoveryEmptyPanel, 'Recovery Modal Status-Label');
    await expectVisible(recoveryEmptyPanel.getByText('Noch kein Trainingsverlauf', { exact: true }), 'Recovery Empty State');
    await expectVisible(recoveryEmptyPanel.getByText('Nach deinem ersten gespeicherten Training zeigt die App, welche Bereiche noch belastet sind.', { exact: true }), 'Recovery Empty State Body');
    await expectVisible(page.getByText('Nächster Schritt', { exact: true }), 'Recovery Next-Step Eyebrow');
    await expectVisible(page.getByText('Erst Training abschließen', { exact: true }), 'Recovery Next-Step ohne Daten');
    await expectVisible(page.getByLabel(/Regeneration nächster Schritt: Erst Training abschließen/), 'Recovery Next-Step Accessibility-Label');
    await expectVisible(page.getByRole('button', { name: 'Regeneration schließen' }), 'Recovery Modal Schliessen-Button');
    await expectVisible(page.getByRole('button', { name: 'Training aus Regeneration planen' }), 'Recovery Modal Planer-Label');
    await expectVisible(page.getByRole('button', { name: 'Regenerationsdaten ansehen' }), 'Recovery Modal Daten-Label');
    await page.getByRole('button', { name: 'Regeneration schließen' }).click();
    await page.getByText('Coach-Hinweis', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(page.getByText('Protein auffüllen', { exact: true }), 'Home Smart Nutrition Suggestion');
    await expectVisible(page.getByText('Whey Shake hilft dir, dein Protein-Ziel heute zu treffen.', { exact: true }), 'Home Smart Nutrition Suggestion Body');
    await expectVisible(page.getByRole('button', { name: 'Ernährung zum Coach-Hinweis öffnen' }), 'Home Smart Suggestion Accessibility-Label');
    await page.getByRole('button', { name: 'Ernährung zum Coach-Hinweis öffnen' }).click();
    await expectVisible(page.getByText('Ernährung', { exact: true }), 'Home Smart Nutrition öffnet Nutrition');

    await page.getByText('Essen', { exact: true }).click();
    await expectVisible(page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER), 'deutscher Suchplatzhalter');
    await expectVisible(page.getByLabel('Lebensmittel oder Barcode suchen', { exact: true }), 'Nutrition Suchfeld Accessibility-Label');
    await expectVisible(page.getByRole('button', { name: 'Barcode erfassen' }), 'Barcode-Erfassen Accessibility-Label');
    await expectVisible(page.getByRole('button', { name: 'Lebensmittel manuell hinzufügen' }), 'Manuell-Erfassen Accessibility-Label');
    const lookupSearchButton = page.getByRole('button', { name: 'Lebensmittel aus Suchfeld suchen' });
    await expectVisible(lookupSearchButton, 'Lebensmittelsuche Button Accessibility-Label');
    if (!(await lookupSearchButton.isDisabled())) {
      fail('Lebensmittelsuche sollte ohne Suchbegriff disabled sein.');
    }
    await expectVisible(page.getByRole('button', { name: 'Lebensmittelsuche leeren' }), 'Lebensmittelsuche Leeren Accessibility-Label');
    await expectVisible(page.getByText('Ernährung', { exact: true }), 'Nutrition');
    await expectVisible(page.getByRole('button', { name: 'Whey Shake schnell hinzufügen' }), 'bewusstes Quick-Food nach Coach-Hinweis');
    await page.getByRole('button', { name: 'Whey Shake schnell hinzufügen' }).click();
    await expectVisible(page.getByText('Menge eintragen', { exact: true }), 'Quick-Food-Portionsdialog');
    await page.getByRole('button', { name: 'Portion zum Tageslog hinzufügen' }).click();
    await expectVisible(page.getByRole('button', { name: 'Whey Shake aus Tageslog entfernen' }), 'bewusst geloggter Coach-Vorschlag');
    await expectVisible(page.getByText(/\d+ kcal erfasst/).first(), 'Nutrition sichtbarer kcal-erfasst Titel');
    await expectHidden(page.getByText(/\d+ kcal geloggt/), 'Nutrition alter kcal-geloggt Titel');
    await page.getByRole('button', { name: 'Kalorien erklären' }).click();
    await expectVisible(page.getByRole('heading', { name: 'Kalorien', exact: true }), 'Kalorien-Erklaerung Heading');
    await expectVisible(page.getByText('Wenn dir noch 400 kcal bis zum Tagesziel fehlen, passt noch eine kleinere Mahlzeit oder ein Snack.', { exact: true }), 'Kalorien-Erklaerung geglaettetes Beispiel');
    await expectHidden(page.getByText('Wenn noch 400 kcal offen sind, passt noch eine kleinere Mahlzeit oder ein Snack ins Tagesziel.', { exact: true }), 'Kalorien-Erklaerung alte Offen-Copy');
    await page.getByRole('button', { name: 'Ernährungsbegriff schließen' }).click();
    await expectVisible(page.getByLabel(/Kalorienring: \d+ von \d+ kcal, \d+ Prozent erreicht\./), 'Nutrition Kalorienring Accessibility-Label');
    await expectVisible(page.getByText('Tagesziel', { exact: true }), 'Nutrition Kalorienring sichtbarer Titel');
    await expectVisible(page.getByText(/^kcal (übrig|drüber)$/).first(), 'Nutrition Ring-Übersicht: Restkalorien im Ring');
    const proteinRingButton = page.getByRole('button', { name: /Protein-Ring erklären: \d+ g von \d+ g, \d+ Prozent erreicht\./ });
    await expectVisible(proteinRingButton, 'Nutrition Protein-Ring Accessibility-Label');
    await proteinRingButton.click();
    await expectVisible(page.getByRole('heading', { name: 'Protein', exact: true }), 'Protein-Ring öffnet Begriffserklärung');
    await page.getByRole('button', { name: 'Ernährungsbegriff schließen' }).click();
    const nutritionDetailCard = page.getByLabel(/Ernährungsdetails anzeigen: \d+ kcal erfasst, \d+ g Protein, \d+ g Kohlenhydrate, \d+ g Fett/);
    await expectVisible(nutritionDetailCard, 'Nutrition Detail-Card Accessibility-Label');
    await expectAnyVisible(page.getByLabel(/Mikro-Überblick heute: Zink: heute .* von .*, \d+ Prozent erreicht\./), 'Nutrition Hero Mikro-Overview Accessibility-Label');
    await expectVisible(page.getByText('Details, Graphen und Bedarf anzeigen', { exact: true }), 'Nutrition Detail-Hinweis');
    await page.getByText('Details, Graphen und Bedarf anzeigen', { exact: true }).click();
    await expectVisible(page.getByRole('heading', { name: 'Ernährungsdetails', exact: true }), 'Nutrition Detail-Modal Heading');
    await expectVisible(page.getByRole('tab', { name: 'Ernährungszeitraum 7 Tage anzeigen', selected: true }), 'Nutrition Detail Zeitraum Woche');
    await expectVisible(page.getByText('Bedarf', { exact: true }), 'Nutrition Detail Bedarf');
    await expectVisible(page.getByLabel(/Kalorien nachziehen:/), 'Nutrition Detail Bedarf Accessibility-Label');
    await expectHidden(page.getByLabel(/Kalorienbedarf offen:/), 'Nutrition Detail alte Bedarf-Copy');
    await expectVisible(page.getByText('Makro-Verläufe', { exact: true }), 'Nutrition Detail Makro-Verläufe');
    await expectVisible(page.getByLabel(/Protein-Verlauf 7 Tage:/), 'Nutrition Detail Protein-Verlauf Accessibility-Label');
    await expectVisible(page.getByText(/Schnitt \d+ g\/Tag von \d+ g\/Tag/), 'Nutrition Detail Makro-Tagesdurchschnitt');
    await expectVisible(page.getByLabel(/Protein: \d+ g von \d+ g im Zeitraum, im Schnitt \d+ g pro Tag von \d+ g pro Tag, \d+ Prozent erreicht\./), 'Nutrition Detail Protein-Fortschritt Accessibility-Label');
    await page.getByText('Mikros heute', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(page.getByText('Mikros heute', { exact: true }), 'Nutrition Detail Mikros');
    await expectAnyVisible(page.getByLabel(/Zink: heute .* von .*, \d+ Prozent erreicht\./), 'Nutrition Detail Mikro-Fortschritt Accessibility-Label');
    await expectHidden(page.getByLabel(/Zink-Verlauf 7 Tage:/), 'Nutrition Detail Mikro-Verlauf vor Auswahl verborgen');
    await page.getByRole('button', { name: /Zink: heute .* Verlauf anzeigen/ }).click();
    await expectVisible(page.getByLabel(/Zink-Verlauf 7 Tage:/), 'Nutrition Detail Mikro-Verlauf nach Auswahl');
    await page.getByRole('tab', { name: 'Ernährungszeitraum 4 Wochen anzeigen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Ernährungszeitraum 4 Wochen anzeigen', selected: true }), 'Nutrition Detail Zeitraum Monat');
    await page.getByRole('tab', { name: 'Ernährungszeitraum 3 Monate anzeigen' }).click();
    await expectVisible(page.getByRole('tab', { name: 'Ernährungszeitraum 3 Monate anzeigen', selected: true }), 'Nutrition Detail Zeitraum 3 Monate');
    await expectVisible(page.getByLabel(/Protein-Verlauf 3 Monate:/), 'Nutrition Detail 3-Monats-Verlauf Accessibility-Label');
    await expectVisible(page.getByLabel(/Zink-Verlauf 3 Monate:/), 'Nutrition Detail Mikro-3-Monats-Verlauf Accessibility-Label');
    await page.getByRole('button', { name: 'Ernährungsdetails schließen' }).click();
    await expectHidden(page.getByRole('heading', { name: 'Ernährungsdetails', exact: true }), 'Nutrition Detail-Modal geschlossen');
    await expectVisible(page.getByText('Datenbank-Suche', { exact: true }), 'Nutrition Suche Datenbank-Label');
    await expectVisible(page.getByText('Produkte', { exact: true }), 'Nutrition Suche Produktquelle');
    await expectVisible(page.getByText('Basis', { exact: true }), 'Nutrition Suche Basisquelle');
    await expectHidden(page.getByText('Treffer zuerst', { exact: true }), 'Nutrition alter Treffer-zuerst-Badge');
    await expectHidden(page.getByRole('button', { name: 'Trefferlogik erklären' }), 'Trefferlogik alter Erklaeren-Button');
    await expectHidden(page.getByText('Makro zuerst', { exact: true }), 'alter Makro-zuerst-Badge');
    await expectHidden(page.getByText('Barcode bleibt exakt. Namens- und eigene Treffer stehen vor reinen Makro-Empfehlungen.', { exact: true }), 'alte Makro-Sucherklaerung');
    await expectVisible(page.getByText('Schnell hinzufügen', { exact: true }), 'Quick Foods');
    await expectVisible(page.getByRole('button', { name: 'Schnell hinzufügen zuklappen', expanded: true }), 'Quick Foods zuklappen Accessibility-Label');
    await expectVisible(page.getByRole('button', { name: 'Whey Shake schnell hinzufügen' }), 'Quick Food vor Collapse sichtbar');
    await page.getByRole('button', { name: 'Schnell hinzufügen zuklappen', expanded: true }).click();
    await expectVisible(page.getByRole('button', { name: 'Schnell hinzufügen aufklappen', expanded: false }), 'Quick Foods aufgeklappt Accessibility-Label');
    await expectHidden(page.getByRole('button', { name: 'Whey Shake schnell hinzufügen' }), 'Quick Food nach Collapse verborgen');
    await page.getByRole('button', { name: 'Schnell hinzufügen aufklappen', expanded: false }).click();
    await expectVisible(page.getByRole('button', { name: 'Whey Shake schnell hinzufügen' }), 'Quick Food nach Expand sichtbar');
    await page.getByLabel('Whey Shake aus Tageslog entfernen', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(page.getByLabel('Whey Shake aus Tageslog entfernen', { exact: true }), 'Home Smart Food im Log');
    await page.getByLabel('Whey Shake aus Tageslog entfernen', { exact: true }).click();
    await expectHidden(page.getByLabel('Whey Shake aus Tageslog entfernen', { exact: true }), 'Home Smart Food entfernt');
    await page.getByLabel(/Protein-Ring erklären:/).click();
    await expectVisible(page.getByText('Hilft beim Aufbau und Erhalt von Muskeln.', { exact: true }), 'Protein-Erklaerung');
    await expectVisible(page.getByRole('heading', { name: 'Protein', exact: true }), 'Protein-Erklaerung Heading');
    await expectVisible(page.getByLabel(/Beispiel zu Protein:/), 'Protein-Erklaerung Beispiel-Label');
    await expectVisible(page.getByText('Ernährungsbegriff', { exact: true }), 'Ernaehrungsbegriff Eyebrow');
    await expectVisible(page.getByRole('button', { name: 'Ernährungsbegriff schließen' }), 'Ernaehrungsbegriff Close-Button');
    await page.getByRole('button', { name: 'Ernährungsbegriff schließen' }).click();
    await expectHidden(page.getByText('Hilft beim Aufbau und Erhalt von Muskeln.', { exact: true }), 'Ernaehrungsbegriff geschlossen');
    await page.getByLabel(/Protein-Ring erklären:/).click();
    await expectVisible(page.getByText('Hilft beim Aufbau und Erhalt von Muskeln.', { exact: true }), 'Protein-Erklaerung erneut');
    await expectVisible(page.getByRole('button', { name: 'Ernährungsbegriff verstanden' }), 'Ernaehrungsbegriff Verstanden-Button');
    await page.getByRole('button', { name: 'Ernährungsbegriff verstanden' }).click();
    await page.getByRole('button', { name: 'Barcode erfassen' }).click();
    await expectVisible(page.getByText('Web-Fallback für Barcode', { exact: true }), 'Web-Barcode-Fallback');
    await expectVisible(page.getByRole('heading', { name: 'Web-Fallback für Barcode', exact: true }), 'Web-Barcode-Fallback Heading');
    await expectVisible(page.getByText('Im Web ist der Live-Scanner hier eingeschränkt. Gib den Barcode direkt ein.', { exact: true }), 'polierter Scanner-Fallback');
    await expectVisible(page.getByText('Richte Barcode-Scanner aus.', { exact: true }), 'Barcode-Fallback Status');
    await expectVisible(page.getByLabel('Barcode-Status: Richte Barcode-Scanner aus.', { exact: true }), 'Barcode-Fallback Status Accessibility-Label');
    const barcodeFallbackInput = page.getByLabel('Barcode manuell eingeben', { exact: true });
    const barcodeFallbackLoadButton = page.getByRole('button', { name: 'Barcode-Fallback laden' });
    await expectVisible(barcodeFallbackInput, 'Barcode-Fallback Eingabe-Label');
    await expectVisible(barcodeFallbackLoadButton, 'Barcode-Fallback Laden Accessibility-Label');
    if (!(await barcodeFallbackLoadButton.isDisabled())) {
      fail('Barcode-Fallback laden sollte ohne Barcode disabled sein.');
    }
    await fillInputLikeUser(barcodeFallbackInput, '40000001', 'Barcode-Fallback Eingabe');
    if (await barcodeFallbackLoadButton.isDisabled()) {
      fail('Barcode-Fallback laden sollte nach gültiger Barcode-Eingabe aktiv sein.');
    }
    await expectVisible(page.getByRole('button', { name: 'Barcode-Erfassung abbrechen' }), 'Barcode-Erfassung Abbrechen Accessibility-Label');
    await page.getByRole('button', { name: 'Barcode-Erfassung abbrechen' }).click();
    await expectHidden(barcodeFallbackInput, 'Barcode-Fallback geschlossen');

    await page.getByRole('button', { name: 'Lebensmittel manuell hinzufügen' }).click();
    await expectVisible(page.getByText('Neues Lebensmittel', { exact: true }), 'manueller Food-Dialog');
    await expectVisible(page.getByRole('heading', { name: 'Neues Lebensmittel', exact: true }), 'manueller Food-Dialog Heading');
    await expectVisible(page.getByText('Trage die Werte pro 100 g ein und darunter die gegessene Menge.', { exact: true }), 'manueller Food-Dialog 100-g-Hinweis');
    await expectVisible(page.getByPlaceholder('Name, z. B. Apfel', { exact: true }), 'manueller Food-Dialog Name-Placeholder');
    await expectHidden(page.getByPlaceholder('Name, z.B. Apfel', { exact: true }), 'alter Name-Beispielplaceholder');
    await expectVisible(page.getByPlaceholder('Kalorien pro 100 g', { exact: true }), 'manueller Food-Dialog Kalorien-Placeholder');
    await expectHidden(page.getByPlaceholder('Kalorien pro 100g', { exact: true }), 'alter Kalorien-Placeholder ohne Abstand');
    await expectVisible(page.getByPlaceholder('Protein pro 100 g', { exact: true }), 'manueller Food-Dialog Protein-100-g-Placeholder');
    await expectVisible(page.getByPlaceholder('Kohlenhydrate pro 100 g', { exact: true }), 'manueller Food-Dialog Kohlenhydrate-100-g-Placeholder');
    await expectVisible(page.getByPlaceholder('Fett pro 100 g', { exact: true }), 'manueller Food-Dialog Fett-100-g-Placeholder');
    await expectHidden(page.getByPlaceholder('Protein g', { exact: true }), 'alter Protein-Placeholder ohne 100-g-Bezug');
    await expectHidden(page.getByPlaceholder('Kohlenhydrate g', { exact: true }), 'alter Kohlenhydrate-Placeholder ohne 100-g-Bezug');
    await expectHidden(page.getByPlaceholder('Fett g', { exact: true }), 'alter Fett-Placeholder ohne 100-g-Bezug');
    await expectHidden(page.getByPlaceholder('Kohlenh. g', { exact: true }), 'alter Kohlenhydrate-Kurzplaceholder');
    const manualFoodSaveButton = page.getByRole('button', { name: 'Manuelles Lebensmittel speichern und hinzufügen' });
    await expectVisible(manualFoodSaveButton, 'Manuelles Lebensmittel Speichern Accessibility-Label');
    if (!(await manualFoodSaveButton.isDisabled())) {
      fail('Manuelles Lebensmittel speichern sollte ohne Pflichtfelder disabled sein.');
    }
    await expectVisible(page.getByRole('button', { name: 'Manuelles Lebensmittel abbrechen' }), 'Manuelles Lebensmittel Abbrechen Accessibility-Label');
    await expectVisible(page.getByText('Mikros und Salz (optional)', { exact: true }), 'manueller Food-Mikro-Toggle sichtbare Copy');
    await expectHidden(page.getByText('Mikros und Salz optional', { exact: true }), 'alte Mikro-Optional-Copy');
    await expectVisible(page.getByRole('button', { name: 'Mikros und Salz (optional) einblenden', expanded: false }), 'manueller Food-Mikro-Toggle');
    await page.getByRole('button', { name: 'Mikros und Salz (optional) einblenden' }).click();
    await expectVisible(page.getByRole('button', { name: 'Mikros und Salz (optional) ausblenden', expanded: true }), 'manueller Food-Mikro-Toggle expanded');
    await expectVisible(page.getByLabel('Zink (optional) eintragen', { exact: true }), 'manuelles Zink-Label');
    await fillInputLikeUser(page.getByLabel('Name des Lebensmittels', { exact: true }), CUSTOM_SAVED_FOOD_NAME, 'Name');
    await fillInputLikeUser(page.getByLabel('Kalorien pro 100 Gramm', { exact: true }), '200', 'Kalorien');
    await fillInputLikeUser(page.getByLabel('Protein pro 100 Gramm', { exact: true }), '10', 'Protein');
    await fillInputLikeUser(page.getByLabel('Kohlenhydrate pro 100 Gramm', { exact: true }), '20', 'Kohlenhydrate');
    await fillInputLikeUser(page.getByLabel('Fett pro 100 Gramm', { exact: true }), '5', 'Fett');
    await fillInputLikeUser(page.getByLabel('Gegessene Menge in Gramm', { exact: true }), '150', 'Gramm');
    if (await manualFoodSaveButton.isDisabled()) {
      fail('Manuelles Lebensmittel speichern sollte nach gültigen Pflichtfeldern aktiv sein.');
    }
    await manualFoodSaveButton.click();

    await page.getByText('Tageslog', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }), 'geloggtes eigenes Food');
    await expectVisible(page.getByText(`${CUSTOM_SAVED_FOOD_NAME} (150 g) wurde gespeichert und hinzugefuegt.`, { exact: true }), 'Inline Erfolg');
    await expectVisible(page.getByText('300 kcal', { exact: true }).first(), 'berechnete Kalorien');
    await expectVisible(page.getByText(/Kohlenhydrate 30 g/).first(), 'deutsches Kohlenhydrate-Label im Tageslog');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} bearbeiten` }), 'Foodlog Bearbeiten-Button');
    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} bearbeiten` }).click();
    await expectVisible(page.getByRole('heading', { name: 'Tageslog-Eintrag bearbeiten', exact: true }), 'Foodlog Bearbeiten-Dialog Heading');
    await fillInputLikeUser(page.getByLabel('Bearbeitete Menge in Gramm', { exact: true }), '200', 'Bearbeitete Gramm');
    await fillInputLikeUser(page.getByLabel('Uhrzeit fuer Tageslog-Eintrag', { exact: true }), '08:15', 'Bearbeitete Uhrzeit');
    await page.getByRole('button', { name: 'Tageslog-Eintrag speichern' }).click();
    await expectVisible(page.getByText(`${CUSTOM_SAVED_FOOD_NAME} wurde aktualisiert.`, { exact: true }), 'Foodlog Bearbeiten Feedback');
    await expectVisible(page.getByText('400 kcal', { exact: true }).first(), 'bearbeitete Kalorien');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} als Schnellwahl-Favorit merken` }), 'eigenes Food Favorite-Button');
    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} als Schnellwahl-Favorit merken` }).click();
    await expectVisible(page.getByText(`${CUSTOM_SAVED_FOOD_NAME} als Schnellwahl-Favorit gespeichert.`, { exact: true }), 'eigenes Food Favorite Feedback');
    await page.getByText('Wochenübersicht', { exact: true }).scrollIntoViewIfNeeded();
    await expectVisible(
      page.getByLabel(/Wochenübersicht Ernährung: 400 kcal in den letzten 7 Tagen\. Tagesziel \d+ kcal\./),
      'Nutrition-Wochenchart Summary-Label'
    );
    await expectVisible(
      page.getByLabel(/Heute: 400 kcal von \d+ kcal Tagesziel\./),
      'Nutrition-Wochenchart Tagesbalken-Label'
    );

    await page.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(page, 'Reload');
    await page.getByText('Essen', { exact: true }).click();
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }), 'persistiertes eigenes Food');
    await expectVisible(page.getByText('Favorit · 1x gegessen', { exact: true }), 'Quick Food Favorit nutzt Verlauf');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} schnell hinzufügen` }), 'Quick Food Accessibility-Label');
    await expectVisible(page.getByText('Protein 10 g | Kohlenhydrate 20 g | Fett 5 g', { exact: true }), 'deutsche Quick-Food-Makros');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} Schnellwahl-Favorit entfernen` }), 'Quick Food Favorite direkt entfernen');
    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} Schnellwahl-Favorit entfernen` }).click();
    await expectVisible(page.getByText(`${CUSTOM_SAVED_FOOD_NAME} aus Schnellwahl-Favoriten entfernt.`, { exact: true }), 'Quick Food Favorite entfernt Feedback');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} Schnellwahl-Favorit merken` }), 'Quick Food Favorite direkt merken');
    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} Schnellwahl-Favorit merken` }).click();
    await expectVisible(page.getByText(`${CUSTOM_SAVED_FOOD_NAME} als Schnellwahl-Favorit gespeichert.`, { exact: true }), 'Quick Food Favorite wieder gespeichert Feedback');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} Schnellwahl-Favorit entfernen` }), 'Quick Food Favorite wieder aktiv');

    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }).click();
    await expectHidden(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }), 'geloeschtes eigenes Food');
    await expectVisible(page.getByText('Noch keine Lebensmittel im Tageslog', { exact: true }), 'leeres Tageslog');

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).scrollIntoViewIfNeeded();
    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(CUSTOM_SAVED_FOOD_QUERY);
    await page.getByRole('button', { name: 'Lebensmittel aus Suchfeld suchen' }).click();
    await expectVisible(page.getByText('Beste Treffer', { exact: true }), 'eigene Food-Suchergebnisse', 10000);
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} zum Tageslog hinzufügen` }), 'eigenes Food in Suche mit Umlaut-Normalisierung');
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Schnellwahl-Favoriten entfernen` }), 'eigene Food-Favoritenstatus in Suche');
    await expectHidden(page.getByText('Schnell hinzufügen', { exact: true }), 'Schnellwahl waehrend aktiver Suche verborgen');
    await page.getByRole('button', { name: 'Tageslog Gestern anzeigen' }).click();
    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} zum Tageslog hinzufügen` }).click();
    await expectVisible(page.getByText('Menge eintragen', { exact: true }), 'rueckdatiertes Food Portionsdialog');
    await page.getByRole('button', { name: 'Portion zum Tageslog hinzufügen' }).click();
    await expectVisible(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }), 'rueckdatiertes Food im gestrigen Log');
    await page.getByRole('button', { name: 'Tageslog Heute anzeigen' }).click();
    await expectHidden(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }), 'rueckdatiertes Food nicht im heutigen Log');
    await page.getByRole('button', { name: 'Tageslog Gestern anzeigen' }).click();
    await page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }).click();
    await expectHidden(page.getByRole('button', { name: `${CUSTOM_SAVED_FOOD_NAME} aus Tageslog entfernen` }), 'geloeschtes rueckdatiertes Food');
    await page.getByRole('button', { name: 'Tageslog Heute anzeigen' }).click();

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).scrollIntoViewIfNeeded();
    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('40000001');
    const barcodeLookupButton = page.getByRole('button', { name: 'Barcode aus Suchfeld laden' });
    await expectVisible(barcodeLookupButton, 'Barcode-Suchfeld Laden Accessibility-Label');
    if (await barcodeLookupButton.isDisabled()) {
      fail('Barcode-Suche sollte nach gültigem Suchfeld aktiv sein.');
    }
    await barcodeLookupButton.click();
    await expectAnyVisible(page.getByText('Hähnchen (100 g)', { exact: true }), 'lokaler Barcode-Treffer');
    await expectHidden(page.getByText('Hähnchen (100g)', { exact: true }), 'alter lokaler Barcode-Treffer ohne Gramm-Abstand');
    await page.getByRole('button', { name: 'Hähnchen (100 g) zum Tageslog hinzufügen' }).click();
    await expectVisible(page.getByText('Menge eintragen', { exact: true }), 'Barcode-Portionsdialog');
    await expectVisible(page.getByRole('heading', { name: 'Menge eintragen', exact: true }), 'Barcode-Portionsdialog Heading');
    await expectVisible(page.getByText('Basis: 165 kcal, Protein 31 g, Kohlenhydrate 0 g, Fett 3.6 g pro 100 g.', { exact: true }), 'Portionsdialog Basis-Hinweis mit Gramm-Abstand');
    await expectLocatorText(page.locator('body'), 'Protein 31 g | Kohlenhydrate 0 g | Fett 3.6 g', 'Protein 31g', 'Portionsdialog Vorschau mit Gramm-Abstand');
    const portionGramsInput = page.getByLabel('Menge in Gramm', { exact: true });
    const portionSaveButton = page.getByRole('button', { name: 'Portion zum Tageslog hinzufügen' });
    const portion100Button = page.getByRole('button', { name: '100 Gramm auswählen', pressed: true });
    await expectVisible(portionGramsInput, 'Portion Gramm-Eingabe-Label');
    await expectVisible(portion100Button, 'Portion 100g ausgewaehlt');
    await expectLocatorText(portion100Button, '100 g', '100g', 'sichtbarer Portion-100-g-Chip');
    await fillInputLikeUser(portionGramsInput, '0', 'Portion Gramm 0');
    if (!(await portionSaveButton.isDisabled())) {
      fail('Portion speichern sollte bei 0 Gramm disabled sein.');
    }
    const portion150Button = page.getByRole('button', { name: '150 Gramm auswählen' });
    await expectVisible(portion150Button, 'Portion 150g Label');
    await expectLocatorText(portion150Button, '150 g', '150g', 'sichtbarer Portion-150-g-Chip');
    await portion150Button.click();
    await expectVisible(page.getByRole('button', { name: '150 Gramm auswählen', pressed: true }), 'Portion 150g ausgewaehlt');
    await expectLocatorText(page.locator('body'), 'Protein 46.5 g | Kohlenhydrate 0 g | Fett 5.4 g', 'Protein 46.5g', 'Portionsdialog 150g-Vorschau mit Gramm-Abstand');
    await expectVisible(portionSaveButton, 'Portion Speichern Accessibility-Label');
    if (await portionSaveButton.isDisabled()) {
      fail('Portion speichern sollte nach gueltiger Gramm-Auswahl aktiv sein.');
    }
    await expectVisible(page.getByRole('button', { name: 'Portionseingabe abbrechen' }), 'Portion Abbrechen Accessibility-Label');
    await portionSaveButton.click();
    await expectVisible(page.getByRole('button', { name: 'Hähnchen (100 g) aus Tageslog entfernen' }), 'Barcode-Food im Log');
    await expectAnyVisible(page.getByText('Barcode/Lokal', { exact: true }), 'Barcode-Quelle im Log');
    await page.getByRole('button', { name: 'Hähnchen (100 g) aus Tageslog entfernen' }).click();
    await expectHidden(page.getByRole('button', { name: 'Hähnchen (100 g) aus Tageslog entfernen' }), 'geloeschtes Barcode-Food');
    // Letzte Portion merken: erneutes Hinzufuegen startet mit 150 g
    await page.getByRole('button', { name: 'Hähnchen (100 g) zum Tageslog hinzufügen' }).first().click();
    await expectVisible(page.getByRole('button', { name: '150 Gramm auswählen', pressed: true }), 'Portion merkt letzte Menge (150 g)');
    await expectVisible(page.getByText(/Startwert: 150 g wie beim letzten Mal/), 'Hinweis auf letzte Menge');
    await page.getByRole('button', { name: 'Portionseingabe abbrechen' }).click();

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).scrollIntoViewIfNeeded();
    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('haferflocken');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Beste Treffer', { exact: true }), 'sortierte Suchergebnisse', 10000);
    await expectVisible(page.getByText('Bester Treffer', { exact: true }), 'klarer Bester-Treffer-Badge');
    await expectHidden(page.getByText('Top', { exact: true }), 'alter knapper Top-Badge');
    await expectVisible(page.getByText('Haferflocken, kernig', { exact: true }), 'deutsches Basislebensmittel');
    await expectVisible(page.getByText('Basislebensmittel', { exact: true }).first(), 'Basislebensmittel-Quelle');
    await expectHidden(page.getByText('Basiswert', { exact: true }), 'entfernter lokaler Basiswert-Chip');
    await expectHidden(page.getByText('Nährwerte vorhanden', { exact: true }), 'entfernter Nährwerte-Qualitaetschip');
    await expectHidden(page.getByText('Makro-tauglich', { exact: true }), 'alter Makro-Qualitaetschip');
    const haferflockenResultsText = await page.locator('body').innerText();
    const localBasisIndex = haferflockenResultsText.indexOf('Haferflocken, kernig');
    const productSourceIndex = haferflockenResultsText.indexOf('Produktdatenbank');
    if (localBasisIndex < 0) {
      fail('Lokaler Haferflocken-Basiswert fehlt in den Suchergebnissen.');
    }
    if (productSourceIndex >= 0 && productSourceIndex < localBasisIndex) {
      fail('Produktdatenbank-Treffer steht vor dem starken lokalen Haferflocken-Basiswert.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('banane');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Banane, sehr reif', { exact: true }), 'Banane Basislebensmittel fuer Standardportion', 10000);
    await page.getByRole('button', { name: 'Banane, sehr reif zum Tageslog hinzufügen' }).click();
    await expectVisible(page.getByText('Menge eintragen', { exact: true }), 'Banane Portionsdialog');
    await expectVisible(page.getByRole('button', { name: '80 Gramm auswählen', pressed: true }), 'Banane 80g Standardportion ausgewaehlt');
    const bananaGramsValue = await page.getByLabel('Menge in Gramm', { exact: true }).inputValue();
    if (bananaGramsValue !== '80') {
      fail(`Banane Portionsdialog startet nicht mit 80 g. Erhalten: ${bananaGramsValue}`);
    }
    await page.getByRole('button', { name: 'Portionseingabe abbrechen' }).click();

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('reis');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Reis weiß, roh', { exact: true }), 'generische Reis-Suche zeigt normalen Reis', 10000);
    const riceCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!riceCards[0]?.includes('Reis weiß, roh')) {
      fail(`Generische Reis-Suche stellt nicht den normalen weißen Reis nach oben: ${riceCards.slice(0, 3).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('ei');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ei, ganz', { exact: true }).first(), 'generische Ei-Suche zeigt Ei ganz', 10000);
    const eggCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!eggCards[0]?.includes('Ei, ganz') || eggCards.some((text) => /Butter|Buttermilch|Eggplant/i.test(text))) {
      fail(`Generische Ei-Suche zeigt unpassende Treffer: ${eggCards.slice(0, 5).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('nudeln');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Nudeln, trocken', { exact: true }), 'generische Nudeln-Suche zeigt Basisnudeln', 10000);
    const noodleCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!noodleCards[0]?.includes('Nudeln, trocken')) {
      fail(`Generische Nudeln-Suche stellt nicht den Basisnudel-Treffer nach oben: ${noodleCards.slice(0, 3).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('nutella');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    const nutellaResultCard = page.getByTestId('food-search-result-card').filter({ hasText: 'Nutella' });
    await expectVisible(nutellaResultCard, 'Nutella Produkt-Seed-Treffer', 20000);
    await expectVisible(nutellaResultCard.getByText('Barcode/Produkt', { exact: true }), 'Nutella Produktquelle');
    await expectHidden(nutellaResultCard.getByText(SEEDED_PRODUCT_BARCODE, { exact: true }), 'entfernter Nutella Produktbarcode');
    await expectHidden(nutellaResultCard.getByText('Barcode exakt', { exact: true }), 'entfernter Nutella Barcode-Qualitaetschip');
    await expectHidden(nutellaResultCard.getByText('Nährwerte vorhanden', { exact: true }), 'entfernter Nutella Naehrwerte-Qualitaetschip');
    await expectVisible(nutellaResultCard.getByText('Protein 6.3 g', { exact: true }), 'Nutella Proteinwert');
    await expectVisible(nutellaResultCard.getByText('Kohlenhydrate 57.5 g', { exact: true }), 'Nutella Kohlenhydratewert');
    await expectVisible(page.getByRole('button', { name: 'Nutella zum Tageslog hinzufügen' }), 'Nutella Add-Button');
    const nutellaResultText = await nutellaResultCard.innerText();
    ['Magerquark', 'Haferflocken', 'Eiklar'].forEach((blocked) => {
      if (nutellaResultText.includes(blocked)) {
        fail(`Nutella-Produktsuche enthaelt unpassenden Standardfood-Treffer: ${blocked}`);
      }
    });

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(STRICT_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Testmarke High Protein Pudding', { exact: true }), 'echter Produkt-Suchergebnis-Treffer via Legacy-Suche', 20000);
    const strictProductResultCard = page.getByTestId('food-search-result-card').filter({ hasText: 'Testmarke High Protein Pudding' });
    await expectVisible(strictProductResultCard, 'Legacy Produkt-Suchergebnis-Karte');
    await expectVisible(strictProductResultCard.getByText('Barcode/Produkt', { exact: true }), 'Legacy Produktquelle');
    await expectVisible(strictProductResultCard.getByText('Protein 10 g', { exact: true }), 'Legacy Produkt-Proteinwert');
    const strictProductText = await strictProductResultCard.innerText();
    if (strictProductText.includes('Fromage Blanc Nature')) {
      fail('Produkt-Suche zeigt noch den unpassenden API-v2-Standardtreffer statt des echten Suchtreffers.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(REGIONAL_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Milka Schokolade Joghurt', { exact: true }), 'regionaler Produkt-Suchergebnis-Treffer', 20000);
    const regionalProductResultCard = page.getByTestId('food-search-result-card').filter({ hasText: 'Milka Schokolade Joghurt' });
    await expectVisible(regionalProductResultCard, 'regionale Produkt-Suchergebnis-Karte');
    await expectVisible(regionalProductResultCard.getByText('Barcode/Produkt', { exact: true }), 'regionale Produktquelle');
    await expectVisible(regionalProductResultCard.getByText('Protein 5.7 g', { exact: true }), 'regionaler Produkt-Proteinwert');
    const regionalProductText = await regionalProductResultCard.innerText();
    if (regionalProductText.includes('Fromage Blanc Nature') || regionalProductText.includes('Milky Food Professional')) {
      fail('Regionale Produktsuche zeigt noch unpassende Standardprodukte statt des passenden Markenprodukts.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(SHORT_POPULAR_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Zott Monte MAXI', { exact: true }), 'populaerer deutscher Kurzprodukt-Treffer', 20000);
    const shortPopularProductCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!shortPopularProductCards[0]?.includes('Zott Monte MAXI')) {
      fail(`Kurzproduktsuche sortiert den populaeren deutschen Treffer nicht ganz nach oben: ${shortPopularProductCards.slice(0, 3).join(' || ')}`);
    }
    if (shortPopularProductCards[0]?.includes('Monte Regale Italian Spaghetti')) {
      fail('Kurzproduktsuche zeigt globalen Zufallstreffer vor dem deutschen Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(RELEVANCE_FIRST_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Kinder Pingui', { exact: true }), 'relevanzsortierter Produkttreffer statt Popularitaetsliste', 20000);
    const relevanceFirstCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!relevanceFirstCards[0]?.includes('Kinder Pingui')) {
      fail(`Mehrwort-Produktsuche stellt den relevanten Treffer nicht ganz nach oben: ${relevanceFirstCards.slice(0, 3).join(' || ')}`);
    }
    if (relevanceFirstCards.some((text) => text.includes('Kinder Schokolade'))) {
      fail('Mehrwort-Produktsuche zeigt noch den Popularitaets-Distraktor statt des relevanten Produktnamens.');
    }
    if (relevanceFirstCards.some((text) => text.includes('Milky Food Professional'))) {
      fail('Mehrwort-Produktsuche zeigt noch einen generischen Produktdatensatz ohne Namens-/Markentreffer.');
    }
    if (relevanceFirstCards.some((text) => text.includes('Kinder Dessert Snack'))) {
      fail('Mehrwort-Produktsuche laesst noch generische Beschreibungen einen nur teilweise passenden Produktnamen retten.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GERMAN_UMLAUT_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Müller Joghurt Erdbeere', { exact: true }), 'deutscher Umlaut-Produkttreffer mit ASCII-Suche', 20000);
    const germanUmlautProductCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!germanUmlautProductCards[0]?.includes('Müller Joghurt Erdbeere')) {
      fail(`ASCII-Umlaut-Produktsuche sortiert den passenden Treffer nicht ganz nach oben: ${germanUmlautProductCards.slice(0, 3).join(' || ')}`);
    }
    if (germanUmlautProductCards.some((text) => text.includes('Müller Joghurt Banane'))) {
      fail('ASCII-Umlaut-Produktsuche zeigt noch dieselbe Marke mit falscher Sorte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(SEEDED_PRODUCT_EXTRA_TERM_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Milka Joghurt Erdbeer', { exact: true }), 'exakter Produkttreffer vor partiellem Seed', 20000);
    const seededExtraTermCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!seededExtraTermCards[0]?.includes('Milka Joghurt Erdbeer')) {
      fail(`Produktsuche boostet einen partiellen Seed vor dem exakten Treffer: ${seededExtraTermCards.slice(0, 3).join(' || ')}`);
    }
    if (seededExtraTermCards[0]?.includes('Milka Schokolade Joghurt')) {
      fail('Produktsuche zeigt den nur teilweise passenden Seed vor der gesuchten Sorte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(BRAND_ANCHORED_NEAR_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Milka Joghurt Himbeere', { exact: true }), 'markenverankerter Produkt-Naeherungstreffer', 20000);
    const brandAnchoredNearCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!brandAnchoredNearCards[0]?.includes('Milka Joghurt Himbeere')) {
      fail(`Produktsuche stellt den markenverankerten Naeherungstreffer nicht nach oben: ${brandAnchoredNearCards.slice(0, 3).join(' || ')}`);
    }
    if (brandAnchoredNearCards.some((text) => text.includes('Schokolade Joghurt') || text.includes('Fromage Blanc Nature'))) {
      fail('Produkt-Naeherungstreffer zeigt falsche Sorte oder Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(PRODUCT_ALIAS_MODIFIER_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Siggis Skyr Vanille', { exact: true }), 'Produkttreffer vor lokalem Alias mit Zusatzwort', 20000);
    const aliasModifierBody = await page.locator('body').innerText();
    const aliasModifierProductIndex = aliasModifierBody.indexOf('Siggis Skyr Vanille');
    const aliasModifierLocalIndex = aliasModifierBody.indexOf('Skyr-');
    if (aliasModifierProductIndex < 0) {
      fail('Skyr-Vanille-Produkttreffer fehlt in der Suche mit lokalem Alias.');
    }
    if (aliasModifierLocalIndex >= 0 && aliasModifierLocalIndex < aliasModifierProductIndex) {
      fail('Lokaler Skyr-Basisalias steht vor dem konkreten Skyr-Vanille-Produkt.');
    }
    if (aliasModifierBody.includes('Fromage Blanc Nature')) {
      fail('Alias-Produktsuche zeigt noch unpassende Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(BROWSER_PROXY_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('ProxyOnly Pudding Vanille', { exact: true }), 'Produkttreffer aus streng gefiltertem Browser-Proxy-Suchpfad', 20000);
    const browserProxyCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!browserProxyCards[0]?.includes('ProxyOnly Pudding Vanille')) {
      fail(`Browser-Proxy-Suchpfad sortiert den passenden Produkttreffer nicht ganz nach oben: ${browserProxyCards.slice(0, 3).join(' || ')}`);
    }
    if (browserProxyCards.some((text) => text.includes('Fromage Blanc Nature'))) {
      fail('Browser-Proxy-Suchpfad zeigt noch unpassende Standardprodukte neben dem echten Produkttreffer.');
    }
    const browserSearchRequests = observedOpenFoodFactsProductSearchRequests
      .filter((request) => request.searchTerm.includes(BROWSER_PROXY_PRODUCT_SEARCH_QUERY));
    if (!browserSearchRequests.length) {
      fail('Browser-Proxy-Suchpfad hat keine Open-Food-Facts-Produktsuche ausgelöst.');
    }
    if (browserSearchRequests.some((request) => request.hasCallback)) {
      fail('Browser-Produktsuche nutzt noch Script-/JSONP-Requests mit callback statt CORS-Fetch.');
    }
    if (!browserSearchRequests.some((request) => request.proxiedUrl.includes('search.openfoodfacts.org/search'))) {
      fail('Browser-Produktsuche nutzt den Search-Index-Proxy nicht mehr.');
    }
    if (!browserSearchRequests.some((request) => (
      request.proxiedUrl.includes('/cgi/search.pl') ||
      request.proxiedUrl.includes('/api/v2/search')
    ))) {
      fail('Browser-Produktsuche fragt keine zusaetzlichen klassischen oder markengefilterten Proxy-Suchpfade ab.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GENERIC_PROTEIN_PUDDING_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Milbona High Protein Pudding Haselnuss', { exact: true }), 'fertiger Proteinpudding vor Pulver-Datensatz', 20000);
    const genericProteinPuddingCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!genericProteinPuddingCards[0]?.includes('Milbona High Protein Pudding Haselnuss')) {
      fail(`Generische Proteinpudding-Suche stellt keinen verzehrfertigen Markenpudding nach oben: ${genericProteinPuddingCards.slice(0, 3).join(' || ')}`);
    }
    if (genericProteinPuddingCards[0]?.includes('Protein Pudding') && !genericProteinPuddingCards[0]?.includes('Milbona')) {
      fail('Generische Proteinpudding-Suche zeigt noch den markenlosen Pulver-Datensatz ganz oben.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(DUPLICATE_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Barilla Pesto', { exact: true }), 'deduplizierter Produkt-Treffer', 20000);
    await expectVisible(page.getByText('Barilla Pesto Rustico Pomodori Secchi', { exact: true }), 'Produktvariante bleibt nach Dedupe sichtbar', 20000);
    const duplicateProductCards = await page.getByTestId('food-search-result-card').allTextContents();
    const exactPestoCardCount = await page.getByTestId('food-search-result-card')
      .filter({ has: page.getByText('Barilla Pesto', { exact: true }) })
      .count();
    if (exactPestoCardCount !== 1) {
      fail(`Produktsuche zeigt denselben sichtbaren Produktnamen mehrfach: ${duplicateProductCards.slice(0, 5).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(LOCALIZED_PRODUCT_NAME_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Kirsche', { exact: true }), 'Produkttreffer aus deutschem Open-Food-Facts-Produktnamen', 20000);
    const localizedNameCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!localizedNameCards[0]?.includes('Ehrmann High Protein Pudding Kirsche')) {
      fail(`Lokalisierter Produktname steht nicht ganz oben: ${localizedNameCards.slice(0, 3).join(' || ')}`);
    }
    if (localizedNameCards.some((text) => text.includes('Fromage Blanc Nature'))) {
      fail('Produktsuche mit lokalisiertem Produktnamen zeigt noch unpassende Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GERMAN_PRODUCT_ALIAS_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Vanille', { exact: true }), 'Produkttreffer mit deutschem Eiweiss-Produktwort', 20000);
    const germanProductAliasCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!germanProductAliasCards[0]?.includes('Ehrmann High Protein Pudding Vanille')) {
      fail(`Deutsche Eiweiss-Produktsuche sortiert den passenden Treffer nicht ganz nach oben: ${germanProductAliasCards.slice(0, 3).join(' || ')}`);
    }
    if (germanProductAliasCards.slice(0, 3).some((text) => text.includes('Eiklar') || text.includes('Fromage Blanc Nature'))) {
      fail('Deutsche Eiweiss-Produktsuche zeigt Basis- oder Standardprodukte vor dem passenden Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GERMAN_FLAVOR_PRODUCT_ALIAS_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Chocolate', { exact: true }), 'Produkttreffer mit deutschem Eiweiss- und Schoko-Produktwort', 20000);
    const germanFlavorAliasCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!germanFlavorAliasCards[0]?.includes('Ehrmann High Protein Pudding Chocolate')) {
      fail(`Deutsche Schoko-Produktsuche sortiert den passenden englischen Flavor-Treffer nicht ganz nach oben: ${germanFlavorAliasCards.slice(0, 3).join(' || ')}`);
    }
    if (germanFlavorAliasCards.some((text) => text.includes('Fromage Blanc Nature')) || germanFlavorAliasCards.slice(0, 3).some((text) => text.includes('Eiklar'))) {
      fail('Deutsche Schoko-Produktsuche zeigt Basis- oder Standardprodukte vor dem passenden Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(EHRMANN_SEEDED_CHOCOLATE_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Chocolate', { exact: true }), 'Ehrmann-Schoko-Barcode-Seed bei deutscher Produktsuche', 20000);
    const ehrmannSeededChocolateCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!ehrmannSeededChocolateCards[0]?.includes('Ehrmann High Protein Pudding Chocolate')) {
      fail(`Ehrmann-Schoko-Produktsuche stellt den Barcode-Seed nicht ganz nach oben: ${ehrmannSeededChocolateCards.slice(0, 3).join(' || ')}`);
    }
    if (ehrmannSeededChocolateCards.some((text) => text.includes('High Protein Pudding Vanille') || text.includes('Fromage Blanc Nature'))) {
      fail('Ehrmann-Schoko-Produktsuche zeigt falsche Sorte oder Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(REWE_CHOCOLATE_PROTEIN_PUDDING_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('REWE Beste Wahl High-Protein-Pudding - Schoko', { exact: true }), 'REWE-Schoko-Protein-Pudding-Seed', 20000);
    const reweChocolateCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!reweChocolateCards[0]?.includes('REWE Beste Wahl High-Protein-Pudding - Schoko')) {
      fail(`REWE-Schoko-Produktsuche stellt den passenden Seed nicht ganz nach oben: ${reweChocolateCards.slice(0, 3).join(' || ')}`);
    }
    if (reweChocolateCards.some((text) => text.includes('High Protein Pudding Vanille') || text.includes('Haselnuss'))) {
      fail('REWE-Schoko-Produktsuche zeigt falsche Sorten vor dem passenden Schoko-Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(MULLER_STRAWBERRY_MILK_RICE_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Muller Milch Reis Erdbeere', { exact: true }), 'Muller-Milchreis-Erdbeer-Seed', 20000);
    const mullerStrawberryCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!mullerStrawberryCards[0]?.includes('Muller Milch Reis Erdbeere')) {
      fail(`Muller-Milchreis-Erdbeer-Suche stellt den passenden Seed nicht ganz nach oben: ${mullerStrawberryCards.slice(0, 3).join(' || ')}`);
    }
    if (mullerStrawberryCards.some((text) => text.includes('Milchreis Klassik'))) {
      fail('Muller-Milchreis-Erdbeer-Suche zeigt die klassische Sorte vor Erdbeere.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(FANTA_ZERO_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Fanta zero sugar orange', { exact: true }), 'Fanta-Zero-Seed', 20000);
    const fantaZeroCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!fantaZeroCards[0]?.includes('Fanta zero sugar orange')) {
      fail(`Fanta-Zero-Suche stellt den passenden Seed nicht ganz nach oben: ${fantaZeroCards.slice(0, 3).join(' || ')}`);
    }
    if (fantaZeroCards.some((text) => text.includes('Cocacola') || text.includes('Fanta OrangeBarcode/Produkt'))) {
      fail('Fanta-Zero-Suche zeigt Cola oder normale Fanta vor dem Zero-Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(DR_OETKER_PUDDING_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Dr. Oetker High Protein Pudding Bourbon Vanille', { exact: true }), 'Dr-Oetker-Pudding-Seed', 20000);
    const drOetkerCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!drOetkerCards[0]?.includes('Dr. Oetker High Protein Pudding Bourbon Vanille')) {
      fail(`Dr.-Oetker-Pudding-Suche stellt keinen passenden Produkt-Seed nach oben: ${drOetkerCards.slice(0, 3).join(' || ')}`);
    }
    if (drOetkerCards.some((text) => text.includes('Fromage Blanc Nature'))) {
      fail('Dr.-Oetker-Pudding-Suche zeigt unpassende Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(MONSTER_ENERGY_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Monster Energy', { exact: true }), 'Monster-Energy-Seed', 20000);
    const monsterEnergyCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!monsterEnergyCards[0]?.includes('Monster Energy')) {
      fail(`Monster-Energy-Suche stellt den passenden Seed nicht ganz nach oben: ${monsterEnergyCards.slice(0, 3).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(JA_PROTEIN_PUDDING_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('JA! High Protein Pudding Schokolade', { exact: true }), 'ja-Protein-Pudding-Seed', 20000);
    const jaProteinPuddingCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!jaProteinPuddingCards[0]?.includes('JA! High Protein Pudding Schokolade')) {
      fail(`ja-Protein-Pudding-Suche stellt den passenden Seed nicht ganz nach oben: ${jaProteinPuddingCards.slice(0, 3).join(' || ')}`);
    }
    if (jaProteinPuddingCards.some((text) => text.includes('Reis wei') || text.includes('Fromage Blanc Nature'))) {
      fail('ja-Protein-Pudding-Suche zeigt Basis- oder Standardprodukte vor dem Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(BIFI_ROLL_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Bifi roll', { exact: true }), 'Bifi-Roll-Seed', 20000);
    const bifiRollCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!bifiRollCards[0]?.includes('Bifi roll')) {
      fail(`Bifi-Roll-Suche stellt den passenden Seed nicht ganz nach oben: ${bifiRollCards.slice(0, 3).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GERMAN_CARAMEL_FLAVOR_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Caramel', { exact: true }), 'Produkttreffer mit deutschem Karamell-Produktwort', 20000);
    const germanCaramelFlavorCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!germanCaramelFlavorCards[0]?.includes('Ehrmann High Protein Pudding Caramel')) {
      fail(`Deutsche Karamell-Produktsuche sortiert den passenden englischen Flavor-Treffer nicht ganz nach oben: ${germanCaramelFlavorCards.slice(0, 3).join(' || ')}`);
    }
    if (germanCaramelFlavorCards.some((text) => text.includes('High Protein Pudding Vanille') || text.includes('Fromage Blanc Nature'))) {
      fail('Deutsche Karamell-Produktsuche zeigt noch falsche Sorten oder Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(TWO_TERM_BRAND_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Vanille', { exact: true }), 'Produkttreffer mit kurzer Marken-Produktsuche', 20000);
    const twoTermBrandCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!twoTermBrandCards[0]?.includes('Ehrmann High Protein Pudding Vanille')) {
      fail(`Kurze Marken-Produktsuche sortiert den passenden Treffer nicht ganz nach oben: ${twoTermBrandCards.slice(0, 3).join(' || ')}`);
    }
    if (twoTermBrandCards.some((text) => text.includes('Fromage Blanc Nature'))) {
      fail('Kurze Marken-Produktsuche zeigt noch unpassende Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(BRAND_VARIANT_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Vanille', { exact: true }), 'Produkttreffer mit Marke am Suchende', 20000);
    const brandVariantCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!brandVariantCards[0]?.includes('Ehrmann High Protein Pudding Vanille')) {
      fail(`Marken-Produktsuche sortiert den passenden Treffer nicht ganz nach oben: ${brandVariantCards.slice(0, 3).join(' || ')}`);
    }
    if (brandVariantCards.some((text) => text.includes('Fromage Blanc Nature'))) {
      fail('Marken-Produktsuche zeigt noch unpassende Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(MIDDLE_BRAND_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Ehrmann High Protein Pudding Vanille', { exact: true }), 'Produkttreffer mit Marke in der Suchmitte', 20000);
    const middleBrandVariantCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!middleBrandVariantCards[0]?.includes('Ehrmann High Protein Pudding Vanille')) {
      fail(`Marken-Produktsuche mit Marke in der Mitte sortiert den passenden Treffer nicht ganz nach oben: ${middleBrandVariantCards.slice(0, 3).join(' || ')}`);
    }
    if (middleBrandVariantCards.some((text) => text.includes('Fromage Blanc Nature'))) {
      fail('Marken-Produktsuche mit Marke in der Mitte zeigt noch unpassende Standardprodukte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GENERIC_PROTEIN_BAR_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('profitness Proteinriegel 50% - Crispy Stracciatella', { exact: true }), 'generischer Proteinriegel-Seed', 20000);
    const genericProteinBarCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!genericProteinBarCards[0]?.includes('profitness Proteinriegel 50% - Crispy Stracciatella')) {
      fail(`Generische Protein-Bar-Suche sortiert keinen passenden Produkt-Seed nach oben: ${genericProteinBarCards.slice(0, 3).join(' || ')}`);
    }
    if (genericProteinBarCards.some((text) => text.includes('Birne Bartlett') || text.includes('Flour, barley'))) {
      fail('Generische Protein-Bar-Suche zeigt noch irrelevante Bartlett-/barley-Basiswerte.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(GERMAN_PROTEIN_BAR_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('profitness Proteinriegel 50% - Crispy Stracciatella', { exact: true }), 'deutscher Eiweissriegel-Produkttreffer', 20000);
    const germanProteinBarCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!germanProteinBarCards[0]?.includes('profitness Proteinriegel 50% - Crispy Stracciatella')) {
      fail(`Deutsche Eiweissriegel-Suche stellt keinen passenden Produkt-Seed nach oben: ${germanProteinBarCards.slice(0, 3).join(' || ')}`);
    }
    if (germanProteinBarCards.slice(0, 3).some((text) => text.includes('Eiklar') || text.includes('Birne Bartlett') || text.includes('Flour, barley'))) {
      fail('Deutsche Eiweissriegel-Suche zeigt Basiswerte vor dem passenden Produkt.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(AMBIGUOUS_PREFIX_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Testmarke Protein Bar Chocolate', { exact: true }), 'exakter Protein-Bar-Treffer vor Prefix-Falschprodukt', 20000);
    const ambiguousPrefixCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!ambiguousPrefixCards[0]?.includes('Testmarke Protein Bar Chocolate')) {
      fail(`Produktsuche sortiert den exakten Protein-Bar-Treffer nicht ganz nach oben: ${ambiguousPrefixCards.slice(0, 3).join(' || ')}`);
    }
    if (ambiguousPrefixCards.some((text) => text.includes('Barilla Protein Pasta'))) {
      fail('Produktsuche wertet "bar" noch als Prefix von "Barilla" und zeigt ein falsches Produkt.');
    }
    if (ambiguousPrefixCards.some((text) => text.includes('Birne Bartlett') || text.includes('Flour, barley'))) {
      fail('Basislebensmittel-Suche wertet "bar" noch als Teilwort von Bartlett/barley und zeigt irrelevante Treffer.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(COMPOUND_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Muller Milchreis Klassik', { exact: true }), 'Produktsuche mit zusammengesetztem Basiswort', 20000);
    const compoundProductResultCard = page.getByTestId('food-search-result-card').filter({ hasText: 'Muller Milchreis Klassik' });
    await expectVisible(compoundProductResultCard, 'Milchreis Produkt-Suchergebnis-Karte');
    await expectVisible(compoundProductResultCard.getByText('Barcode/Produkt', { exact: true }), 'Milchreis Produktquelle');
    await expectHidden(compoundProductResultCard.getByText(compoundNameProduct.code, { exact: true }), 'entfernter Milchreis Produkt-Seed-Barcode');
    await expectHidden(compoundProductResultCard.getByText('Barcode exakt', { exact: true }), 'entfernter Milchreis Produkt-Seed-Chip');
    await expectVisible(compoundProductResultCard.getByText('Protein 3.3 g', { exact: true }), 'Milchreis Produkt-Proteinwert');
    const compoundProductBody = await page.locator('body').innerText();
    ['Reis wei', 'Reis schwarz', 'Vollmilch', 'Milch fettarm'].forEach((blocked) => {
      if (compoundProductBody.includes(blocked)) {
        fail(`Produktsuche mit zusammengesetztem Namen zeigt noch unpassenden Basiswert: ${blocked}`);
      }
    });

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(COMPACT_SEEDED_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Muller Milchreis Klassik', { exact: true }), 'Produktsuche mit zusammengeschriebenem Seed-Produkt', 20000);
    const compactSeedCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!compactSeedCards[0]?.includes('Muller Milchreis Klassik')) {
      fail(`Zusammengeschriebene Produktsuche stellt den passenden Seed nicht nach oben: ${compactSeedCards.slice(0, 3).join(' || ')}`);
    }
    if (compactSeedCards.some((text) => text.includes('Reis wei') || text.includes('Vollmilch') || text.includes('Fromage Blanc Nature'))) {
      fail('Zusammengeschriebene Produktsuche zeigt Basis- oder Standardprodukte statt des passenden Seeds.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(SEED_SEARCH_FALLBACK_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('ja! Milchreis Classic', { exact: true }), 'Produkt-Suchergebnis nach fehlgeschlagenem Barcode-Seed', 20000);
    const seedSearchFallbackCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (!seedSearchFallbackCards[0]?.includes('ja! Milchreis Classic')) {
      fail(`Produktsuche nutzt bei fehlgeschlagenem Barcode-Seed nicht die relevante Produktsuche: ${seedSearchFallbackCards.slice(0, 3).join(' || ')}`);
    }
    if (seedSearchFallbackCards.some((text) => text.includes('Reis wei') || text.includes('Vollmilch') || text.includes('Keine passenden Treffer'))) {
      fail('Fehlgeschlagener Produkt-Seed faellt noch auf Basiswerte oder leeren Zustand statt relevante Produktsuche zurueck.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(PRODUCT_WITH_LOCAL_ALIAS_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Barilla Spaghetti N.5', { exact: true }), 'Produkt-Suchergebnis vor Basisalias', 20000);
    const productAliasBody = await page.locator('body').innerText();
    const barillaIndex = productAliasBody.indexOf('Barilla Spaghetti N.5');
    const basisAliasIndex = productAliasBody.indexOf('Sauce, pasta, spaghetti');
    if (barillaIndex < 0) {
      fail('Barilla-Produkttreffer fehlt in der Produktsuche mit lokalem Alias.');
    }
    if (basisAliasIndex >= 0 && basisAliasIndex < barillaIndex) {
      fail('Basiswert steht vor dem konkreten Barilla-Produkttreffer.');
    }
    if (productAliasBody.includes('Fromage Blanc Nature')) {
      fail('Produktsuche nutzt noch den unpassenden API-v2-Standardtreffer.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(COMPOUND_TOKEN_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Testmarke Nuss Riegel', { exact: true }), 'Produktsuche mit zusammengeschriebenem Produktbegriff', 20000);
    const compoundTokenResultCard = page.getByTestId('food-search-result-card').filter({ hasText: 'Testmarke Nuss Riegel' });
    await expectVisible(compoundTokenResultCard, 'Produktkarte mit getrennt gespeichertem Produktnamen');
    await expectVisible(compoundTokenResultCard.getByText('Barcode/Produkt', { exact: true }), 'zusammengesetzte Produktquelle');
    await expectVisible(compoundTokenResultCard.getByText('Protein 9.4 g', { exact: true }), 'zusammengesetzter Produkt-Proteinwert');

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(PARTIAL_PRODUCT_SEARCH_QUERY);
    await expectHidden(page.getByText('Testmarke High Protein Pudding', { exact: true }), 'alter Produkt-Treffer nach Suchtextwechsel', 1000);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Keine passenden Treffer', { exact: true }), 'Mehrwortsuche ohne volle Produktabdeckung', 20000);
    await expectHidden(page.getByText('Testmarke High Protein Pudding', { exact: true }), 'Teiltreffer ohne gesuchte Marke');

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(PARTIAL_SAVED_FOOD_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Keine passenden Treffer', { exact: true }), 'Mehrwortsuche ohne volle gespeicherte Trefferabdeckung', 20000);
    const partialSavedCards = await page.getByTestId('food-search-result-card').allTextContents();
    if (partialSavedCards.some((text) => text.includes('Whey Shake') || text.includes('Testmarke High Protein Pudding'))) {
      fail(`Mehrwortsuche zeigt noch gespeicherte oder externe Teiltreffer: ${partialSavedCards.slice(0, 3).join(' || ')}`);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(UNMATCHED_PRODUCT_SEARCH_QUERY);
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Keine passenden Treffer', { exact: true }), 'hilfreicher leerer Suchzustand', 20000);
    await expectVisible(page.getByText('Barcode scannen oder Lebensmittel manuell speichern.', { exact: true }), 'leerer Suchzustand naechste Schritte');
    await expectVisible(page.getByRole('button', { name: 'Nach fehlendem Treffer Barcode scannen' }), 'leerer Suchzustand Barcode-Aktion');
    await expectVisible(page.getByRole('button', { name: 'Nach fehlendem Treffer Lebensmittel manuell speichern' }), 'leerer Suchzustand Manuell-Aktion');
    await expectHidden(page.getByText('Fromage Blanc Nature', { exact: true }), 'unpassender Produktdaten-Treffer');
    await expectHidden(page.getByText('Milky Food Professional', { exact: true }), 'unpassende Produktmarke');

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('griechischer joghurt');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Griechischer Joghurt, natur, fettfrei', { exact: true }), 'deutscher Joghurt-Alias', 10000);
    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('skyr');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Skyr-ähnlich: Griechischer Joghurt, fettfrei', { exact: true }), 'deutscher Skyr-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('hüttenkäse');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Hüttenkäse', { exact: true }).first(), 'deutscher Huettenkaese-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('körniger frischkäse');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Hüttenkäse', { exact: true }).first(), 'deutscher koerniger-Frischkaese-Alias', 10000);
    const granularCottageCheeseCards = await page.getByTestId('food-search-result-card').allTextContents();
    const granularTopCards = granularCottageCheeseCards.slice(0, 4);
    const hasRelevantGranularTopCard = granularTopCards.some((text) => (
      text.includes('Hüttenkäse') ||
      /k(ö|o|oe)rniger?\s+frischk(ä|a|ae)se/i.test(text)
    ));
    const hasPlainCreamCheeseTopCard = granularTopCards.some((text) => (
      text.includes('Frischkäse') &&
      !/k(ö|o|oe)rniger?\s+frischk(ä|a|ae)se/i.test(text)
    ));
    if (!granularCottageCheeseCards.some((text) => text.includes('Hüttenkäse'))) {
      fail('Körniger-Frischkäse-Suche zeigt keinen Hüttenkäse-Basiswert.');
    }
    if (!hasRelevantGranularTopCard || hasPlainCreamCheeseTopCard) {
      fail(`Körniger-Frischkäse-Suche zeigt keinen passenden Hüttenkäse-/Körniger-Frischkäse-Top-Treffer: ${granularTopCards.join(' || ')}`);
    }

    const plantPantryAliasChecks = [
      ['hafermilch', 'Hafermilch, ungesüßt', 'deutscher Hafermilch-Alias'],
      ['mandelmilch', 'Mandelmilch, ungesüßt', 'deutscher Mandelmilch-Alias'],
      ['schwarze bohnen', 'Schwarze Bohnen, Dose', 'deutscher schwarze-Bohnen-Alias'],
      ['weiße bohnen', 'Cannellini-Bohnen, Dose', 'deutscher weisse-Bohnen-Alias'],
      ['erbsen', 'Erbsen, Dose', 'deutscher Erbsen-Alias'],
      ['kokosöl', 'Kokosöl', 'deutscher Kokosoel-Alias'],
      ['walnüsse', 'Walnüsse, roh', 'deutscher Walnuss-Alias'],
      ['cashews', 'Cashews, roh', 'deutscher Cashew-Alias'],
      ['haselnüsse', 'Haselnüsse, roh', 'deutscher Haselnuss-Alias'],
    ];
    for (const [query, expected, label] of plantPantryAliasChecks) {
      await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(query);
      await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
      await expectVisible(page.getByText(expected, { exact: true }).first(), label, 10000);
      if (query === 'schwarze bohnen') {
        const genericAliasCards = await page.getByTestId('food-search-result-card').allTextContents();
        const localAliasIndex = genericAliasCards.findIndex((text) => text.includes('Schwarze Bohnen, Dose'));
        const productAliasIndex = genericAliasCards.findIndex((text) => text.includes('Barcode/Produkt'));
        if (localAliasIndex < 0) {
          fail('Schwarze-Bohnen-Basiswert fehlt nach der Suche.');
        }
        if (productAliasIndex >= 0 && productAliasIndex < localAliasIndex) {
          fail(`Generische Schwarze-Bohnen-Suche stellt Produktdaten vor den lokalen Basiswert. Karten: ${genericAliasCards.slice(0, 4).join(' || ')}`);
        }
      }
    }

    const stapleAliasChecks = [
      ['mais', 'Mais, roh', 'deutscher Mais-Alias'],
      ['frischkäse', 'Frischkäse', 'deutscher Frischkaese-Alias'],
      ['feta', 'Feta', 'deutscher Feta-Alias'],
      ['kürbiskerne', 'Kürbiskerne, roh', 'deutscher Kuerbiskern-Alias'],
      ['sonnenblumenkerne', 'Sonnenblumenkerne, roh', 'deutscher Sonnenblumenkern-Alias'],
      ['chiasamen', 'Chiasamen, roh', 'deutscher Chiasamen-Alias'],
      ['leinsamen', 'Leinsamen, gemahlen', 'deutscher Leinsamen-Alias'],
      ['rote bete', 'Rote Bete, roh', 'deutscher Rote-Bete-Alias'],
      ['blumenkohl', 'Blumenkohl, roh', 'deutscher Blumenkohl-Alias'],
      ['grünkohl', 'Grünkohl, roh', 'deutscher Gruenkohl-Alias'],
      ['aubergine', 'Aubergine, roh', 'deutscher Auberginen-Alias'],
      ['spargel', 'Spargel grün, roh', 'deutscher Spargel-Alias'],
      ['brombeeren', 'Brombeeren, roh', 'deutscher Brombeeren-Alias'],
      ['feigen', 'Feigen, getrocknet', 'deutscher Feigen-Alias'],
      ['oliven', 'Oliven grün', 'deutscher Oliven-Alias'],
    ];
    for (const [query, expected, label] of stapleAliasChecks) {
      await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(query);
      await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
      await expectVisible(page.getByText(expected, { exact: true }).first(), label, 10000);
    }

    const dairyDeliAliasChecks = [
      ['sahne', 'Sahne', 'deutscher Sahne-Alias'],
      ['saure sahne', 'Saure Sahne', 'deutscher Saure-Sahne-Alias'],
      ['buttermilch', 'Buttermilch, fettarm', 'deutscher Buttermilch-Alias'],
      ['parmesan', 'Parmesan, gerieben', 'deutscher Parmesan-Alias'],
      ['ricotta', 'Ricotta', 'deutscher Ricotta-Alias'],
      ['schinken', 'Kochschinken, fettarm', 'deutscher Schinken-Alias'],
      ['speck', 'Speck, gegart', 'deutscher Speck-Alias'],
      ['würstchen', 'Rindswürstchen', 'deutscher Wuerstchen-Alias'],
      ['bratwurst', 'Bratwurst, gegart', 'deutscher Bratwurst-Alias'],
    ];
    for (const [query, expected, label] of dairyDeliAliasChecks) {
      await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(query);
      await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
      await expectVisible(page.getByText(expected, { exact: true }).first(), label, 10000);
    }

    const grainProduceSeafoodAliasChecks = [
      ['buchweizen', 'Buchweizen, ganz', 'deutscher Buchweizen-Alias'],
      ['wildreis', 'Wildreis, trocken', 'deutscher Wildreis-Alias'],
      ['roter reis', 'Roter Reis, roh', 'deutscher Roter-Reis-Alias'],
      ['rucola', 'Rucola, roh', 'deutscher Rucola-Alias'],
      ['aprikose', 'Aprikose, roh', 'deutscher Aprikosen-Alias'],
      ['sardellen', 'Sardellen, Dose in Olivenöl', 'deutscher Sardellen-Alias'],
    ];
    for (const [query, expected, label] of grainProduceSeafoodAliasChecks) {
      await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(query);
      await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
      await expectVisible(page.getByText(expected, { exact: true }).first(), label, 10000);
      if (query === 'rucola') {
        const rucolaCards = await page.getByTestId('food-search-result-card').allTextContents();
        if (rucolaCards.slice(0, 3).some((text) => text.includes('Coca-Cola'))) {
          fail(`Rucola-Suche trifft noch den Cola-Produktseed: ${rucolaCards.slice(0, 3).join(' || ')}`);
        }
      }
    }

    const proteinCutAliasChecks = [
      ['hähnchenhack', 'Hähnchenhack, roh', 'deutscher Haehnchenhack-Alias'],
      ['hähnchenoberkeule', 'Hähnchenoberkeule, roh', 'deutscher Haehnchenoberkeule-Alias'],
      ['hähnchenflügel', 'Hähnchenflügel, roh', 'deutscher Haehnchenfluegel-Alias'],
      ['rinderfilet', 'Rinderfilet, gegart', 'deutscher Rinderfilet-Alias'],
      ['ribeye', 'Ribeye-Steak, roh', 'deutscher Ribeye-Alias'],
      ['schweinefilet', 'Schweinefilet, roh', 'deutscher Schweinefilet-Alias'],
      ['schweinekotelett', 'Schweinekotelett, roh', 'deutscher Schweinekotelett-Alias'],
      ['schweinebauch', 'Schweinebauch, roh', 'deutscher Schweinebauch-Alias'],
    ];
    for (const [query, expected, label] of proteinCutAliasChecks) {
      await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill(query);
      await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
      await expectVisible(page.getByText(expected, { exact: true }).first(), label, 10000);
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('Eiweiß');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Eiklar', { exact: true }).first(), 'deutscher Eiklar-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('hähnchenbrust');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Hähnchenbrust, roh', { exact: true }).first(), 'deutscher Haehnchenbrust-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('rinderhack');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Rinderhack 90/10, roh', { exact: true }).first(), 'deutscher Rinderhack-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('putenhack');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Putenhack 93/7, roh', { exact: true }).first(), 'deutscher Putenhack-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('hähnchenbrust gegart');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Hähnchenbrust, gegart', { exact: true }).first(), 'deutscher gegarter Haehnchenbrust-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('putenhack gegart');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Putenhack 93/7, gegart', { exact: true }).first(), 'deutscher gegarter Putenhack-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('kabeljau');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Kabeljau, Atlantik, roh', { exact: true }).first(), 'deutscher Kabeljau-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('garnelen');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Garnelen, roh', { exact: true }).first(), 'deutscher Garnelen-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('bulgur');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Bulgur, trocken', { exact: true }).first(), 'deutscher Bulgur-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('tomaten');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Cherrytomaten, roh', { exact: true }).first(), 'deutscher Tomaten-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('paprika');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Paprika grün, roh', { exact: true }).first(), 'deutscher Paprika-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('erdbeeren');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Erdbeeren, roh', { exact: true }).first(), 'deutscher Erdbeeren-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('apfel');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Apfel Red Delicious, roh', { exact: true }).first(), 'deutscher Apfel-Alias', 10000);
    const apfelResultsText = await page.locator('body').innerText();
    if (apfelResultsText.includes('Aepfel')) {
      fail('Apfel-Suchergebnisse enthalten noch die alte ASCII-Schreibweise Aepfel.');
    }

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('weintrauben');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Weintrauben grün, roh', { exact: true }).first(), 'deutscher Weintrauben-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('kiwi');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Kiwi, roh', { exact: true }).first(), 'deutscher Kiwi-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('mango');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Mango Ataulfo, roh', { exact: true }).first(), 'deutscher Mango-Alias', 10000);

    await page.getByPlaceholder(FOOD_SEARCH_PLACEHOLDER).fill('himbeeren');
    await page.getByText('Lebensmittel suchen', { exact: true }).last().click();
    await expectVisible(page.getByText('Himbeeren, roh', { exact: true }).first(), 'deutscher Himbeeren-Alias', 10000);

    await page.getByText('Wochenübersicht', { exact: true }).scrollIntoViewIfNeeded();
    await expectHidden(page.getByText('Mikros & Salz', { exact: true }), 'entfernter unterer Mikro-Salz-Bereich');
    await expectHidden(page.getByRole('button', { name: /Mikros- und Salzdetails/ }), 'entfernter Mikro-Salz-Details-Toggle');

    const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
    mobilePage.on('console', (message) => {
      if (['error', 'warning', 'warn'].includes(message.type())) {
        mobileLogs.push({ type: message.type(), text: message.text() });
      }
    });

    await mobilePage.goto(APP_URL, { waitUntil: 'networkidle' });
    await mobilePage.evaluate(() => window.localStorage.clear());
    await mobilePage.reload({ waitUntil: 'networkidle' });
    await closeFirstLaunchOnboarding(mobilePage, 'Mobile First-launch');
    await expectVisible(mobilePage.getByRole('tab', { name: 'Start öffnen', selected: true }), 'Mobile Home');
    await mobilePage.getByText('Essen', { exact: true }).click();
    await expectVisible(mobilePage.getByText('Ernährung', { exact: true }), 'Mobile Nutrition');
    await mobilePage.getByText('Wochenübersicht', { exact: true }).scrollIntoViewIfNeeded();
    await expectHidden(mobilePage.getByText('Mikros & Salz', { exact: true }), 'Mobile entfernter Mikro-Salz-Bereich');
    await expectNoHorizontalOverflow(mobilePage, 'Mobile Nutrition Tageslog');
    await mobilePage.screenshot({ path: MOBILE_NUTRITION_SCREENSHOT_PATH, fullPage: true });

    const allLogs = [...logs, ...mobileLogs];
    const noisyLogs = allLogs.filter((entry) => (
      !entry.text.includes('props.pointerEvents is deprecated')
    ));
    if (noisyLogs.length > 0) {
      fail(`Console enthaelt Warnungen/Fehler: ${JSON.stringify(noisyLogs, null, 2)}`);
    }

    console.log(JSON.stringify({
      ok: true,
      url: APP_URL,
      mobileNutritionScreenshot: MOBILE_NUTRITION_SCREENSHOT_PATH,
      checked: [
        'recovery-map-hidden-until-click',
        'home-recovery-context-empty',
        'home-recovery-compact-empty-copy',
        'home-recovery-empty-state-copy',
        'home-recovery-menu-modal-accessibility',
        'home-primary-action-accessibility-labels',
        'home-hero-calorie-rest-copy-polish',
        'home-action-accessibility-hints',
        'home-recovery-menu-accessibility-labels',
        'home-recovery-next-step-guidance',
        'home-secondary-actions-accessibility',
        'home-smart-nutrition-suggestion',
        'home-smart-suggestion-action-copy',
        'home-smart-suggestion-accessibility-label',
        'home-smart-suggestion-opens-nutrition',
        'nutrition-detail-card-modal',
        'nutrition-hero-detail-card-accessibility',
        'nutrition-hero-ring-progress',
        'nutrition-visible-erfasst-language-polish',
        'nutrition-hero-micro-progress-accessibility',
        'nutrition-detail-needs-quarter',
        'nutrition-detail-progress-accessibility',
        'nutrition-detail-kcal-need-copy-polish',
        'nutrition-search-result-first-copy',
        'nutrition-search-best-match-copy',
        'nutrition-search-source-chip-copy',
        'nutrition-product-text-match-ranking',
        'nutrition-product-full-query-coverage',
        'nutrition-search-hides-partial-saved-suggestions',
        'nutrition-product-compound-query-prevents-basis-alias',
        'nutrition-muller-milchreis-product-seed',
        'nutrition-product-compact-seed-query-ranking',
        'nutrition-generic-alias-keeps-local-first',
        'nutrition-local-alias-remains-visible-with-products',
        'nutrition-product-compound-token-match-ranking',
        'nutrition-product-specific-results-before-basis',
        'nutrition-saved-food-search-immediate',
        'nutrition-search-stale-results-cleared',
        'nutrition-unmatched-product-results-hidden',
        'nutrition-empty-search-next-actions',
        'nutrition-product-barcode-seed-ui-fallback',
        'nutrition-openfoodfacts-legacy-product-search',
        'nutrition-openfoodfacts-regional-product-search',
        'nutrition-openfoodfacts-popular-german-product-ranking',
        'nutrition-openfoodfacts-relevance-first-product-search',
        'nutrition-openfoodfacts-product-identity-gate',
        'nutrition-openfoodfacts-direct-product-identity-gate',
        'nutrition-product-german-umlaut-ascii-ranking',
        'nutrition-product-partial-seed-extra-term-ranking',
        'nutrition-product-brand-anchored-near-match-fallback',
        'nutrition-product-type-intent-near-match-gate',
        'nutrition-product-flavor-conflict-filter',
        'nutrition-openfoodfacts-browser-proxy-relevance-gate',
        'nutrition-openfoodfacts-browser-proxy-classic-brand-search',
        'nutrition-openfoodfacts-browser-no-cors-fetch-errors',
        'nutrition-openfoodfacts-browser-cors-search-relevance',
        'nutrition-openfoodfacts-localized-name-ranking',
        'nutrition-product-german-eiweiss-alias-ranking',
        'nutrition-product-german-flavor-alias-ranking',
        'nutrition-product-ehrmann-schoko-seed-ranking',
        'nutrition-product-common-german-seed-ranking',
        'nutrition-product-expanded-german-flavor-alias-ranking',
        'nutrition-product-specific-brand-seed',
        'nutrition-product-seed-search-fallback',
        'nutrition-product-brand-dedupe-display',
        'nutrition-product-alias-modifier-outranks-local',
        'nutrition-product-skyr-vanille-seed-ranking',
        'nutrition-product-two-term-brand-query-ranking',
        'nutrition-product-brand-query-variant-ranking',
        'nutrition-product-middle-brand-query-ranking',
        'nutrition-product-token-exactness-ranking',
        'nutrition-local-foundation-token-exactness-ranking',
        'nutrition-product-seed-token-exactness-ranking',
        'nutrition-product-ready-protein-pudding-ranking',
        'nutrition-product-generic-protein-bar-seed',
        'nutrition-product-german-eiweissriegel-ranking',
        'quick-foods-collapse-expand',
        'nutrition-quick-foods-hidden-during-search',
        'manual-food-entry',
        'gram-based-calculation',
        'inline-add-success',
        'food-log-persists-after-reload',
        'food-log-entry-editing',
        'retroactive-food-log-date-selection',
        'quick-food-favorite-persistence',
        'quick-food-inline-favorite-toggle',
        'saved-food-search-result',
        'nutrition-saved-food-umlaut-query-normalization',
        'delete-food-log-entry',
        'quick-foods-use-ranked-history',
        'quick-foods-accessibility-labels',
        'portion-quick-gram-accessibility',
        'nutrition-portion-visible-gram-chip-polish',
        'nutrition-visible-macro-gram-spacing-polish',
        'web-barcode-fallback-polished',
        'nutrition-barcode-status-live-region',
        'nutrition-barcode-fallback-load-disabled',
        'localized-food-search-placeholder',
        'nutrition-visible-example-placeholder-polish',
        'local-barcode-fast-path',
        'ranked-food-search',
        'localized-foundation-food-result',
        'local-foundation-priority',
        'strong-local-foundation-results-stay-first',
        'food-result-quality-chip',
        'nutrition-neutral-quality-chip-copy',
        'german-foundation-food-alias',
        'german-skyr-alias',
        'german-cottage-cheese-alias',
        'german-granular-cottage-cheese-alias',
        'german-egg-white-alias',
        'german-protein-food-aliases',
        'german-cooked-protein-food-aliases',
        'german-seafood-grain-aliases',
        'nutrition-local-food-direct-german-names',
        'nutrition-plant-pantry-food-aliases',
        'nutrition-foundation-staple-aliases',
        'nutrition-foundation-dairy-deli-aliases',
        'nutrition-foundation-grain-produce-seafood-aliases',
        'nutrition-foundation-protein-cut-aliases',
        'nutrition-food-name-gram-spacing',
        'nutrition-visible-carbs-label-polish',
        'nutrition-manual-carbs-placeholder-polish',
        'nutrition-manual-macro-100g-placeholders',
        'nutrition-manual-100g-copy-polish',
        'nutrition-manual-micros-optional-copy-polish',
        'nutrition-visible-tageslog-wording',
        'nutrition-weekly-chart-accessibility',
        'german-produce-food-aliases',
        'german-fruit-food-aliases',
        'german-apple-food-names',
        'nutrition-term-explanations',
        'nutrition-term-modal-accessibility-polish',
        'nutrition-calorie-term-copy-polish',
        'nutrition-dialog-field-accessibility',
        'nutrition-manual-food-save-disabled',
        'nutrition-portion-save-disabled',
        'nutrition-portion-remembers-last-grams',
        'nutrition-entry-modal-headings',
        'nutrition-search-action-disabled',
        'nutrition-capture-actions-accessibility',
        'nutrition-bottom-micros-salt-removed',
        'mobile-nutrition-no-horizontal-overflow',
        'console-clean',
      ],
    }, null, 2));
  } finally {
    await browser.close();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
