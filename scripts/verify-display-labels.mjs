import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const appPath = path.join(root, 'App.js');
const appJsonPath = path.join(root, 'app.json');
const bodyModelPath = path.join(root, 'src', 'components', 'BodyModel.js');
const buttonPath = path.join(root, 'src', 'components', 'Button.js');
const cardPath = path.join(root, 'src', 'components', 'Card.js');
const motionPath = path.join(root, 'src', 'components', 'motion.js');
const displayLabelsPath = path.join(root, 'src', 'logic', 'displayLabels.js');
const exerciseDatabasePath = path.join(root, 'src', 'logic', 'database.js');
const muscleMapPath = path.join(root, 'src', 'logic', 'muscleMap.js');
const glossaryPath = path.join(root, 'src', 'logic', 'glossary.js');
const exerciseInfoPath = path.join(root, 'src', 'components', 'ExerciseInfoModal.js');
const homeViewPath = path.join(root, 'src', 'views', 'HomeView.js');
const activeSessionPath = path.join(root, 'src', 'views', 'ActiveSession.js');
const exerciseLibraryPath = path.join(root, 'src', 'logic', 'exerciseLibrary.js');
const plannerEnginePath = path.join(root, 'src', 'logic', 'plannerEngine.js');
const reducerPath = path.join(root, 'src', 'logic', 'reducer.js');
const workoutSummaryPath = path.join(root, 'src', 'logic', 'workoutSummary.js');
const userProfilePath = path.join(root, 'src', 'logic', 'userProfile.js');
const recoveryAdvisorPath = path.join(root, 'src', 'logic', 'recoveryAdvisor.js');
const foodApiPath = path.join(root, 'src', 'logic', 'foodApi.js');
const nutritionGlossaryPath = path.join(root, 'src', 'logic', 'nutritionGlossary.js');
const nutritionViewPath = path.join(root, 'src', 'views', 'NutritionView.js');
const plannerViewPath = path.join(root, 'src', 'views', 'PlannerView.js');
const statsViewPath = path.join(root, 'src', 'views', 'StatsView.js');
const settingsViewPath = path.join(root, 'src', 'views', 'SettingsView.js');
const dataBackupPanelPath = path.join(root, 'src', 'components', 'DataBackupPanel.js');
const onboardingModalPath = path.join(root, 'src', 'components', 'OnboardingModal.js');
const workoutReportPath = path.join(root, 'src', 'components', 'WorkoutReportModal.js');
const weeklySummaryChartPath = path.join(root, 'src', 'components', 'WeeklySummaryChart.js');
const removedLegacyUiPaths = [
  path.join(root, 'src', 'components', 'FoodModals.js'),
  path.join(root, 'src', 'components', 'ExerciseSelectorModal.js'),
  path.join(root, 'src', 'components', 'DetailedMuscleSelector.js'),
  path.join(root, 'src', 'components', 'VisualHeatmapBody.js'),
  path.join(root, 'src', 'components', 'AdvancedCharts.js'),
  path.join(root, 'src', 'services', 'Storage.js'),
  path.join(root, 'src', 'services', 'Database.js'),
  path.join(root, 'src', 'logic', 'muscleData.js'),
  path.join(root, 'src', 'verify_script.py'),
];
const visibleFallbackPaths = [
  activeSessionPath,
  workoutReportPath,
  reducerPath,
  plannerViewPath,
];

const fail = (message) => {
  throw new Error(message);
};

const source = fs.readFileSync(displayLabelsPath, 'utf8').replace(/\r\n/g, '\n');
const muscleMapSource = fs.readFileSync(muscleMapPath, 'utf8').replace(/\r\n/g, '\n');
const exerciseLibrarySource = fs.readFileSync(exerciseLibraryPath, 'utf8').replace(/\r\n/g, '\n');
const replacements = [...source.matchAll(/\[\/(.*?)\/g, '([^']*)'\]/g)]
  .map((match) => [new RegExp(match[1], 'g'), match[2]]);

if (replacements.length < 80) {
  fail(`Zu wenige Display-Replacements gefunden: ${replacements.length}`);
}

const formatGermanText = (value = '') => replacements.reduce(
  (result, [pattern, replacement]) => result.replace(pattern, replacement),
  value
);

[
  "const MUSCLE_LABEL_OVERRIDES = {",
  "Core: 'Rumpf'",
  'MUSCLE_LABEL_OVERRIDES[muscle] || formatGermanText(muscle)',
].forEach((term) => {
  if (!source.includes(term)) {
    fail(`displayLabels sichert das deutsche Core-Muskelgruppenlabel nicht: ${term}`);
  }
});

[
  "label: 'Oberer Rücken'",
  "label: 'Unterer Rücken'",
  "label: 'Gesäß'",
].forEach((term) => {
  if (!muscleMapSource.includes(term)) {
    fail(`muscleMap.js enthaelt nicht das erwartete direkt deutsche Zielbereichslabel: ${term}`);
  }
});
[
  "label: 'Oberer Ruecken'",
  "label: 'Unterer Ruecken'",
  "label: 'Gesaess'",
].forEach((term) => {
  if (muscleMapSource.includes(term)) {
    fail(`muscleMap.js enthaelt noch ein ungepolishtes sichtbares Zielbereichslabel: ${term}`);
  }
});

[
  ".replace(/ä/g, 'ae')",
  ".replace(/ö/g, 'oe')",
  ".replace(/ü/g, 'ue')",
  ".replace(/ß/g, 'ss')",
].forEach((term) => {
  if (!exerciseLibrarySource.includes(term)) {
    fail(`exerciseLibrary.js normalisiert deutsche Umlaut-Suchbegriffe nicht stabil: ${term}`);
  }
});

[
  "'back-rack-pull': ['blockziehen', 'teilkreuzheben', 'rack deadlift', 'kreuzheben aus dem rack']",
].forEach((term) => {
  if (!exerciseLibrarySource.includes(term)) {
    fail(`exerciseLibrary.js enthaelt nicht den erwarteten Rack-Pull-Suchalias: ${term}`);
  }
});

const samples = [
  {
    label: 'Dips Beschreibung',
    input: 'Koerpergewichtsuebung am Barren. Oberkoerper leicht nach vorne lehnen um die untere Brust staerker zu aktivieren.',
    expected: ['Körpergewichtsübung', 'Oberkörper', 'stärker'],
    blocked: ['Koerper', 'Oberkoerper', 'staerker'],
  },
  {
    label: 'Maschinen Beschreibung',
    input: 'Gefuehrte Brustpresse in der Maschine. Ideal fuer Anfaenger oder zum sicheren Ausbelastungs-Training.',
    expected: ['Geführte', 'für', 'Anfänger'],
    blocked: ['Gefuehrte', 'fuer', 'Anfaenger'],
  },
  {
    label: 'Glossar Maschine',
    input: 'Ein gefuehrtes Geraet mit fester Bewegungsbahn. Maschinen koennen fuer Anfaenger oder spaete Saetze sicherer sein.',
    expected: ['geführtes Gerät', 'können', 'Anfänger', 'späte Sätze'],
    blocked: ['gefuehrtes', 'Geraet', 'koennen', 'spaete', 'Saetze'],
  },
  {
    label: 'Band Glossar',
    input: 'Baender sind gut fuer Aufwaermen, Basisstaerke und Kniestabilitaet.',
    expected: ['Bänder', 'Aufwärmen', 'Basisstärke', 'Kniestabilität'],
    blocked: ['Baender', 'Aufwaermen', 'Basisstaerke', 'stabilitaet'],
  },
  {
    label: 'Umlaut Glossar',
    input: 'Du haettest ungefaehr zwei Wiederholungen geschafft, das wird eingeschaetzt und hilft einzuschaetzen.',
    expected: ['hättest', 'ungefähr', 'eingeschätzt', 'einzuschätzen'],
    blocked: ['haettest', 'ungefaehr', 'eingeschaetzt', 'einzuschaetzen'],
  },
  {
    label: 'Bewegungsdetails',
    input: 'Auf Kniehoehe starten, Handflaechen nach aussen drehen, erhoehten Fuss setzen und Rueckwaerts-Curls kontrollieren.',
    expected: ['Kniehöhe', 'Handflächen', 'außen', 'erhöhten Fuß', 'Rückwärts-Curls'],
    blocked: ['Kniehoehe', 'Handflaechen', 'aussen', 'erhoehten', 'Rueckwaerts'],
  },
  {
    label: 'Onboarding und Recovery',
    input: 'Das fliesst direkt in die App ein. Der Planer kann spaeter grossen Ganzkoerper-Fokus und regelmaessiges Training beruecksichtigen und prueft kuenstlich reduzierte Saetze.',
    expected: ['fließt', 'später', 'großen Ganzkörper-Fokus', 'regelmäßiges Training', 'berücksichtigen', 'prüft', 'künstlich', 'Sätze'],
    blocked: ['fliesst', 'spaeter', 'grossen', 'Ganzkoerper', 'regelmaessig', 'beruecksichtigen', 'prueft', 'kuenstlich', 'Saetze'],
  },
  {
    label: 'Uebungsnamen Equipment-Kuerzel',
    input: 'Bankdruecken (LH) und Schraegbank (KH)',
    expected: ['(Langhantel)', '(Kurzhantel)'],
    blocked: ['(LH)', '(KH)'],
  },
  {
    label: 'Haeufige englische Uebungsnamen',
    input: 'Cable Flys, Incline Chest Press, Pull-Ups, Military Press, Romanian Deadlift, Side Plank, Plank',
    expected: ['Kabelzug-Flys', 'Schrägbank-Brustpresse', 'Klimmzüge', 'Schulterdrücken', 'Rumänisches Kreuzheben', 'Seitstütz', 'Unterarmstütz'],
    blocked: ['Cable Flys', 'Incline Chest Press', 'Pull-Ups', 'Military Press', 'Romanian Deadlift', 'Side Plank, Plank'],
  },
];

samples.forEach((sample) => {
  const output = formatGermanText(sample.input);
  sample.expected.forEach((term) => {
    if (!output.includes(term)) {
      fail(`${sample.label}: erwarteter Begriff fehlt: ${term}. Ergebnis: ${output}`);
    }
  });
  sample.blocked.forEach((term) => {
    if (output.includes(term)) {
      fail(`${sample.label}: ungepolishter Begriff bleibt sichtbar: ${term}. Ergebnis: ${output}`);
    }
  });
});

const glossarySource = fs.readFileSync(glossaryPath, 'utf8').replace(/\r\n/g, '\n');
[
  "label: 'Verbundübung'",
  "short: 'Eine Übung, bei der mehrere Gelenke und Muskelgruppen gleichzeitig arbeiten.'",
  "body: 'Verbundübungen sind meist die großen Basisübungen, zum Beispiel Bankdrücken, Kniebeugen, Rudern oder Klimmzüge.",
  "example: 'Schrägbank-Kurzhantel-Drücken trainiert beide Seiten getrennt.'",
  "short: 'Ein Gerät mit Seilzug, das konstanten Widerstand bietet.'",
  "body: 'Der Kabelzug hält die Spannung oft über die ganze Bewegung. Das ist praktisch für Flys, Pushdowns, Rows und viele Rumpf-Übungen.'",
  "body: 'Körpergewichtsübungen brauchen wenig Equipment und sind gut für Basisstärke, Kontrolle und Training unterwegs.'",
].forEach((term) => {
  if (!glossarySource.includes(term)) {
    fail(`glossary.js enthaelt nicht den erwarteten direkt deutschen Begriffserklaerungstext: ${term}`);
  }
});
[
  'Verbunduebung',
  'Basisuebungen',
  'Bankdruecken, Kniebeugen',
  'Schraegbank-Kurzhantel-Druecken',
  'Ein Geraet mit Seilzug',
  'Core-Übungen',
  'Koerpergewichtsuebungen',
  'Baender sind',
  '3 Saetze',
  "id: 'rir'",
  "label: 'Reserve'",
  'Wiederholungen noch im Tank',
  'Reserve hilft',
].forEach((term) => {
  if (glossarySource.includes(term)) {
    fail(`glossary.js enthaelt noch ungepolishten sichtbaren Begriffserklaerungstext: ${term}`);
  }
});

const userProfileSource = fs.readFileSync(userProfilePath, 'utf8').replace(/\r\n/g, '\n');
[
  'Leichter Überschuss mit viel Protein für Muskelaufbau.',
  "label: 'Stärker werden'",
  'Nahe Erhaltung mit etwas Extra-Energie für schwere Sätze.',
  'Viel Sport oder körperliche Arbeit',
  'Mehr Pause zwischen den Einheiten, eher Ganzkörper denken.',
  'Solider Rhythmus mit genug Erholung für große Muskelgruppen.',
  'Ausgewogen: genug Trainingsreiz, Regeneration bleibt wichtig.',
  'Hohe Frequenz: belastete Bereiche bewusst abwechseln.',
  'Sehr hohe Frequenz: Regenerationshinweise ernst nehmen.',
  'Normale Satzbereiche für regelmäßiges Training.',
  'Mehr Arbeitsvolumen, wenn Regeneration und Technik passen.',
].forEach((term) => {
  if (!userProfileSource.includes(term)) {
    fail(`userProfile.js enthaelt nicht den erwarteten direkt deutschen Profiltext: ${term}`);
  }
});
[
  'Ueberschuss',
  'Staerker werden',
  'fuer schwere Saetze',
  'koerperliche Arbeit',
  'Ganzkoerper',
  'grosse Muskelgruppen',
  'Recovery bleibt wichtig',
  'Recovery-Hinweise ernst nehmen',
  'fuer regelmaessiges Training',
  'Recovery und Technik passen',
  'bewusster rotieren',
].forEach((term) => {
  if (userProfileSource.includes(term)) {
    fail(`userProfile.js enthaelt noch ungepolishten sichtbaren Profiltext: ${term}`);
  }
});

const recoveryAdvisorSource = fs.readFileSync(recoveryAdvisorPath, 'utf8').replace(/\r\n/g, '\n');
[
  "import { formatMuscleLabel } from './displayLabels';",
  'const joinMuscleLabels = (items = []) => joinLabels(items.map(formatMuscleLabel));',
  'primaryText: `Noch belastet: ${joinMuscleLabels(loadedEntries.map((entry) => entry.muscle))}.`,',
].forEach((term) => {
  if (!recoveryAdvisorSource.includes(term)) {
    fail(`recoveryAdvisor.js nutzt nicht durchgaengig formatMuscleLabel fuer sichtbare Muskelgruppen: ${term}`);
  }
});
[
  'Bei ${shortLabel} achtet die Regeneration besonders darauf, stark belastete Bereiche nicht direkt wieder voll zu treffen.',
  'solange die großen Bereiche sinnvoll abwechseln.',
  'Bei ${shortLabel} siehst du nach den ersten Einheiten, welche Bereiche wieder bereit sind.',
  'Bei ${shortLabel} bleibt Abwechslung wichtig',
  'Nach deinem ersten gespeicherten Training ordnet die App deine Auswahl hier ein.',
  'Noch kein Trainingsverlauf.',
  'export const buildRecoveryMenuInsight = ({',
  "eyebrow: 'Nächster Schritt'",
  "title: 'Heute nicht voll treffen'",
  "title: 'Normal, aber nicht maximal'",
  "title: 'Normal trainierbar'",
  'Der Vorschlag setzt dort automatisch weniger Sätze an.',
  'Satzanzahl wurde für stark vorbelastete Bereiche vorsichtiger angesetzt',
  'Moderate Vorbelastung fließt in Reihenfolge und Satzanzahl ein',
  'Der Vorschlag muss nichts künstlich reduzieren.',
  'Regeneration passt: normale Satzbereiche für diese Auswahl',
  'Wähle den Fokus aus, dann ordnet die App ihn direkt ein.',
  'damit die Regeneration den konkreten Vorschlag',
  'Regeneration zeigt nach der Auswahl',
  'der Planer prüft die Auswahl direkt.',
].forEach((term) => {
  if (!recoveryAdvisorSource.includes(term)) {
    fail(`recoveryAdvisor.js enthaelt nicht den erwarteten direkt deutschen Recovery-Text: ${term}`);
  }
});
[
  'Nach dem ersten gespeicherten Training ordnet die App deine Auswahl hier ein.',
  'Noch keine Regenerationsdaten.',
  'sauber rotieren',
  'für die Rotation',
  'bleibt Rotation wichtig',
  'merkt sich die Regeneration später',
].forEach((term) => {
  if (recoveryAdvisorSource.includes(term)) {
    fail(`recoveryAdvisor.js enthaelt noch technischen Recovery-/Regenerationstext: ${term}`);
  }
});

const foodApiSource = fs.readFileSync(foodApiPath, 'utf8').replace(/\r\n/g, '\n');
[
  "'Hähnchenbrust, roh'",
  "'Hähnchenbrust, gegart'",
  "'Skyr-ähnlich: Griechischer Joghurt, fettfrei'",
  "'Hüttenkäse'",
  "'Süßkartoffel, roh'",
  "'Apfelsaft'",
  "'Apfel Red Delicious, roh'",
  "'Apfelmus, ungesüßt'",
  "'Reis weiß, roh'",
  "'Erdnüsse, roh'",
  "'Mandelmilch, ungesüßt'",
  "'Hafermilch, ungesüßt'",
  "'Kokosöl'",
  "'Schwarze Bohnen, Dose'",
  "'Cannellini-Bohnen, Dose'",
  "'Erbsen, Dose'",
  "'Walnüsse, roh'",
  "'Cashews, roh'",
  "'Haselnüsse, roh'",
  "'Paprika grün, roh'",
  "'Weiße Zwiebel, roh'",
  ".replace(/^Chicken,/i, 'Hähnchen,')",
].forEach((term) => {
  if (!foodApiSource.includes(term)) {
    fail(`foodApi.js enthaelt nicht den erwarteten direkt deutschen Nutrition-Anzeigenamen: ${term}`);
  }
});
[
  "'Haehnchenbrust",
  "'Huettenkaese'",
  "'Skyr-aehnlich",
  "'Suesskartoffel",
  "'Aepfel",
  "'Reis weiss",
  "'Erdnuesse",
  "'Mandelmilch, ungesuesst'",
  "'Hafermilch, ungesuesst'",
  "'Kokosoel'",
  "'Walnuesse",
  "'Haselnuesse",
  "'Paprika gruen",
  "'Weisse Zwiebel",
  ".replace(/^Chicken,/i, 'Haehnchen,')",
].forEach((term) => {
  if (foodApiSource.includes(term)) {
    fail(`foodApi.js enthaelt noch ungepolishten sichtbaren Nutrition-Anzeigenamen: ${term}`);
  }
});
[
  'const OFF_PRODUCT_SEARCH_FIELDS = [',
  "const OFF_PRODUCT_SEARCH_PAGE_SIZE = '80';",
  "const OFF_LEGACY_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';",
  'const OFF_LEGACY_SEARCH_URLS = [',
  "'https://world-de.openfoodfacts.org/cgi/search.pl'",
  "'https://de.openfoodfacts.org/cgi/search.pl'",
  "const OFF_SEARCH_INDEX_URL = 'https://search.openfoodfacts.org/search';",
  "const OFF_BROWSER_SEARCH_PROXY_URL = 'https://corsproxy.io/?';",
  'const SEARCH_TIMEOUT_MS = 12000;',
  'const ONLINE_PRODUCT_SEARCH_TIMEOUT_MS = 4500;',
  'const PRODUCT_SEED_TIMEOUT_MS = 4500;',
  'const PRODUCT_SPECIFIC_MATCH_SCORE = 180;',
  "const OFF_LEGACY_SEARCH_SORT = 'popularity_key';",
  'const OPEN_FOOD_FACTS_BRAND_VARIANT_LIMIT = 6;',
  'const OPEN_FOOD_FACTS_PRODUCT_QUERY_VARIANT_LIMIT = 5;',
  'const OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT = 3;',
  'const GERMAN_MARKET_COUNTRY_TAGS = new Set([',
  'const GERMAN_MARKET_STORE_TERMS = [',
  'const PRODUCT_BRAND_SEARCH_STOP_TERMS = new Set([',
  'const PRODUCT_FLAVOR_ALIAS_GROUPS = [',
  'const PRODUCT_TYPE_INTENT_TERMS = new Set([',
  'const isWebBrowserRuntime = () => (',
  'const normalizeTagList = (value) => (',
  'const uniqueOpenFoodFactsProducts = (products = []) => {',
  'const joinBrandAndProductName = (brand = \'\', name = \'\') => {',
  'const mergeOpenFoodFactsSearchPayloads = (payloads = []) => ({',
  'const collectOpenFoodFactsSearches = (promises = [], timeoutMs = ONLINE_PRODUCT_SEARCH_TIMEOUT_MS) => (',
  'const buildProductBrandSearchCandidate = (terms = [], brandStart = 0, brandLength = 1) => {',
  '...terms.slice(0, brandStart),',
  '...terms.slice(brandStart + brandLength),',
  'isEdgeBrand: brandStart === 0 || brandStart + brandLength === terms.length,',
  'const isUsefulProductBrandSearchCandidate = ({ brandTerms = [], remainingTerms = [] }) => {',
  "return remainingTerms.join('').length >= 3;",
  'const getProductBrandSearchVariants = (query = \'\') => {',
  '.slice(0, OPEN_FOOD_FACTS_PRODUCT_QUERY_VARIANT_LIMIT)',
  'if (terms.length < 2) return [];',
  'const candidates = [1, 2]',
  '.map((_, brandStart) => buildProductBrandSearchCandidate(terms, brandStart, brandLength)));',
  '.filter(isUsefulProductBrandSearchCandidate)',
  'brand: brandTerms.join(\' \'),',
  'query: remainingTerms.join(\' \'),',
  'score: (brandTerms.length === 1 ? 8 : 2) + (isEdgeBrand ? 3 : 0) + Math.min(4, remainingTerms.length),',
  '.sort((a, b) => b.score - a.score || a.brand.localeCompare(b.brand))',
  '.slice(0, OPEN_FOOD_FACTS_BRAND_VARIANT_LIMIT)',
  '.map(({ brand, query }) => ({ brand, query }));',
  'const buildOpenFoodFactsLegacySearchUrl = (',
  "legacyParams.set('sort_by', sortBy);",
  'const buildOpenFoodFactsBrandApiSearchUrl = ({ query, brand }) => {',
  "brands_tags: brandTag,",
  'if (callbackName) {',
  "legacyParams.set('callback', callbackName);",
  'Object.entries(extraParams).forEach(([key, value]) => {',
  'return `${searchUrl}?${legacyParams.toString()}&fields=${searchFields}`;',
  'const fetchOpenFoodFactsLegacySearch = async ({',
  'const fetchOpenFoodFactsBrandApiSearch = async (request) => (',
  "const OFF_BROWSER_LEGACY_SEARCH_URL = 'https://ssl-api.openfoodfacts.org/cgi/search.pl';",
  'const OFF_BROWSER_PRODUCT_SEARCH_FIELDS = [',
  'const getOpenFoodFactsLegacySearchUrls = () => (',
  'isWebBrowserRuntime() ? [OFF_BROWSER_LEGACY_SEARCH_URL] : OFF_LEGACY_SEARCH_URLS',
  'if (isWebBrowserRuntime()) return [\'\'];',
  'const getOpenFoodFactsLegacySearchRequests = (query) => {',
  'const queryVariants = getProductSearchQueryVariants(query)',
  '? OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT',
  ': OPEN_FOOD_FACTS_PRODUCT_QUERY_VARIANT_LIMIT);',
  'const sortModes = getOpenFoodFactsLegacySortModes(query);',
  'const primarySearchUrls = searchUrls.slice(0, 2);',
  'const focusedSearchUrls = searchUrls.slice(0, 1);',
  '(index === 0 ? primarySearchUrls : focusedSearchUrls).flatMap((searchUrl) => (',
  '(index === 0 ? sortModes : sortModes.slice(0, 1))',
  '.map((sortBy) => ({ query: variantQuery, searchUrl, sortBy, extraParams: baseExtraParams }))',
  'const brandVariantLimit = browserRuntime',
  'const brandRequests = queryVariants',
  '.flatMap((variantQuery) => getProductBrandSearchVariants(variantQuery))',
  '.slice(0, brandVariantLimit)',
  '.flatMap((variant) => focusedSearchUrls.map((searchUrl) => ({',
  "tagtype_0: 'brands',",
  "tag_contains_0: 'contains',",
  'tag_0: variant.brand,',
  'sortBy: \'\',',
  'const fetchOpenFoodFactsLegacySearches = (query) => collectOpenFoodFactsSearches(',
  'getOpenFoodFactsLegacySearchRequests(query).map((request) => fetchOpenFoodFactsLegacySearch(request))',
  'const getOpenFoodFactsBrandApiSearchRequests = (',
  'const fetchOpenFoodFactsBrandApiSearches = (query) => collectOpenFoodFactsSearches(',
  'getOpenFoodFactsBrandApiSearchRequests(query)',
  'const buildOpenFoodFactsIndexSearchUrl = (query, pageSize = OFF_PRODUCT_SEARCH_PAGE_SIZE) => {',
  'const buildOpenFoodFactsBrowserIndexSearchUrl = (query) => {',
  'fields: OFF_BROWSER_PRODUCT_SEARCH_FIELDS',
  'const buildOpenFoodFactsBrowserProxyUrl = (url) => (',
  'const buildOpenFoodFactsBrowserProxySearchUrl = (query) => (',
  'buildOpenFoodFactsBrowserProxyUrl(buildOpenFoodFactsBrowserIndexSearchUrl(query))',
  'const fetchOpenFoodFactsIndexSearches = (query) => collectOpenFoodFactsSearches(',
  'const fetchOpenFoodFactsBrowserIndexSearch = async (query) => parseJson(',
  'await fetchThroughBrowserProxy(buildOpenFoodFactsBrowserProxySearchUrl(query))',
  'const fetchOpenFoodFactsBrowserIndexSearches = (query) => collectOpenFoodFactsSearches(',
  '.slice(0, OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT)',
  'const fetchOpenFoodFactsBrowserLegacySearch = async (request) => parseJsonOrJsonp(',
  'await fetchThroughBrowserProxy(buildOpenFoodFactsBrowserProxyUrl(',
  'const fetchOpenFoodFactsBrowserLegacySearches = (query) => collectOpenFoodFactsSearches(',
  'const fetchOpenFoodFactsBrowserBrandApiSearch = async (request) => parseJson(',
  'const fetchOpenFoodFactsBrowserBrandApiSearches = (query) => collectOpenFoodFactsSearches(',
  'getOpenFoodFactsBrandApiSearchRequests(query, OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT)',
  'const fetchOpenFoodFactsSearchIndexFallback = async (query) => {',
  'fetchOpenFoodFactsBrandApiSearches(query),',
  'const fetchOpenFoodFactsLegacyJsonpSearch = ({',
  'const fetchOpenFoodFactsLegacyJsonpSearches = (query) => collectOpenFoodFactsSearches(',
  'getOpenFoodFactsLegacySearchRequests(query).map((request) => fetchOpenFoodFactsLegacyJsonpSearch(request))',
  'const fetchOpenFoodFactsBrowserSearches = async (query) => {',
  'fetchOpenFoodFactsBrowserIndexSearches(query).catch(() => ({ products: [] }))',
  'fetchOpenFoodFactsBrowserLegacySearches(query).catch(() => ({ products: [] }))',
  'fetchOpenFoodFactsBrowserBrandApiSearches(query).catch(() => ({ products: [] }))',
  'return mergeOpenFoodFactsSearchPayloads([indexPayload, legacyPayload, brandApiPayload]);',
  'const fetchOpenFoodFactsIndexSearch = async (query) => {',
  'return parseJson(await fetch(buildOpenFoodFactsIndexSearchUrl(query)))',
  'const parseJsonOrJsonp = async (response) => {',
  'const directProductNames = uniqueProductTexts(',
  'const genericProductNames = uniqueProductTexts(',
  'const name = directProductNames[0] || genericProductNames[0];',
  'const displayName = joinBrandAndProductName(brand, name);',
  'productNameText: normalizeSearchText(directProductNames.join(\' \')),',
  'genericNameText: normalizeSearchText(genericProductNames.join(\' \')),',
  'normalizedName.startsWith(normalizedBrand)',
  'countryTags,',
  'storeTags,',
  'categoryTags,',
  'const getGermanMarketScore = (food = {}) => {',
  'score += getGermanMarketScore(food);',
  'const hasSeededProductMatches = getSeededProductCodesForQuery(trimmed).length > 0;',
  'const seededProductsCoverQuery = seededProductMatchCoversFullQuery(trimmed);',
  'const localResultsToKeep = localResults.filter((food) => (',
  'const leadingProductLimit = 8;',
  'const productSearchPromise = (',
  '? fetchOpenFoodFactsBrowserSearches(trimmed)',
  ': fetchOpenFoodFactsSearchIndexFallback(trimmed)',
  'seededProductsPromise,',
  '...seededProducts,',
  'script.src = buildOpenFoodFactsLegacySearchUrl(query, callbackName, searchUrl, extraParams, sortBy);',
  "search_simple: '1'",
  "action: 'process'",
  'page_size: OFF_PRODUCT_SEARCH_PAGE_SIZE',
  'fields: OFF_PRODUCT_SEARCH_FIELDS',
  "products: Array.isArray(indexData?.hits) ? indexData.hits : []",
  "Array.isArray(value)",
  'const countTermMatches = (text = \'\', terms = []) => (',
  'const isLikelyProductBrandTerm = (term = \'\') => (',
  'const getProductBrandAnchorTerms = (terms = []) => terms.filter(isLikelyProductBrandTerm);',
  'const getProductTypeIntentTerms = (terms = []) => terms.filter((term) => (',
  'PRODUCT_TYPE_INTENT_TERMS.has(term)',
  'const getProductFlavorGroupIndexes = (terms = []) => {',
  'const hasConflictingProductFlavor = (identityText = \'\', queryTerms = [], productAliasTerms = []) => {',
  'return Number.NEGATIVE_INFINITY;',
  '.filter((entry) => Number.isFinite(entry.score) && entry.score > 0)',
  "const phraseCanMatch = normalizedQuery.includes(' ') || normalizedQuery.length >= 4;",
  'const matchedFoundationTerms = countTokenTermMatches(',
  'if (!hasExactPhraseMatch && !hasSafePhraseMatch && matchedFoundationTerms === 0) return 0;',
  'if (queryTerms.length > 1 && !hasExactPhraseMatch && !hasSafePhraseMatch && matchedFoundationTerms < queryTerms.length) return 0;',
  'const isProductResult = isOpenFoodFactsResult(food);',
  'const directProductIdentityText = isProductResult',
  'const directProductIdentityVariants = uniqueTerms(',
  'const matchedNameTerms = countTokenTermMatches(combined, queryTerms);',
  'const matchedAliasTerms = countTermMatches(searchText, aliasTerms);',
  'const matchedIdentityTerms = countTokenTermMatches(directProductIdentityText, queryTerms);',
  'const directProductIdentityPhraseMatch = queryPhraseVariants.some((phrase) => (',
  'const requiresProductIdentitySignal = (',
  'const hasProductIdentitySignal = (',
  'directProductIdentityPhraseMatch ||',
  'matchedIdentityTerms >= queryTerms.length ||',
  'matchedIdentityAliasTerms >= productAliasTerms.length',
  'if (!hasProductIdentitySignal && !hasBrandAnchoredNearProductMatch) return Number.NEGATIVE_INFINITY;',
  "const compactSearchText = (value = '') => normalizeSearchText(value).replace(/\\s+/g, '');",
  "const foldGermanAsciiUmlauts = (value = '') => String(value || '')",
  "const getGermanSearchTextVariants = (value = '') => {",
  'const foldedQuery = foldGermanAsciiUmlauts(normalizedQuery);',
  'const foldedProductAliasQuery = foldGermanAsciiUmlauts(productAliasQuery);',
  'const getCompactGermanSearchTextVariants = (value = \'\') => {',
  "const canTokenMatchTerm = (token = '', term = '') => {",
  'const tokenVariants = uniqueTerms(token, foldGermanAsciiUmlauts(token));',
  'const termVariants = uniqueTerms(term, foldGermanAsciiUmlauts(term));',
  '(termVariant.length >= 4 && tokenVariant.startsWith(termVariant))',
  'const countTokenTermMatches = (text = \'\', terms = []) => {',
  'const compactTextVariants = getCompactGermanSearchTextVariants(text);',
  'getCompactGermanSearchTextVariants(term).some((termVariant) => (',
  'tokens.some((token) => canTokenMatchTerm(token, term))',
  'const foodIdentityCoversQueryTerms = (food = {}, queryTerms = []) => {',
  'return countTokenTermMatches(identityText, queryTerms) >= queryTerms.length;',
  'const matchedProductTerms = countTokenTermMatches(productMatchText, queryTerms);',
  'const brandAnchorTerms = getProductBrandAnchorTerms(queryTerms);',
  'const matchedBrandAnchorTerms = countTokenTermMatches(directProductIdentityText, brandAnchorTerms);',
  'const nearProductTerms = uniqueTerms(queryTerms, productAliasTerms)',
  'const matchedNearProductTerms = countTokenTermMatches(directProductIdentityText, nearProductTerms);',
  'const productTypeIntentTerms = getProductTypeIntentTerms(uniqueTerms(queryTerms, productAliasTerms));',
  'const matchedProductTypeIntentTerms = countTokenTermMatches(directProductIdentityText, productTypeIntentTerms);',
  'const relevanceTerms = uniqueTerms(queryTerms, productAliasTerms);',
  'const isReadyProteinPuddingQuery = (',
  "relevanceTerms.includes('protein')",
  "relevanceTerms.includes('pudding')",
  "term === 'powder' || term === 'pulver'",
  'productAliasTerms.length === 0 &&',
  'matchedAliasTerms >= aliasTerms.length',
  'const productMatchTextVariants = uniqueTerms(productMatchText, foldGermanAsciiUmlauts(productMatchText));',
  'const queryPhraseVariants = uniqueTerms(queryPhrases, queryPhrases.map(foldGermanAsciiUmlauts));',
  'const compactProductMatchTextVariants = getCompactGermanSearchTextVariants(productMatchText);',
  'compactProductMatchTextVariants.some((textVariant) => textVariant.includes(phraseVariant))',
  'if (isProductResult && queryTerms.length > 1 && !brand) score -= 70;',
  'if (isProductResult && isReadyProteinPuddingQuery && (Number(food.p) >= 30 || Number(food.kcal) >= 220)) {',
  'score -= 220;',
  'queryTerms.length === 0 ||',
  'const hasBrandAnchoredNearProductMatch = (',
  'options.allowNearProductMatches &&',
  'matchedBrandAnchorTerms >= brandAnchorTerms.length',
  'matchedNearProductTerms > 0',
  'productTypeIntentTerms.length === 0 ||',
  'matchedProductTypeIntentTerms >= productTypeIntentTerms.length',
  '!hasConflictingProductFlavor(directProductIdentityText, queryTerms, productAliasTerms)',
  'const hasProductCoverage = hasStrictProductCoverage || hasBrandAnchoredNearProductMatch;',
  'if (queryTerms.length > 1 && matchedProductTerms >= queryTerms.length) score += 26;',
  'if (queryTerms.length > 1 && matchedIdentityTerms >= queryTerms.length) score += 180;',
  'score += matchedIdentityTerms * 16;',
  'if (hasBrandAnchoredNearProductMatch) {',
  'const aliasedLocalMultiwordMismatch = (',
  'if (aliasedLocalMultiwordMismatch) return Number.NEGATIVE_INFINITY;',
  '[/(^|[^a-z0-9])reis([^a-z0-9]|$)/i, \'rice\']',
  '[/(^|[^a-z0-9])milch([^a-z0-9]|$)/i, \'milk\']',
  "[/hafermilch|oat\\s+milk/i, 'oat milk']",
  "[/mandelmilch|almond\\s+milk/i, 'almond milk']",
  "[/kokosoel|kokosol|coconut\\s+oil/i, 'oil coconut']",
  "[/schlagsahne|sahne|heavy\\s+cream/i, 'cream heavy']",
  "[/saure\\s+sahne|sauerrahm|schmand|sour\\s+cream/i, 'cream sour full fat']",
  "[/buttermilch|butter\\s+milk/i, 'buttermilk low fat']",
  "[/buchweizen|buckwheat/i, 'buckwheat whole grain']",
  "[/wildreis|wild\\s+rice/i, 'wild rice']",
  "[/roter\\s+reis|red\\s+rice/i, 'rice red']",
  "[/(koernig|koerniger|koernige|koernigem|kornig|korniger|kornige|kornigem)\\s+(frischkaese|frischkase|cottage)|cottage\\s+cheese/i, 'cottage cheese']",
  "[/schwarze\\s+bohnen|black\\s+beans/i, 'beans black canned']",
  "[/cannellini|weisse\\s+bohnen|weise\\s+bohnen|white\\s+beans/i, 'beans cannellini']",
  "[/(^|[^a-z0-9])(erbse|erbsen)([^a-z0-9]|$)/i, 'peas green sweet canned']",
  "[/(^|[^a-z0-9])(mais|zuckermais|maiskolben|sweet\\s+corn)([^a-z0-9]|$)/i, 'corn sweet raw']",
  "[/rucola|arugula/i, 'arugula raw']",
  "[/aprikose|aprikosen|apricot/i, 'apricot raw']",
  "[/frischkaese|frischkase|frischkäse|cream\\s+cheese/i, 'cream cheese']",
  "[/parmesan/i, 'cheese parmesan']",
  "[/speck|bacon/i, 'pork cured bacon cooked']",
  "[/kochschinken|schinken|ham/i, 'ham sliced']",
  "[/wuerstchen|würstchen|wurstchen|wiener|frankfurter|hot\\s*dog/i, 'frankfurter beef']",
  "[/haehnchenhack|hahnchenhack|hackfleisch\\s+(haehnchen|hahnchen|huhn)|chicken\\s+ground|ground\\s+chicken/i, 'chicken ground raw']",
  "[/haehnchenfluegel|hahnchenflugel|chicken\\s+wing/i, 'chicken wing']",
  "[/rinderfilet|filetsteak|beef\\s+tenderloin|tenderloin\\s+steak/i, 'beef loin tenderloin']",
  "[/schweinefilet|pork\\s+tenderloin/i, 'pork loin tenderloin boneless raw']",
  "[/kuerbiskern|kurbiskern|kuerbiskerne|kurbiskerne|pumpkin\\s+seeds/i, 'pumpkin seeds raw']",
  "[/sonnenblumenkern|sonnenblumenkerne|sunflower\\s+seeds/i, 'sunflower seed raw']",
  "[/chia|chiasamen|chia\\s+seeds/i, 'chia seeds raw']",
  "[/leinsamen|flaxseed/i, 'flaxseed ground']",
  "[/sardelle|sardellen|anchovies|anchovy/i, 'anchovies canned']",
  "[/^Buckwheat, whole grain/i, 'Buchweizen, ganz']",
  "[/^Wild rice/i, 'Wildreis, trocken']",
  "[/^Rice, red/i, 'Roter Reis, roh']",
  "[/^Arugula/i, 'Rucola, roh']",
  "[/^Apricot/i, 'Aprikose, roh']",
  "[/^Anchovies/i, 'Sardellen, Dose in Olivenöl']",
  "[/^Corn, sweet/i, 'Mais, roh']",
  "[/^Cream cheese/i, 'Frischkäse']",
  "[/^Cream, heavy/i, 'Sahne']",
  "[/^Cream, sour/i, 'Saure Sahne']",
  "[/^Buttermilk, low fat/i, 'Buttermilch, fettarm']",
  "[/^Pork, cured, bacon/i, 'Speck, gegart']",
  "[/^Ham, sliced, pre-packaged/i, 'Kochschinken, fettarm']",
  "[/^Frankfurter, beef/i, 'Rindswürstchen']",
  "[/^Chicken, ground/i, 'Hähnchenhack, roh']",
  "[/^Chicken, wing/i, 'Hähnchenflügel, roh']",
  "[/^Beef, ribeye/i, 'Ribeye-Steak, roh']",
  "[/^Pork, loin, tenderloin/i, 'Schweinefilet, roh']",
  "[/^Seeds, pumpkin/i, 'Kürbiskerne, roh']",
  "[/^Chia seeds/i, 'Chiasamen, roh']",
  "[/walnuss|walnusse|walnuesse|walnut/i, 'walnuts raw']",
  "[/cashew/i, 'cashew nuts raw']",
  "[/haselnuss|haselnusse|haselnuesse|hazelnut/i, 'hazelnuts raw']",
  "const OFF_PRODUCT_SEARCH_PAGE_SIZE = '80';",
  "'product_name_de'",
  "'generic_name_de'",
  "'countries_tags'",
  "'stores_tags'",
  "'categories_tags'",
  'const uniqueProductTexts = (...values) => {',
  "searchText: normalizeSearchText([...productNames, brand].filter(Boolean).join(' ')),",
  'const hasStrictProductCoverage = (',
  'const PRODUCT_QUERY_ALIAS_REPLACEMENTS = [',
  "[/\\beiweiss\\s+pudding\\b/g, 'protein pudding']",
  "[/\\bproteinpudding\\b/g, 'protein pudding']",
  "[/\\bproteinbar\\b/g, 'protein bar']",
  "[/\\bmilchreis\\b/g, 'rice pudding']",
  "[/\\bschoko\\b/g, 'chocolate']",
  "[/\\bzuckerfrei\\b/g, 'zero sugar']",
  "[/\\berdbeere\\b/g, 'strawberry']",
  "[/\\bhimbeere\\b/g, 'raspberry']",
  "[/\\bkirsche\\b/g, 'cherry']",
  "[/\\bkaramell\\b/g, 'caramel']",
  "[/\\bkokos\\b/g, 'coconut']",
  "[/\\bzitrone\\b/g, 'lemon']",
  "[/\\bvanille\\b/g, 'vanilla']",
  'const getProductQueryAlias = (query = \'\') => {',
  'const getProductSearchQueryVariants = (query = \'\') => {',
  'const primaryProductQueries = productAliasQuery && productAliasQuery !== normalizedQuery',
  '? [productAliasQuery, foldedProductAliasQuery, trimmed, normalizedQuery, foldedQuery]',
  'const PRODUCT_QUERY_BARCODE_SEEDS = [',
  "terms: ['nutella', 'nuss nougat creme', 'haselnusscreme', 'hazelnut spread']",
  "terms: ['kinder pingui', 'pingui']",
  "codes: ['4008400290423']",
  "terms: ['milka joghurt', 'milka schokolade joghurt', 'milka crispy joghurt']",
  "codes: ['4025700001450', '7622400904608']",
  "terms: ['rewe protein pudding', 'rewe high protein pudding', 'high protein pudding rewe']",
  "codes: ['4337256327817', '4337256177832']",
  "terms: ['rewe high protein pudding schoko', 'rewe high protein pudding schokolade', 'rewe high protein pudding chocolate', 'high protein pudding rewe schoko', 'high protein pudding rewe chocolate']",
  "codes: ['4337256382564']",
  "terms: ['ehrmann pudding', 'pudding ehrmann', 'pudding ehrmann vanille', 'ehrmann protein pudding', 'ehrmann high protein pudding', 'high protein pudding ehrmann']",
  "codes: ['4002971247602']",
  "terms: ['ehrmann high protein pudding schoko', 'ehrmann high protein pudding schokolade', 'ehrmann high protein pudding chocolate', 'high protein pudding ehrmann schoko', 'high protein pudding ehrmann chocolate']",
  "codes: ['4002971243703']",
  "terms: ['ja milchreis', 'ja! milchreis', 'ja milchreis classic']",
  "codes: ['4337256770200', '4337256028264']",
  "terms: ['muller milchreis', 'mueller milchreis', 'milchreis klassik']",
  "codes: ['40255699', '4025500170615', '4025500303297']",
  "terms: ['muller milchreis erdbeer', 'muller milchreis erdbeere', 'mueller milchreis erdbeer', 'mueller milchreis erdbeere', 'milchreis erdbeer muller', 'milchreis erdbeere muller']",
  "codes: ['40255613']",
  "terms: ['fanta zero', 'fanta zero orange', 'fanta orange zero', 'fanta zero sugar', 'fanta ohne zucker']",
  "codes: ['54491397']",
  "terms: ['dr oetker pudding', 'oetker pudding', 'dr oetker high protein pudding', 'oetker high protein pudding']",
  "codes: ['4023600013498', '4023600013511', '4000521200213']",
  "terms: ['monster energy', 'monster energy drink']",
  "codes: ['5060337504072']",
  "terms: ['ja protein pudding', 'ja! protein pudding', 'ja high protein pudding', 'ja! high protein pudding', 'ja protein pudding schoko', 'ja high protein pudding schoko']",
  "codes: ['4337527655564']",
  "terms: ['bifi roll', 'bi fi roll', 'bifi snack']",
  "codes: ['4251097410289']",
  "terms: ['skyr vanille', 'skyr vanilla', 'milbona skyr vanille', 'milbona skyr vanilla']",
  "codes: ['4056489491248']",
  "terms: ['monte', 'zott monte']",
  "codes: ['4014500036830']",
  "terms: ['barilla spaghetti', 'barilla pasta', 'barilla nudeln']",
  "codes: ['8076800195057']",
  "terms: ['protein bar', 'proteinbar', 'proteinriegel', 'eiweissriegel', 'eiweiss riegel', 'eiweiss bar', 'eiweißriegel']",
  "codes: ['4058172969362', '7340001800999']",
  "const compactNormalizedQuery = normalizedQuery.replace(/\\s+/g, '');",
  'const queryTerms = getQueryTerms(normalizedQuery);',
  "const compactNormalizedTerm = normalizedTerm.replace(/\\s+/g, '');",
  'const tokenTermMatches = (',
  'normalizedTermTerms.every((termPart) => queryTerms.includes(termPart))',
  'const phraseTermMatches = (',
  'compactNormalizedQuery.includes(compactNormalizedTerm)',
  'compactNormalizedQuery === compactNormalizedTerm',
  'const maxMatchedTermWordCount = Math.max(',
  'const specificSeedEntries = matchedSeedEntries.filter((entry) => (',
  'const seededProductResultsWithFullCoverage = seededProductResults.filter((food) => (',
  'const compactMatchedSeedText = compactSearchText(matchedSeedTerms.join(\' \'));',
  'compactMatchedSeedText.includes(compactQuery)',
  'const boostedSeedIds = new Set(seededProductResultsWithFullCoverage.map((food) => food.id));',
  'const getSeededProductMatchesForQuery = (query = \'\') => {',
  'const seededProductMatchCoversFullQuery = (query = \'\') => {',
  'const fetchSeededProductResultsByQuery = async (query) => {',
  'const browserSeedFetchLimit = Math.max(1, ...matches.map((match) => match.fetchLimit || 1));',
  'const matchesToFetch = isWebBrowserRuntime() ? matches.slice(0, browserSeedFetchLimit) : matches;',
  'const seededProductsPromise = withTimeout(',
  'PRODUCT_SEED_TIMEOUT_MS',
  'ONLINE_PRODUCT_SEARCH_TIMEOUT_MS',
  'const productTopCoversQueryTerms = foodIdentityCoversQueryTerms(productResults[0], queryTerms);',
  'const productTopCoversProductAliasTerms = foodIdentityCoversQueryTerms(productResults[0], productAliasTerms);',
  'productTopCoversProductAliasTerms ||',
  'const localTopCoversQueryTerms = foodIdentityCoversQueryTerms(localResults[0], queryTerms);',
  '(hasSeededProductMatches || productAliasTerms.length > 1) &&',
  'queryHasLocalAlias &&',
  'const queryHasLocalAlias = Boolean(normalizedUsdaQuery && normalizedUsdaQuery !== normalizedQuery);',
  'const productCanOvertakeLocalAlias = (',
  '!localTopCoversQueryTerms',
  'const shouldWaitForProductResults = (',
  '(queryLooksProductSpecific && hasSeededProductMatches) ||',
  'localAliasNeedsProductLookup ||',
  'if (strongLocalMatch && !shouldWaitForProductResults) {',
  'return uniqueById(localResults).slice(0, 16);',
  'shouldWaitForProductResults ? SEARCH_TIMEOUT_MS : LOCAL_FOUNDATION_TIMEOUT_MS',
  'const strictProductResults = rankFoodSearchResults(openFoodFactsFoods, trimmed);',
  '(!strongLocalMatch || localAliasNeedsProductLookup)',
  'rankFoodSearchResults(openFoodFactsFoods, trimmed, { allowNearProductMatches: true })',
  "const seededProductResults = productResults.filter((food) => (food.tags || []).includes('product-seed'));",
  'if (seededProductResults.length > 0) {',
  'const boostedSeededProductResults = seededProductResultsWithFullCoverage.map((food) => ({',
  'PRODUCT_SPECIFIC_MATCH_SCORE + 1000',
  '...boostedSeededProductResults,',
  'const productResultShouldLead = (',
  'seededProductsCoverQuery ||',
  'const leadingProductResults = localAliasNeedsProductLookup',
  '(localResults[0]?.searchScore || PRODUCT_SPECIFIC_MATCH_SCORE) + PRODUCT_SPECIFIC_MATCH_SCORE - index',
  'const productLeadScore = leadingProductResults[0]?.searchScore || 0;',
  '...leadingProductResults,',
  '...localResultsToKeep,',
  '.catch(() => ({ products: [] }))',
].forEach((term) => {
  if (!foodApiSource.includes(term)) {
    fail(`foodApi.js enthaelt nicht das erwartete striktere Produkt-Suchranking: ${term}`);
  }
});
[
  '.catch(async () => fetchOpenFoodFactsApiSearch(trimmed))',
  'const fetchOpenFoodFactsBrowserSearches = (query) => fetchOpenFoodFactsLegacySearches(query);',
  "callbackName = 'offSearchCallback'",
  'callback: callbackName',
].forEach((term) => {
  if (foodApiSource.includes(term)) {
    fail(`foodApi.js enthaelt noch den instabilen Produkt-Suchfallback: ${term}`);
  }
});
[
  'grossen Bereiche',
  'spaeter deine gespeicherten Workouts fuer',
  'gespeicherten Workouts',
  'weniger Saetze',
  'wurde fuer stark',
  'fliesst in Reihenfolge',
  'nichts kuenstlich',
  'Waehle den Fokus',
  'Planer prueft',
  'nutzt Recovery später',
  'Noch keine Recovery-Daten',
  'Recovery passt',
  'damit Recovery',
  'Recovery zeigt',
].forEach((term) => {
  if (recoveryAdvisorSource.includes(term)) {
    fail(`recoveryAdvisor.js enthaelt noch ungepolishten sichtbaren Recovery-Text: ${term}`);
  }
});

const exerciseDatabaseSource = fs.readFileSync(exerciseDatabasePath, 'utf8').replace(/\r\n/g, '\n');
[
  "description: 'Klassische Grundübung für die gesamte Brust.",
  "tips: 'Schulterblätter zusammenziehen und fest in die Bank drücken.",
  "description: 'Die Königsdisziplin. Ganzer Rücken, Beine und Rumpf werden stark beansprucht.'",
  "description: 'Kabelzug-Übung zum Training des Latissimus.",
  "tips: 'Rumpf anspannen. Stange von Schlüsselbein senkrecht nach oben drücken.'",
  "tips: 'Knie in Zehenrichtung. Mindestens parallel gehen. Rumpf fest anspannen.'",
  "description: 'Seitliche Planke für Obliques und Rumpfstabilität. Halteposition.'",
  "description: 'Unterarmstütz für die gesamte Rumpfstabilisierung. Statische Halteposition.'",
  "description: 'Dynamische Planke mit abwechselndem Knieheben. Cardio und Rumpfspannung kombiniert.'",
  "description: 'Rollout mit dem Ab-Wheel für sehr hohe Spannung auf Bauch und Rumpf.'",
  "description: 'Anti-Rotationsübung am Kabelzug für seitliche Bauchmuskeln und Rumpfstabilität.'",
  "description: 'Drehende Schulterpresse benannt nach Arnold Schwarzenegger. Trainiert alle drei Schulterköpfe.",
  "tips: 'Großer Schritt nach vorne.",
  "description: 'Liegestütz mit erhöhten Füßen für einen stärkeren Fokus",
].forEach((term) => {
  if (!exerciseDatabaseSource.includes(term)) {
    fail(`database.js enthaelt nicht den erwarteten direkt deutschen Uebungsdatenbank-Text: ${term}`);
  }
});
const exerciseDatabaseCopyLines = exerciseDatabaseSource
  .split(/\r?\n/)
  .filter((line) => /^\s*(description|tips):/.test(line));
[
  'Grunduebung',
  'Koerper',
  'Oberkoerper',
  'Ruecken',
  'Schraeg',
  'Druecken',
  'druecken',
  'fuer',
  'ueber',
  'Uebung',
  'uebung',
  'Koenig',
  'Anfaenger',
  'staerker',
  'Hueft',
  'Huefte',
  'Fuesse',
  'Fuss',
  'Haende',
  'Handflaechen',
  'aussen',
  'Hoehe',
  'hoehe',
  'erhoeht',
  'Stabilitaet',
  'Mobilitaet',
  'Intensitaet',
  'Wirbelsaeule',
  'Geraet',
  'Aufwaermung',
  'noetig',
  'oeffnen',
  'Schulterblatter',
  'Schulterkoepfe',
  'stuetzen',
  'haengen',
  'Grosser Schritt',
  'Liegestuetz',
  'Core',
].forEach((term) => {
  const badLine = exerciseDatabaseCopyLines.find((line) => line.includes(term));
  if (badLine) {
    fail(`database.js enthaelt in description/tips noch ungepolishten sichtbaren Text: ${term}. Zeile: ${badLine.trim()}`);
  }
});

visibleFallbackPaths.forEach((filePath) => {
  const fileSource = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  if (fileSource.includes('Workout Preset')) {
    fail(`${path.relative(root, filePath)} enthaelt noch den sichtbaren alten Begriff "Workout Preset".`);
  }
});

const appSource = fs.readFileSync(appPath, 'utf8').replace(/\r\n/g, '\n');
if (!appSource.includes('accessibilityRole="tab"')) {
  fail('App.js versieht die Hauptnavigation nicht mit der Accessibility-Rolle "tab".');
}
if (!appSource.includes('accessibilityLabel={`${tab.label} öffnen`}')) {
  fail('App.js versieht die Hauptnavigation nicht mit klaren Tab-Accessibility-Labels.');
}
if (!appSource.includes('accessibilityState={{ selected: active }}')) {
  fail('App.js versieht die Hauptnavigation nicht mit selected-State fuer aktive Tabs.');
}
if (!appSource.includes('aria-selected={active}')) {
  fail('App.js bildet den aktiven Tab im Web nicht als aria-selected ab.');
}

const cardSource = fs.readFileSync(cardPath, 'utf8').replace(/\r\n/g, '\n');
if (!cardSource.includes('...pressableProps')) {
  fail('Card.js reicht Accessibility-Props fuer Karten nicht durch.');
}
if (cardSource.includes('onPress ? pressableProps : {}')) {
  fail('Card.js reicht Accessibility-Props nur fuer klickbare Karten durch.');
}

const buttonSource = fs.readFileSync(buttonPath, 'utf8').replace(/\r\n/g, '\n');
[
  'accessibilityLabel={accessibilityLabel || label}',
  'accessibilityHint={accessibilityHint}',
  'const mergedAccessibilityState = { ...(accessibilityState || {}), disabled: !!disabled };',
].forEach((term) => {
  if (!buttonSource.includes(term)) {
    fail(`Button.js enthaelt nicht das erwartete zentrale Button-Accessibility-Merkmal: ${term}`);
  }
});

const homeViewSource = fs.readFileSync(homeViewPath, 'utf8').replace(/\r\n/g, '\n');
[
  'accessibilityLabel="Neues Training planen öffnen"',
  'accessibilityHint="Öffnet den Planer für ein neues Training"',
  'accessibilityLabel="Ernährung erfassen öffnen"',
  'accessibilityHint="Öffnet den Ernährungsbereich zum Erfassen von Lebensmitteln"',
  'accessibilityLabel="Regenerationskarte öffnen"',
  'accessibilityHint="Öffnet das Regenerationsmenü mit belasteten Bereichen"',
  '<Text style={styles.metricLabel}>Rekorde</Text>',
  '<Text style={styles.metricLabel}>Regeneration</Text>',
  'accessibilityLabel="Training mit Auswahl planen öffnen"',
  'accessibilityHint="Öffnet den Planer mit Muskel- und Equipment-Auswahl"',
  'accessibilityLabel="Leistungsdaten öffnen"',
  'accessibilityHint="Öffnet Daten, Verlauf und Bestleistungen"',
  'const trainingSeriesMeta = currentStreak > 1',
  "currentStreak === 1\n      ? 'Serie gestartet'",
  'accessibilityLabel={`Einheiten: ${state.history.length}. ${trainingSeriesMeta}`}',
  'const hasSmartSuggestionAction = Boolean(suggestion.food && nutritionEnabled);',
  "smartSuggestionAccessibilityLabel = hasSmartSuggestionAction\n    ? 'Ernährung zum Coach-Hinweis öffnen'",
  "setSuggestionNotice('Öffne Ernährung zum Eintragen.');",
  "setView('nutrition');",
  '<ProgressRing progress={progress} label={`${nutritionProgressPercent}%`} />',
  'accessibilityRole={hasSmartSuggestionAction ? \'button\' : undefined}',
  'accessibilityLabel={smartSuggestionAccessibilityLabel}',
  'accessibilityHint={smartSuggestionAccessibilityHint}',
  'accessibilityLabel={`Smart-Vorschlag Status: ${suggestionNotice}`}',
  'aria-live="polite"',
  '{hasSmartSuggestionAction ? <Feather name="arrow-up-right" size={18} color={COLORS.textSec} /> : null}',
  '${formatMuscleLabel(topRecoveryItem.muscle)} ${topRecoveryState.label}',
  'Stärkster Bereich ${formatMuscleLabel(topRecoveryItem.muscle)} ${topRecoveryState.label}.',
  'accessibilityLabel="Trainingsreport zur letzten Belastung öffnen"',
  'accessibilityHint="Öffnet den zuletzt gespeicherten Trainingsreport mit Analyse, Plan-Ist-Vergleich und nächstem Schritt"',
  '<Text style={styles.reportCardActionText}>Trainingsreport öffnen</Text>',
  'accessibilityLabel="Letzte Einheiten in Daten ansehen"',
  'accessibilityHint="Öffnet die Datenansicht mit dem Trainingsverlauf"',
  '<View style={styles.recoveryModal} accessibilityViewIsModal>',
  '<Text style={styles.modalEyebrow}>Regeneration</Text>',
  '<Text style={styles.modalTitle} accessibilityRole="header">Regeneration</Text>',
  'accessibilityLabel={recoveryModalStatusLabel}',
  'Regeneration: Noch kein Trainingsverlauf. Nach deinem ersten gespeicherten Training zeigt die App belastete Bereiche.',
  'Noch kein Trainingsverlauf',
  'Nach deinem ersten gespeicherten Training zeigt die App, welche Bereiche noch belastet sind.',
  'accessibilityLiveRegion="polite"',
  'const recoveryMenuInsight = useMemo(() => (',
  'accessibilityLabel={`Regeneration nächster Schritt: ${formatGermanText(recoveryMenuInsight.title)}. ${formatGermanText(recoveryMenuInsight.body)}`}',
  '<Text style={styles.recoveryNextStepEyebrow}>{formatGermanText(recoveryMenuInsight.eyebrow)}</Text>',
  '<Text style={styles.recoveryNextStepTitle}>{formatGermanText(recoveryMenuInsight.title)}</Text>',
  'const muscleLabel = formatMuscleLabel(item.muscle);',
  'accessibilityLabel={`Regenerationsbereich ${muscleLabel}: ${statusLabel}, ${percent} Prozent.`}',
  '<Text style={styles.recoveryListTitle}>{muscleLabel}</Text>',
  'accessibilityLabel="Regeneration schließen"',
  'accessibilityHint="Schließt das Regenerationsmenü"',
  'accessibilityLabel="Training aus Regeneration planen"',
  'accessibilityHint="Schließt das Regenerationsmenü und öffnet den Planer"',
  'accessibilityLabel="Regenerationsdaten ansehen"',
  'accessibilityHint="Schließt das Regenerationsmenü und öffnet die Datenansicht"',
].forEach((term) => {
  if (!homeViewSource.includes(term)) {
    fail(`HomeView enthaelt nicht das erwartete Home-Accessibility-Label: ${term}`);
  }
});
if (!homeViewSource.includes('} Üb.</Text>')) {
  fail('HomeView nutzt nicht das erwartete deutsche Kurzlabel "Üb." fuer letzte Einheiten.');
}
if (homeViewSource.includes('} Ex</Text>')) {
  fail('HomeView enthaelt noch das sichtbare englische Kurzlabel "Ex" in letzte Einheiten.');
}
if (!homeViewSource.includes("`Noch ${remainingCals} kcal bis zum Tagesziel.`")) {
  fail('HomeView nutzt nicht die klare Tagesziel-Restcopy.');
}
[
  'Workout planen öffnen',
  'neues Workout',
  'Sobald du ein Workout speicherst',
  'Erst ein Workout abschließen',
  'Workout aus Regeneration planen',
  '>Workout planen</Text>',
  '>Recovery</Text>',
  'Noch keine Recovery-Daten',
  'Regeneration: Noch keine Regenerationsdaten',
  'Noch keine Regenerationsdaten',
  'Sobald du ein Training speicherst, erscheint hier deine Regeneration.',
  'Noch kein Verlauf',
].forEach((term) => {
  if (homeViewSource.includes(term)) {
    fail(`HomeView enthaelt noch altes Home-/Recovery-Workout-Wording: ${term}`);
  }
});
[
  'accessibilityLabel="Profil einrichten öffnen"',
  'accessibilityLabel="Profil bearbeiten"',
  'Profil einrichten',
  'Equipment offen',
].forEach((term) => {
  if (homeViewSource.includes(term)) {
    fail(`HomeView enthaelt noch einen Profil-Setup-Einstieg statt Einstellungen: ${term}`);
  }
});
[
  '<Text style={styles.metricLabel}>' + 'PRs</Text>',
  'PRs' + ', Verlauf',
].forEach((term) => {
  if (homeViewSource.includes(term)) {
    fail(`HomeView enthaelt noch sichtbare PR-Kurzsprache: ${term}`);
  }
});
[
  'kcal offen für dein Tagesziel',
].forEach((term) => {
  if (homeViewSource.includes(term)) {
    fail(`HomeView enthaelt noch alte Tagesziel-Restcopy: ${term}`);
  }
});

const bodyModelSource = fs.readFileSync(bodyModelPath, 'utf8').replace(/\r\n/g, '\n');
if (bodyModelSource.includes('>Front<') || bodyModelSource.includes('>Back<')) {
  fail('BodyModel enthaelt noch sichtbare englische Umschalter "Front" oder "Back".');
}
[
  'Vorne',
  'Hinten',
  'Vorderseite des Körpermodells anzeigen',
  'Rückseite des Körpermodells anzeigen',
].forEach((term) => {
  if (!bodyModelSource.includes(term)) {
    fail(`BodyModel enthaelt nicht das erwartete Koerpermodell-Polishing-Label: ${term}`);
  }
});
if (!bodyModelSource.includes('accessibilityState={{ selected: active }}') || !bodyModelSource.includes('aria-selected={active}')) {
  fail('BodyModel bildet den aktiven Koerpermodell-Umschalter nicht als selected-State ab.');
}
if (!bodyModelSource.includes('accessibilityRole="tab"')) {
  fail('BodyModel bildet die Koerpermodell-Umschalter nicht als Tab-Rolle ab.');
}
[
  'accessibilityLabel={`${formatMuscleLabel(zone.muscle)} am Körpermodell auswählen`}',
  'accessibilityLabel={onSelectMuscle ? `${formatMuscleLabel(muscle)} über Legende auswählen` : undefined}',
  '...getSelectableButtonStateProps(active)',
  'const legendStateProps = onSelectMuscle ? getSelectableButtonStateProps(active) : {}',
  "'aria-pressed': active",
  'accessibilityState: { selected: active }',
].forEach((term) => {
  if (!bodyModelSource.includes(term)) {
    fail(`BodyModel enthaelt nicht das erwartete Koerpermodell-Auswahlmerkmal: ${term}`);
  }
});

const statsViewSource = fs.readFileSync(statsViewPath, 'utf8').replace(/\r\n/g, '\n');
const settingsViewSource = fs.readFileSync(settingsViewPath, 'utf8').replace(/\r\n/g, '\n');
const dataBackupPanelSource = fs.readFileSync(dataBackupPanelPath, 'utf8').replace(/\r\n/g, '\n');
const activeSessionSource = fs.readFileSync(activeSessionPath, 'utf8').replace(/\r\n/g, '\n');
[
  'accessibilityRole="tab"',
  'accessibilityLabel={`Zeitraum ${period.label} anzeigen`}',
  'accessibilityState={{ selected: active }}',
  'aria-selected={active}',
  'accessibilityLabel={`${formatGermanText(exName)} Bestleistungen ${expanded ? \'ausblenden\' : \'anzeigen\'}`}',
  'accessibilityState={{ expanded }}',
  'aria-expanded={expanded}',
  'Beende ein Training mit erfassten Sätzen, dann baut sich diese Ansicht automatisch auf.',
  'const monthTimeline = useMemo(() => buildTrainingActivityTimeline(history, Date.now(), 28), [history]);',
  'const formatMonthTimelineDayLabel = (day = {}) => {',
  "const status = day.trained ? 'Training gespeichert' : 'kein Training';",
  'return `28-Tage-Verlauf ${dayLabel}: ${day.sessions} ${unit}, ${status}.`;',
  'accessibilityLabel={formatMonthTimelineDayLabel(day)}',
  'buildTrainingStreakMilestone',
  'const formatTrainingDayCount = (count = 0) => (',
  'const summaryAccessibilityLabel = `Datenübersicht ${activePeriod.label}:',
  'accessibilityLabel={summaryAccessibilityLabel}',
  'const streakLastTrainingLabel = formatDate(streakStats.lastTrainingTimestamp).replace(/\\.$/, \'\');',
  'const streakAccessibilityLabel = `Trainingsserie: aktuell ${formatTrainingDayCount(streakStats.current)}, Bestwert ${formatTrainingDayCount(streakStats.best)},',
  'accessibilityLabel={streakAccessibilityLabel}',
  'const streakNextStep = streakStats.nextStep ||',
  'const streakNextStepAccessibilityLabel = `Serienschritt: ${formatGermanText(streakNextStep.title)}.',
  'accessibilityLabel={streakNextStepAccessibilityLabel}',
  'Nächster Serienschritt',
  'styles.streakNextStepPanel',
  'const streakMilestone = streakStats.milestone || buildTrainingStreakMilestone(streakStats.current);',
  'const streakMilestoneAccessibilityLabel = `Serienziel:',
  'accessibilityLabel={streakMilestoneAccessibilityLabel}',
  '<Text style={styles.streakNextStepEyebrow}>Serienziel</Text>',
  'styles.streakMilestonePanel',
  'styles.streakMilestoneTrack',
  'accessibilityLabel={`Belastungsübersicht ${activePeriod.label}: Noch keine erfassten Sätze in diesem Zeitraum.`}',
  'accessibilityLabel={`Belastungsbereich ${target.label} (${target.muscle}): ${Math.round(target.share * 100)} Prozent Anteil im gewählten Zeitraum.`}',
  'const prSummaryAccessibilityLabel = `Bestleistungen:',
  'accessibilityLabel={prSummaryAccessibilityLabel}',
  '<Text style={styles.summaryLabel}>Übungen</Text>',
  '<Text style={styles.summaryLabel}>Wdh.-Rekorde</Text>',
].forEach((term) => {
  if (!statsViewSource.includes(term)) {
    fail(`StatsView enthaelt nicht das erwartete Daten-Accessibility-Merkmal: ${term}`);
  }
});
[
  [statsViewSource, 'Belastungs-' + 'Heatmap'],
  [statsViewSource, 'wo ' + 'PRs' + ' liegen'],
].forEach(([fileSource, term]) => {
  if (fileSource.includes(term)) {
    fail(`StatsView enthaelt noch alte technische Daten-Copy: ${term}`);
  }
});
[
  'geloggter Satz',
  'geloggte Sätze',
  'Noch keine geloggten Sätze',
  'Beende ein Training mit geloggten Sätzen',
].forEach((term) => {
  if (statsViewSource.includes(term)) {
    fail(`StatsView enthaelt noch alte Log-Sprache: ${term}`);
  }
});
[
  'PR-Übungen',
  'PR-Ãœbungen',
  'Rep-Rekorde',
].forEach((term) => {
  if (statsViewSource.includes(term)) {
    fail(`StatsView enthaelt noch kurze Bestleistungs-Summary-Copy: ${term}`);
  }
});
[
  '<Text style={styles.screenTitle} accessibilityRole="header">Einstellungen</Text>',
  "const profileActionLabel = state.user?.onboardingCompleted ? 'Profil bearbeiten öffnen' : 'Profil einrichten öffnen';",
  'accessibilityLabel={profileActionLabel}',
  'accessibilityHint="Öffnet den Profil-Dialog für Ziele, Körperdaten, Equipment und Trainingsrhythmus"',
  '<Text style={styles.cardTitle}>Profil & Ziele</Text>',
  'Ziele, Körperdaten, Equipment und Trainingsrhythmus steuern Makros, Planer und Regenerationshinweise.',
  "const THEME_OPTIONS = [",
  '<Text style={styles.cardTitle}>Darstellung</Text>',
  'await saveThemePreference(preference);',
  'accessibilityLabel={`Darstellung ${option.label} aktivieren`}',
  '<DataBackupPanel appState={state} dispatch={dispatch} />',
].forEach((term) => {
  if (!settingsViewSource.includes(term)) {
    fail(`SettingsView enthaelt nicht das erwartete Einstellungen-/Datensicherungs-Merkmal: ${term}`);
  }
});
if (settingsViewSource.includes('Dein Profil wird im Startbereich bearbeitet')) {
  fail('SettingsView verweist beim Profil noch auf den alten Startbereich.');
}
[
  'accessibilityHint="Öffnet die Datensicherung als kopierbaren JSON-Text und Datei-Export"',
  'label="Build-Ideen exportieren"',
  'accessibilityHint="Exportiert nur gespeicherte Ideen, Fehler und Build-Kommentare ohne Trainings- oder Ernährungsdaten"',
  'accessibilityHint="Öffnet den Import für eine vollständige GymApp-Datensicherung"',
  'accessibilityLabel={`Datensicherung: ${backupNotice}`}',
  'accessibilityLiveRegion="polite"',
  '<Text style={styles.backupStatLabel}>Ernährungslogs</Text>',
  'Diese Datensicherung enthält Profil, Training, Cardio, Ernährungslog, Vorlagen, Pläne und eigene Übungen.',
  'Dieser Export enthält nur deine gespeicherten Ideen, Fehler und Build-Kommentare.',
  '<View style={styles.backupModal} accessibilityViewIsModal>',
  '<Text style={styles.backupModalTitle} accessibilityRole="header">{backupModalTitle}</Text>',
  'accessibilityLabel={`${isFeedbackExport ? \'Build-Ideen\' : \'Datensicherung\'} schließen`}',
  'accessibilityHint="Schließt den Export- oder Importdialog"',
  'hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}',
  'accessibilityLabel={isFeedbackExport ? \'Build-Ideen-JSON\' : \'Datensicherungs-JSON\'}',
  'accessibilityHint={`Kopierbarer JSON-Text für ${exportLabel}`}',
  'label={exportActionLabel}',
  'icon={Platform.OS === \'web\' ? \'download\' : \'share-2\'}',
  'accessibilityHint={`Erstellt ${exportLabel} als JSON-Datei`}',
  "accessibilityLabel={isFeedbackExport ? `Export ${exportLabel} schließen` : 'Export der Datensicherung schließen'}",
  'accessibilityHint="Schließt den Exportdialog"',
  'accessibilityHint="Füge hier den kompletten JSON-Text aus einer GymApp-Datensicherung ein"',
  "accessibilityHint={importText.trim() ? 'Prüft die Datensicherung und zeigt vor dem Import eine Vorschau' : 'Füge zuerst den kompletten JSON-Text der Datensicherung ein'}",
  'accessibilityLabel="Import der Datensicherung abbrechen"',
  'accessibilityHint="Schließt den Importdialog ohne Daten zu ändern"',
].forEach((term) => {
  if (!dataBackupPanelSource.includes(term)) {
    fail(`DataBackupPanel enthaelt nicht das erwartete Einstellungen-/Datensicherungs-Merkmal: ${term}`);
  }
});
[
  [dataBackupPanelSource, 'Backup exportieren'],
  [dataBackupPanelSource, 'Backup importieren'],
  [dataBackupPanelSource, 'Backup anzeigen'],
  [dataBackupPanelSource, 'Backup herunterladen'],
  [dataBackupPanelSource, 'Backup übernehmen'],
  [dataBackupPanelSource, 'Backup-JSON'],
  [dataBackupPanelSource, 'GymApp-Backup'],
  [dataBackupPanelSource, 'Backup-Datei heruntergeladen.'],
  [dataBackupPanelSource, 'Backup importiert.'],
  [dataBackupPanelSource, 'Dieses Backup konnte nicht gelesen werden.'],
  [dataBackupPanelSource, 'Food-Log'],
  [dataBackupPanelSource, 'Food-Logs'],
  [homeViewSource, 'Bestleistungen und Backup'],
  [homeViewSource, 'Food-Log'],
  [homeViewSource, 'Food-Logging'],
  [homeViewSource, 'zum heutigen Log'],
  [homeViewSource, 'Zum heutigen Log'],
  [activeSessionSource, 'im Backup wiedergefunden'],
].forEach(([fileSource, term]) => {
  if (fileSource.includes(term)) {
    fail(`Aktive UI enthaelt noch alten sichtbaren Backup-Begriff: ${term}`);
  }
});

[
  'accessibilityLabel="Übung suchen"',
  'placeholder="Übung, Muskel oder Equipment suchen"',
  'accessibilityHint="Filtert die Übungsauswahl nach Name, Muskel, Equipment oder Suchbegriff"',
  'accessibilityRole="tab"',
  'accessibilityLabel={`Übungstyp ${option.label} anzeigen`}',
  'accessibilityState={{ selected: active }}',
  'aria-selected={active}',
  'accessibilityLabel={`${displayMeta.title} Übungskarte öffnen`}',
  'accessibilityLabel={`${displayMeta.title} Übungsdetails öffnen`}',
  'const loggedSetCount = countLoggedSets(logs);',
  'const canFinishWorkout = loggedSetCount > 0;',
  "accessibilityHint={canFinishWorkout ? 'Erstellt Trainingsreport, Verlauf, Bestleistungen und Belastungsübersicht aus den erfassten Sätzen' : 'Zeigt, was für einen gültigen Satz noch fehlt'}",
  'accessibilityState={{ disabled: !canFinishWorkout }}',
  'Erfasse mindestens einen Satzwert, bevor du das Training fertigstellst.',
  'Sätze erfasst',
  'accessibilityState={{ disabled: exerciseIndex === 0 }}',
  'accessibilityState={{ disabled: exerciseIndex === workout.exercises.length - 1 }}',
  'const removeSet = (exerciseName, index) => {',
  'accessibilityLabel={`${displayMeta.title} Satz ${index + 1} entfernen`}',
  'accessibilityHint="Entfernt diesen Satz aus dem aktiven Training"',
  'accessibilityState={{ disabled: !canRemoveSet }}',
  'const removeExercise = (exercise, index, force = false) => {',
  "type: 'REMOVE_WORKOUT_EXERCISE'",
  'accessibilityLabel={`${displayMeta.title} aus Training entfernen`}',
  'accessibilityHint="Entfernt diese Übung aus dem aktiven Training"',
  'accessibilityLabel="Übung im Training behalten"',
  'accessibilityHint="Schließt die Bestätigung und behält Übung sowie Satzwerte"',
  'accessibilityLabel={`${removeExerciseTitle} aus Training entfernen bestätigen`}',
  'const [swapConfirmTarget, setSwapConfirmTarget] = useState(null);',
  'const applyWorkoutExerciseReplacement = (original, replacement, index, carryLoggedSets = false) => {',
  "accessibilityLabel={`${displayMeta.title} als Ersatz übernehmen${reasonLabel ? `, ${reasonLabel}` : ''}`}",
  'accessibilityHint="Tauscht die aktuelle Übung gegen diese Alternative"',
  'formatSwapReason(alternative)',
  '<View style={styles.swapReasonRow}>',
  '<Text key={label} style={styles.swapReasonChip}>{label}</Text>',
  '<Text style={styles.modalTitle} accessibilityRole="header">Übung tauschen</Text>',
  'accessibilityLabel="Übungstausch abbrechen"',
  'accessibilityHint="Schließt den Tauschdialog ohne die aktive Übung zu ändern"',
  'Satzwerte übernehmen?',
  'damit deine Satzwerte erhalten bleiben.',
  'accessibilityLabel="Ersatzliste weiter anzeigen"',
  'accessibilityHint="Schließt die Bestätigung und zeigt die Ersatzliste wieder"',
  'accessibilityLabel={`${originalTitle} zu ${replacementTitle} tauschen und Satzwerte übernehmen`}',
  'accessibilityHint="Übernimmt die eingetragenen Satzwerte für die Ersatzübung"',
  'accessibilityHint="Öffnet eine Bestätigung, bevor das aktive Training verworfen wird"',
  'accessibilityLabel="Training fortsetzen"',
  'accessibilityHint="Schließt die Bestätigung und lässt das aktive Training weiterlaufen"',
  'accessibilityLabel="Training abbrechen bestätigen"',
  'accessibilityHint="Verwirft das aktive Training ohne Trainingsreport"',
  'const confirmCancelWorkout = () => {',
  'accessibilityLabel="Training als Vorlage speichern"',
  'accessibilityHint="Öffnet den Dialog zum Speichern dieses Trainings als wiederverwendbare Vorlage"',
  'const canSavePreset = workout.exercises.length > 0 && presetName.trim().length > 0;',
  'const presetSaveHint = canSavePreset',
  'accessibilityViewIsModal',
  'accessibilityLabel="Name der Trainingsvorlage"',
  'accessibilityHint="Gib einen Namen ein, unter dem dieses Training im Planer wiederverwendet wird"',
  'accessibilityLabel="Trainingsvorlage speichern"',
  'accessibilityHint={presetSaveHint}',
  "disabled={!canSavePreset}",
  'accessibilityLabel="Vorlagen-Dialog abbrechen"',
  'accessibilityHint="Schließt den Vorlagen-Dialog ohne zu speichern"',
  '<View style={styles.modalContent} accessibilityViewIsModal>',
  '<Text style={styles.modalTitle} accessibilityRole="header">Übung hinzufügen</Text>',
  'Du kannst direkt suchen, filtern oder eine eigene Übung anlegen.',
  'accessibilityLabel="Eigene Übung anlegen"',
  'accessibilityHint="Öffnet den Dialog zum Anlegen einer eigenen Übung"',
  '<Text style={styles.createExerciseBtnText} numberOfLines={1}>Eigene Übung</Text>',
  'accessibilityLabel="Übung-hinzufügen-Dialog schließen"',
  'accessibilityHint="Schließt die Übungsauswahl ohne eine Übung hinzuzufügen"',
  '<Text style={styles.modalTitle} accessibilityRole="header">Eigene Übung anlegen</Text>',
  'Gib Name, Zielbereich, Erfassung und Hinweise an. Suchbegriffe und Bild sind optional.',
  '<Text style={styles.formLabel}>Suchbegriffe (optional)</Text>',
  '<Text style={styles.formLabel}>Eigenes Bild (optional)</Text>',
  'accessibilityHint="Gib einen eindeutigen Namen ein, damit die Übung im Katalog und in der Datensicherung wiedergefunden wird"',
  'accessibilityHint="Trenne mehrere Suchbegriffe mit Kommas"',
  'accessibilityLabel="Kein eigenes Übungsbild ausgewählt"',
  'accessibilityLabel="Ausgewähltes eigenes Übungsbild"',
  'accessibilityHint="Beschreibe kurz Ziel und Ausführung der Übung"',
  'accessibilityHint="Notiere Technikhinweise oder typische Fehler"',
  'accessibilityHint={customExerciseDraft.name.trim() ? \'Speichert die Übung und fügt sie zum aktuellen Training hinzu\' : \'Gib zuerst einen Übungsnamen ein\'}',
  'accessibilityLabel="Eigene-Übung-Dialog abbrechen"',
  'accessibilityHint="Schließt den Eigene-Übung-Dialog ohne zu speichern"',
  'accessibilityRole="radio"',
  'accessibilityLabel={`Muskelgruppe ${formatMuscleLabel(group.muscle)} auswählen`}',
  'accessibilityLabel={`Zielbereich ${formatGermanText(option.label)} auswählen`}',
  'accessibilityLabel={`Übungstyp ${option.label} auswählen`}',
  '<Text style={styles.formLabel}>Erfassung</Text>',
  'accessibilityLabel={`Erfassung ${option.label} auswählen`}',
  'placeholder="z. B. Schrägbank, obere Brust, Druck"',
  'accessibilityLabel={`Equipment ${option.label} auswählen`}',
  'accessibilityState={{ checked: active }}',
  'aria-checked={active}',
].forEach((term) => {
  if (!activeSessionSource.includes(term)) {
    fail(`ActiveSession enthaelt nicht das erwartete Session-Modal-Accessibility-Merkmal: ${term}`);
  }
});

[
  '<Text style={styles.createExerciseBtnText}>Eigen</Text>',
  'placeholder="Suche auf Deutsch oder Englisch..."',
  'placeholder="Übung suchen..."',
  'Name, Muskel, Typ, Suchbegriffe und optional ein eigenes Bild',
  '<Text style={styles.formLabel}>Suchbegriffe optional</Text>',
  '<Text style={styles.formLabel}>Eigenes Bild optional</Text>',
].forEach((term) => {
  if (activeSessionSource.includes(term)) {
    fail(`ActiveSession enthaelt alte Eigene-Uebung-Optional-Copy: ${term}`);
  }
});
[
  'aus den geloggten Sätzen',
  'Logge zuerst mindestens einen Satzwert',
  'Logge mindestens einen Satzwert',
  'Sätze sauber loggen',
  '<Text style={styles.summaryLabel}>Geloggte</Text>',
  'damit dein Log sichtbar bleibt',
].forEach((term) => {
  if (activeSessionSource.includes(term)) {
    fail(`ActiveSession enthaelt noch alte Log-Sprache im aktiven Training: ${term}`);
  }
});
[
  'PRs und ' + 'Heatmap',
  'Heatmap und ' + 'PRs',
  'Verlauf, ' + 'PRs oder Heatmap',
].forEach((term) => {
  if (activeSessionSource.includes(term)) {
    fail(`ActiveSession enthaelt noch alte technische Abschluss-Copy: ${term}`);
  }
});

const activeSessionModalContentCount = (activeSessionSource.match(/<View style=\{styles\.modalContent\} accessibilityViewIsModal>/g) || []).length;
if (activeSessionModalContentCount < 3) {
  fail('ActiveSession markiert Uebung-hinzufuegen-, Tausch- und Eigene-Uebung-Dialog nicht gemeinsam als Modal-Inhalt.');
}

if (!activeSessionSource.includes('Gewicht und Wiederholungen pro Satz erfassen.')) {
  fail('ActiveSession nutzt nicht die erwartete deutsche Tracking-Hilfe fuer Gewichte plus Wiederholungen.');
}
if (!activeSessionSource.includes("trackingMode === 'time' ? 'Sek.' : 'Wdh.'")) {
  fail('ActiveSession nutzt nicht das erwartete deutsche Plan-Ziel-Label "Wdh.".');
}
if (activeSessionSource.includes('Gewicht und Reps pro Satz erfassen.') || activeSessionSource.includes(" ? 'Zeit' : 'Reps'") || activeSessionSource.includes('>Tracking<') || activeSessionSource.includes('`Tracking ${option.label} auswählen`') || activeSessionSource.includes('z. B. Schrägbank, incline, upper chest')) {
  fail('ActiveSession enthaelt noch sichtbare englische Reps-/Tracking-Texte im Satzlogging oder Eigene-Uebung-Dialog.');
}
if (activeSessionSource.includes('Du kannst direkt browsen')) {
  fail('ActiveSession enthaelt noch Denglisch im Uebung-hinzufuegen-Dialog.');
}
[
  '<Text style={[styles.tableHeaderText, styles.rirHeader]}>Reserve</Text>',
  'placeholder="0-5"',
  'accessibilityLabel={`${displayMeta.title} Satz ${index + 1} Reserve`}',
  'Reserve = Wiederholungen im Tank',
  'styles.rirInfoBox',
  'styles.rirInput',
  'exerciseHeaderActions',
].forEach((term) => {
  if (activeSessionSource.includes(term)) {
    fail(`ActiveSession enthaelt noch die entfernte Reserve-/Header-Aktions-UI: ${term}`);
  }
});
if (!activeSessionSource.includes('style={styles.exerciseFooterActions}')) {
  fail('ActiveSession verschiebt Uebungsaktionen nicht in die untere Aktionsleiste.');
}

const exerciseInfoModalSource = fs.readFileSync(exerciseInfoPath, 'utf8').replace(/\r\n/g, '\n');
if (!exerciseInfoModalSource.includes("{ id: 'tracking', label: 'Erfassung', value: labels.trackingLabel }")) {
  fail('ExerciseInfoModal nutzt fuer die Tracking-Fact-Karte noch nicht das deutsche Label Erfassung.');
}
if (exerciseInfoModalSource.includes("{ id: 'tracking', label: 'Tracking', value: labels.trackingLabel }")) {
  fail('ExerciseInfoModal enthaelt noch sichtbares Tracking-Wording in der Fact-Karte.');
}
if (!exerciseInfoModalSource.includes('Für diese Übung liegt aktuell noch kein passendes Bild in der Übungsdatenbank vor.')) {
  fail('ExerciseInfoModal nutzt nicht den deutschen Bild-Leerzustand.');
}
if (exerciseInfoModalSource.includes('Library vor')) {
  fail('ExerciseInfoModal enthaelt noch Denglisch im Bild-Leerzustand.');
}

if (!exerciseLibrarySource.includes("getExerciseTrackingMode(exercise) === 'time' ? 'Sek.' : 'Wdh.'")) {
  fail('exerciseLibrary liefert nicht die deutschen Kurzlabels "Sek."/"Wdh." fuer Tracking.');
}
[
  'export const buildExerciseSwapOptions = (targetExercise, exercises = [], options = {}) => {',
  'scoreSwapOption(exercise, targetExercise, options)',
  'swapReasonLabels: getSwapReasonLabels(exercise, targetExercise, equipmentFilter)',
  "labels.push('Gleicher Bereich');",
  "labels.push('Dein Equipment');",
  'const equipmentMatched = equipmentFilter.length > 0',
].forEach((term) => {
  if (!exerciseLibrarySource.includes(term)) {
    fail(`exerciseLibrary enthaelt nicht das erwartete geteilte Tausch-Ranking: ${term}`);
  }
});

const plannerEngineSource = fs.readFileSync(plannerEnginePath, 'utf8').replace(/\r\n/g, '\n');
[
  'Nächster kleiner Wiederholungs-Schritt',
  'Oberes Wiederholungs-Ziel erreicht',
  'Satz war noch leicht',
  'Sätze bis zum Mindestziel',
  'Sätze über dem Zielbereich',
  'Techniksätze',
  'keine neuen Bestleistungen erzwingen',
  '} Wdh.',
  "description: 'Wählt den Split passend zur Anzahl deiner Trainingstage.'",
  "label: 'Ganzkörper'",
  "description: 'Hohe Frequenz, jede Einheit deckt mehrere große Muskelgruppen ab.'",
  "title: 'Ganzkörper A'",
].forEach((term) => {
  if (!plannerEngineSource.includes(term)) {
    fail(`plannerEngine enthaelt nicht den erwarteten direkt deutschen Planer-Engine-Text: ${term}`);
  }
});
[
  '} reps',
  'Rep-Schritt',
  'Rep-Ziel',
  'Naechster',
  'fuer den Zielbereich',
  ' Saetze',
  'ueber dem Zielbereich',
  'Techniksaetze',
  'keine neuen PRs erzwingen',
  'Reserve hoch',
  'Unterkoerper',
  'Waehlt den Split',
  'Ganzkoerper',
  'grosse Muskelgruppen',
].forEach((term) => {
  if (plannerEngineSource.includes(term)) {
    fail(`plannerEngine enthaelt noch ungeglättete sichtbare Progressions-/Volumentexte: ${term}`);
  }
});
[
  'const countByMuscle = (items = []) => items.reduce((result, exercise) => {',
  'const focusMusclesWithCandidates = unique([',
  'const balancedMuscleCap = Math.max(',
  'return (countByMuscle(picked)[exercise.muscle] || 0) < balancedMuscleCap;',
].forEach((term) => {
  if (!plannerEngineSource.includes(term)) {
    fail(`plannerEngine enthaelt nicht die erwartete Mehrmuskel-Balance-Logik: ${term}`);
  }
});

const workoutSummarySource = fs.readFileSync(workoutSummaryPath, 'utf8').replace(/\r\n/g, '\n');
if (!workoutSummarySource.includes("label: totalVolume > 0 ? 'Volumen' : 'Wdh.'")) {
  fail('workoutSummary nutzt nicht das deutsche Fallback-Label "Wdh." fuer Wiederholungs-Highlights.');
}
[
  "import { formatGermanText, formatMuscleLabel } from './displayLabels';",
  'Nach dem starken ${formatMuscleLabel(topTarget.muscle || topTarget.label)}-Reiz',
  'const buildTrainingStreakNextStep = ({ currentStreak, daysSinceLastTraining, lastTrainingDay }) => {',
  "title: 'Start gesetzt'",
  "title: 'Heute verlängern'",
  'const nextStep = buildTrainingStreakNextStep({ currentStreak, daysSinceLastTraining, lastTrainingDay });',
  'nextStep,',
  'const buildScoreGuidance = ({',
  "title: 'Score-Einordnung'",
  'Der Score zeigt vor allem noch fehlende Planpunkte.',
  'die erste fehlende Übung zuerst komplett erfassen.',
  'der Score ist Steuerung, kein Druck.',
  'nicht nur sauber gespeichert.',
  'zusätzliche Sätze wurden sinnvoll erfasst.',
  'Plan, Reiz und gespeicherte Sätze sehen stimmig aus.',
  'kg Trainingsvolumen erfasst.',
  'Wiederholungen sauber erfasst.',
  "label: 'Bestleistung'",
  'Mindestens eine neue Bestleistung wurde erkannt.',
  'scoreGuidance,',
].forEach((term) => {
  if (!workoutSummarySource.includes(term)) {
    fail(`workoutSummary nutzt nicht formatMuscleLabel fuer sichtbare Muskelgruppen: ${term}`);
  }
});
[
  'Der Score zeigt vor allem offene Planarbeit.',
  'die erste offene Übung zuerst komplett erfassen.',
  'erste offene Übung zuerst komplett loggen',
  'weiterloggen',
  'Heute sauber loggen',
  'voller Log',
  'mitgeloggt',
  'Plan, Reiz und Log',
  'Trainingsvolumen geloggt',
  'Wiederholungen sauber geloggt',
  "label: 'PR'",
  'Mindestens ein neuer PR wurde erkannt.',
].forEach((term) => {
  if (workoutSummarySource.includes(term)) {
    fail(`workoutSummary enthaelt noch technische Log-Sprache im sichtbaren Report: ${term}`);
  }
});

const reducerSource = fs.readFileSync(reducerPath, 'utf8').replace(/\r\n/g, '\n');
if (!reducerSource.includes("case 'REMOVE_WORKOUT_EXERCISE':")) {
  fail('Reducer enthaelt nicht die erwartete REMOVE_WORKOUT_EXERCISE-Action.');
}
if (!reducerSource.includes("Alert.alert('Neue Bestleistung!', 'Glückwunsch, du hast deinen bisherigen Rekord verbessert.');")) {
  fail('Reducer nutzt nicht den direkt deutschen Bestleistungs-Alert.');
}
if (reducerSource.includes("Alert.alert('Neuer PR!'")) {
  fail('Reducer enthaelt noch die alte PR-Kurzsprache im nativen Alert.');
}
if (reducerSource.includes('Glueckwunsch')) {
  fail('Reducer enthaelt noch die alte ASCII-Schreibweise im Bestleistungs-Alert.');
}
if (!reducerSource.includes("name: 'Hähnchen (100 g)'")) {
  fail('Reducer nutzt nicht den direkt deutschen lokalen Hähnchen-Foodnamen mit Gramm-Abstand.');
}
[
  "name: 'Haehnchen (100g)'",
  "name: 'Hähnchen (100g)'",
  "name: 'Reis (200g)'",
  "name: 'Haferflocken (50g)'",
  "name: 'Magerquark (250g)'",
].forEach((term) => {
  if (reducerSource.includes(term)) {
    fail(`Reducer enthaelt noch alten lokalen Foodnamen ohne Gramm-Abstand: ${term}`);
  }
});
if (!reducerSource.includes("[/\\b(\\d+(?:[,.]\\d+)?)\\s*g\\b/g, '$1 g']")) {
  fail('Reducer migriert gespeicherte Foodnamen nicht auf Gramm-Abstand.');
}
if (!exerciseDatabaseSource.includes("'40000001': { id: 'f1', name: 'Hähnchen (100 g)'")) {
  fail('Lokaler Barcode-Fallback nutzt nicht den direkt deutschen Hähnchen-Foodnamen mit Gramm-Abstand.');
}
[
  "'40000001': { id: 'f1', name: 'Haehnchen (100g)'",
  "'40000001': { id: 'f1', name: 'Hähnchen (100g)'",
].forEach((term) => {
  if (exerciseDatabaseSource.includes(term)) {
    fail(`Lokaler Barcode-Fallback enthaelt noch alten Foodnamen ohne Gramm-Abstand: ${term}`);
  }
});
[
  "name: 'Reis (200 g)'",
  "name: 'Haferflocken (50 g)'",
  "name: 'Magerquark (250 g)'",
].forEach((term) => {
  if (!reducerSource.includes(term)) {
    fail(`Reducer nutzt nicht den erwarteten lokalen Foodnamen mit Gramm-Abstand: ${term}`);
  }
});
[...reducerSource.matchAll(/name: '[^']*\(\d+(?:[,.]\d+)?g\)'/g)].forEach((match) => {
  fail(`Reducer enthaelt noch einen lokalen Foodnamen ohne Gramm-Abstand: ${match[0]}`);
});
[...exerciseDatabaseSource.matchAll(/name: '[^']*\(\d+(?:[,.]\d+)?g\)'/g)].forEach((match) => {
  fail(`Lokaler Barcode-Fallback enthaelt noch einen Foodnamen ohne Gramm-Abstand: ${match[0]}`);
});
[
  'const formatStoredFoodName = (name = \'\') =>',
  'name: formatStoredFoodName(food.name),',
  'name: formatStoredFoodName(item.name),',
  'const formatSmartFoodName = formatStoredFoodName;',
].forEach((term) => {
  if (!reducerSource.includes(term)) {
    fail(`Reducer enthaelt nicht die erwartete Nutrition-Foodnamen-Migration: ${term}`);
  }
});
[
  "title: 'Protein auffüllen'",
  "fallbackText: 'Plane beim nächsten Essen eine proteinreiche Option ein.'",
  "title: 'Kohlenhydrate auffüllen'",
  "fallbackText: 'Plane beim nächsten Essen eine Kohlenhydratquelle ein.'",
  "title: 'Fett gezielt ergänzen'",
  "fallbackText: 'Plane beim nächsten Essen eine passende Fettquelle ein.'",
  '`${foodName} hilft dir, dein ${macroCopy.goalLabel} heute zu treffen.`',
  'actionLabel: recommendation ? `${foodName} zum heutigen Tageslog hinzufügen` : undefined',
].forEach((term) => {
  if (!reducerSource.includes(term)) {
    fail(`Reducer enthaelt nicht die erwartete handlungsorientierte Home-Smart-Suggestion-Copy: ${term}`);
  }
});
[
  'Protein offen',
  'Kohlenhydrate offen',
  'Fett noch offen',
  'passt jetzt gut zu deinem',
  'ist heute noch offen.',
].forEach((term) => {
  if (reducerSource.includes(term)) {
    fail(`Reducer enthaelt noch alte passive Home-Smart-Suggestion-Copy: ${term}`);
  }
});

const nutritionViewSource = fs.readFileSync(nutritionViewPath, 'utf8').replace(/\r\n/g, '\n');
const motionSource = fs.readFileSync(motionPath, 'utf8').replace(/\r\n/g, '\n');
const appJsonSource = fs.readFileSync(appJsonPath, 'utf8').replace(/\r\n/g, '\n');
const nutritionGlossarySource = fs.readFileSync(nutritionGlossaryPath, 'utf8').replace(/\r\n/g, '\n');
const weeklySummaryChartSource = fs.readFileSync(weeklySummaryChartPath, 'utf8').replace(/\r\n/g, '\n');
[
  '"expo-camera"',
  '"android.permission.CAMERA"',
  '"NSCameraUsageDescription"',
  '"cameraPermission": "Erlaube der Gym App den Kamerazugriff, damit du Barcodes scannen kannst."',
].forEach((term) => {
  if (!appJsonSource.includes(term)) {
    fail(`app.json enthaelt nicht die erwartete Barcode-Scanner-Konfiguration: ${term}`);
  }
});
[
  "example: 'Wenn dir noch 400 kcal bis zum Tagesziel fehlen, passt noch eine kleinere Mahlzeit oder ein Snack.'",
].forEach((term) => {
  if (!nutritionGlossarySource.includes(term)) {
    fail(`nutritionGlossary.js enthaelt nicht die erwartete geglaettete Kalorien-Beispielcopy: ${term}`);
  }
});
[
  'Wenn noch 400 kcal offen sind',
].forEach((term) => {
  if (nutritionGlossarySource.includes(term)) {
    fail(`nutritionGlossary.js enthaelt noch alte offene Kalorien-Beispielcopy: ${term}`);
  }
});
[
  'accessibilityRole="button"',
  '<Text style={styles.termEyebrow}>Ernährungsbegriff</Text>',
  'accessibilityLabel="Ernährungsbegriff schließen"',
  'accessibilityHint="Schließt die aktuelle Begriffserklärung"',
  '<View style={styles.termModal} accessibilityViewIsModal>',
  '<Text style={styles.termTitle} accessibilityRole="header">{term?.label || \'\'}</Text>',
  'accessibilityLabel={`Beispiel zu ${term?.label || \'Ernährungsbegriff\'}: ${term.example}`}',
  'accessibilityLabel="Ernährungsbegriff verstanden"',
  'accessibilityLabel="Name des Lebensmittels"',
  '<Text style={styles.modalHint}>Trage die Werte pro 100 g ein und darunter die gegessene Menge.</Text>',
  'placeholder="Name, z. B. Apfel"',
  'accessibilityLabel="Kalorien pro 100 Gramm"',
  'placeholder="Kalorien pro 100 g"',
  'accessibilityLabel="Protein pro 100 Gramm"',
  'placeholder="Protein pro 100 g"',
  'accessibilityLabel="Kohlenhydrate pro 100 Gramm"',
  'placeholder="Kohlenhydrate pro 100 g"',
  'accessibilityLabel="Fett pro 100 Gramm"',
  'placeholder="Fett pro 100 g"',
  'accessibilityLabel={`${info.name} (optional) eintragen`}',
  'accessibilityLabel="Gegessene Menge in Gramm"',
  'accessibilityLabel="Menge in Gramm"',
  '<Text style={styles.modalTitle} accessibilityRole="header">Neues Lebensmittel</Text>',
  '<Text style={styles.modalTitle} accessibilityRole="header">Menge eintragen</Text>',
  '<Text style={styles.cardTitle} accessibilityRole="header">Web-Fallback für Barcode</Text>',
  'const remoteSearchQuery = remoteQuery.trim();',
  'const remoteLookupIdRef = useRef(0);',
  'const canRunRemoteLookup = remoteSearchQuery.length >= 2 && !remoteLoading;',
  'const handleRemoteQueryChange = (value) => {',
  'onChangeText={handleRemoteQueryChange}',
  'disabled={!canRunRemoteLookup}',
  'accessibilityHint={canRunRemoteLookup ? \'Startet die Suche mit dem aktuellen Feldinhalt\' : \'Gib mindestens zwei Zeichen oder einen Barcode ein\'}',
  'const canLoadManualBarcode = cleanBarcode(manualBarcode).length >= 8 && !scannerBusy;',
  'placeholder="z. B. Skyr, Hähnchenbrust oder 3274080005003"',
  'accessibilityLabel="Lebensmittel oder Barcode suchen"',
  'accessibilityLabel="Barcode erfassen"',
  'accessibilityHint="Öffnet Scanner oder Web-Barcode-Eingabe"',
  'accessibilityLabel="Lebensmittel manuell hinzufügen"',
  'accessibilityHint="Öffnet den Dialog für eigene Lebensmittelwerte"',
  "accessibilityLabel={isBarcodeQuery(remoteQuery) ? 'Barcode aus Suchfeld laden' : 'Lebensmittel aus Suchfeld suchen'}",
  'accessibilityLabel="Lebensmittelsuche leeren"',
  'accessibilityLabel={`${item.name} zum Tageslog hinzufügen`}',
  'accessibilityLabel={`${item.name} aus Tageslog entfernen`}',
  'accessibilityLabel="Barcode manuell eingeben"',
  'accessibilityLabel="Barcode-Fallback laden"',
  'disabled={!canLoadManualBarcode}',
  'accessibilityHint={canLoadManualBarcode ? \'Sucht das Produkt zu diesem Barcode\' : \'Gib mindestens acht Ziffern ein\'}',
  'accessibilityLabel="Barcode-Erfassung abbrechen"',
  'accessibilityLiveRegion="polite"',
  'accessibilityState={{ busy: scannerBusy }}',
  'aria-live="polite"',
  'aria-busy={scannerBusy}',
  'accessibilityLabel={`Barcode-Status: ${scannerStatus}`}',
  'styles.scannerFallbackStatus',
  'const openScanner = async () => {',
  'const [scannerTorchOn, setScannerTorchOn] = useState(false);',
  'const [cameraMountError, setCameraMountError] = useState(\'\');',
  'facing="back"',
  'enableTorch={scannerTorchOn}',
  'onMountError={(event) => {',
  'accessibilityLabel={scannerTorchOn ? \'Scanner-Blitz ausschalten\' : \'Scanner-Blitz einschalten\'}',
  'const data = scanResult.data || scanResult.nativeEvent?.data;',
  'const closeScanner = () => {',
  'onRequestClose={closeScanner}',
  'accessibilityLabel="Manuelles Lebensmittel speichern und hinzufügen"',
  'const canSaveCustomFood = (',
  'accessibilityHint={canSaveCustomFood ? \'Speichert das Lebensmittel und fügt die angegebene Menge zum Tageslog hinzu\' : \'Fülle Name, Kalorien, Makros und eine gültige Grammmenge aus\'}',
  'disabled={!canSaveCustomFood}',
  'accessibilityLabel="Manuelles Lebensmittel abbrechen"',
  'accessibilityLabel="Portion zum Tageslog hinzufügen"',
  'const canSavePortion = isPositiveAmountInput(grams);',
  'const formatGramValue = (value = 0) => `${value} g`;',
  'const formatRoundedGramValue = (value = 0) => formatGramValue(Math.round(value));',
  "String(label || '100g').replace(/(\\d+(?:[,.]\\d+)?)\\s*g\\b/gi, '$1 g')",
  "Basis: {food.kcal} kcal, Protein {food.p} g, Kohlenhydrate {food.c} g, Fett {food.f} g pro {formatServingLabel(food.servingLabel || '100g')}.",
  'Protein {formatGramValue(preview.p)} | Kohlenhydrate {formatGramValue(preview.c)} | Fett {formatGramValue(preview.f)}',
  'accessibilityHint={canSavePortion ? \'Fügt diese Portion zum Tageslog hinzu\' : \'Gib eine gültige Grammmenge größer als null ein\'}',
  'disabled={!canSavePortion}',
  'accessibilityLabel="Portionseingabe abbrechen"',
  'accessibilityLabel={`${item.name} schnell hinzufügen`}',
  'accessibilityLabel={`Schnell hinzufügen ${quickFoodsExpanded ? \'zuklappen\' : \'aufklappen\'}`}',
  'accessibilityState={{ expanded: quickFoodsExpanded }}',
  'accessibilityLabel={isFoodFavorite(item) ? `${item.name} aus Schnellwahl-Favoriten entfernen` : `${item.name} als Schnellwahl-Favorit merken`}',
  'const favorite = isFoodFavorite(item);',
  'accessibilityLabel={favorite ? `${item.name} Schnellwahl-Favorit entfernen` : `${item.name} Schnellwahl-Favorit merken`}',
  'accessibilityHint={favorite ? \'Entfernt dieses Lebensmittel aus der Schnellwahl\' : \'Merkt dieses Lebensmittel oben in der Schnellwahl\'}',
  'quickFoodFavoriteButton:',
  'quickFoodFavoriteButtonActive:',
  'searchSavedFoodsByQuery(state.foodDB, query)',
  'const getFoodSearchTerms = (value = \'\') => normalizeFoodSearchText(value)',
  'const countFoodQueryTermMatches = (text = \'\', terms = []) => {',
  'const queryHasMultipleTerms = terms.length > 1;',
  'if (queryHasMultipleTerms && matchedTerms < terms.length && !name.includes(normalizedQuery)) return 0;',
  'if (queryHasMultipleTerms && matchedTerms >= terms.length) score += 72;',
  ".replace(/ä/g, 'ae')",
  ".replace(/ö/g, 'oe')",
  ".replace(/ü/g, 'ue')",
  ".replace(/ß/g, 'ss')",
  'if (savedResults.length) {',
  'setRemoteResults(savedResults);',
  'if (!hasTextMatch) return 0;',
  'const foodSearchActive = remoteSearchQuery.length >= 2 || remoteLoading || remoteResults.length > 0 || remoteError.length > 0;',
  '{!foodSearchActive && (',
  '<View style={styles.searchWorkbench}>',
  '<Text style={styles.searchLabel}>Datenbank-Suche</Text>',
  '<Text style={styles.lookupSourceText}>Produkte</Text>',
  '<Text style={styles.lookupSourceText}>Basis</Text>',
  '<Text style={styles.resultListTitle}>Beste Treffer</Text>',
  '<Text style={styles.resultListMeta}>{remoteResults.length} sortiert</Text>',
  "const showNoResultsActions = remoteError === 'Keine Treffer gefunden.' && !remoteLoading;",
  '<Text style={styles.lookupEmptyTitle}>Keine passenden Treffer</Text>',
  '<Text style={styles.lookupEmptyText}>Barcode scannen oder Lebensmittel manuell speichern.</Text>',
  'accessibilityLabel="Nach fehlendem Treffer Barcode scannen"',
  'accessibilityLabel="Nach fehlendem Treffer Lebensmittel manuell speichern"',
  "onLongPress={feedbackCapture.enabled ? () => captureNutritionFeedbackTarget(`Schnell hinzufügen: ${item.name}`) : undefined}",
  '<Text style={styles.bestMatchText}>Bester Treffer</Text>',
  'testID="food-search-result-card"',
  "import Svg, { Circle, Line, Polyline } from 'react-native-svg';",
  "import { COLORS, DESIGN, MICROS_COLORS } from '../logic/theme';",
  'accessibilityHint="Öffnet Makro- und Mikro-Verläufe für Woche, Monat und 3-Monats-Blick"',
  "{ id: 'quarter', label: '3 Monate', days: 84, bucketDays: 7 }",
  'const buildNutritionNeeds = (totals = {}, goals = {}, days = 7, microRows = []) => {',
  'const NutritionProgressRing = ({',
  'const calorieRingAccessibilityLabel = `Kalorienring: ${todayCalories} von ${calorieGoal} kcal, ${formatNutritionProgressPercent(calorieProgress)} erreicht. ${todayFoodLog.length} ${todayFoodLog.length === 1 ? \'Eintrag\' : \'Einträge\'} heute.`;',
  'const macroProgressItems = [',
  'const formatMicroSummaryAccessibilityLabel = (items = []) => (',
  'const heroMicroAccessibilityLabel = formatMicroSummaryAccessibilityLabel(microSummary);',
  'const nutritionDetailAccessibilityLabel = `Ernährungsdetails anzeigen: ${todayCalories} kcal erfasst, ${formatRoundedGramValue(macroTotals.p)} Protein, ${formatRoundedGramValue(macroTotals.c)} Kohlenhydrate, ${formatRoundedGramValue(macroTotals.f)} Fett. ${heroMicroAccessibilityLabel}`;',
  '<Text style={styles.heroTitle}>{todayCalories} kcal erfasst</Text>',
  'accessibilityLabel={nutritionDetailAccessibilityLabel}',
  'accessibilityLabel={calorieRingAccessibilityLabel}',
  '<Text style={styles.calorieRingTitle}>Tagesziel</Text>',
  'accessibilityLabel={`Training und Cardio heute: ${activityCalories} kcal Aktivität. Das Tagesziel bleibt ${calorieGoal} kcal.`}',
  '<Text style={styles.activityCreditText}>Training/Cardio heute</Text>',
  'style={styles.macroRingGrid}',
  'accessibilityLabel={`${item.label}-Ring erklären: ${formatRoundedGramValue(item.value)} von ${formatGramValue(item.goal)}, ${formatNutritionProgressPercent(item.progress)} erreicht.`}',
  '<Text style={styles.macroRingLabel}>{item.label}</Text>',
  'accessibilityLabel={heroMicroAccessibilityLabel}',
  'styles.heroMicroTrack',
  'backgroundColor: MICROS_COLORS[key] || COLORS.secondary',
  'style={styles.heroDetailHint}',
  'onPress={() => setNutritionDetailsOpen(true)}',
  '<Text style={styles.detailTitle} accessibilityRole="header">Ernährungsdetails</Text>',
  'accessibilityLabel={`Ernährungszeitraum ${item.label} anzeigen`}',
  '<Text style={styles.detailSectionTitle}>Bedarf</Text>',
  'accessibilityLabel={`${item.title}: ${item.body}`}',
  'const [selectedMicroGraphKey, setSelectedMicroGraphKey] = useState(null);',
  'const NutritionLineChart = ({ item, timeline = [], period }) => {',
  'const chartAccessibilityLabel = `${item.label}-Verlauf ${period.label}: aktuell ${item.formatValue(latestValue)}, Summe ${item.formatValue(totalValue)}.`;',
  'accessibilityLabel={chartAccessibilityLabel}',
  '<Text style={styles.detailSectionTitle}>Makro-Verläufe</Text>',
  'const macroLineItems = MACRO_DETAIL_ITEMS.map((item) => ({',
  'const selectedMicroLineItem = microLineItems.find((item) => item.key === selectedMicroGraphKey);',
  '<Text style={styles.detailMicroHint}>Tippe einen Mikronährstoff an, um seinen Verlauf zu sehen.</Text>',
  "accessibilityLabel={`${formatMicroDetailProgressLabel(item)} Verlauf ${isSelected ? 'ausblenden' : 'anzeigen'}`}",
  'style={[styles.detailMicroRow, isSelected && styles.detailMicroRowActive]}',
  'selectedMicroLineItem ? (',
  '<Polyline',
  'lineChartCard:',
  'getValue: (day) => Number(day.micros?.[key]) || 0,',
  'const formatMacroDetailProgressLabel = ({ item, value, goal, progress, periodDays }) => {',
  'const formatMicroDetailProgressLabel = (item = {}) => {',
  'accessibilityLabel={formatMacroDetailProgressLabel({ item, value, goal, progress, periodDays })}',
  'Schnitt {formatAverageGramValue(averageValue)}/Tag von {formatAverageGramValue(averageGoal)}/Tag',
  "accessibilityLabel={`${formatMicroDetailProgressLabel(item)} Verlauf ${isSelected ? 'ausblenden' : 'anzeigen'}`}",
  "body: 'Erfasse ein paar Mahlzeiten, dann zeigt die App hier Bedarf und Muster.'",
  "title: 'Kalorien nachziehen'",
  'detailMacroMeta:',
  'lineChartCard:',
  'formatter={formatRoundedGramValue}',
  'style={[styles.macroRingValue, { color: item.color }]}',
  '<Text style={styles.macroRingMeta}>von {formatGramValue(item.goal)}</Text>',
  'accessibilityLabel={`${value} Gramm auswählen`}',
  '<Text style={[styles.quickGramText, active && styles.quickGramTextActive]}>{value} g</Text>',
  'aria-pressed={active}',
  'accessibilityLabel={`Mikros und Salz (optional) ${showMicros ? \'ausblenden\' : \'einblenden\'}`}',
  '<Text style={styles.microToggleText}>Mikros und Salz (optional)</Text>',
  'accessibilityState={{ expanded: showMicros }}',
  'aria-expanded={showMicros}',
  'label="Zum Tageslog hinzufügen"',
  'const [editLogEntry, setEditLogEntry] = useState(null);',
  'const [selectedLogDateKey, setSelectedLogDateKey] = useState(getLocalDateKey());',
  '<Text style={styles.sectionTitle}>Tageslog</Text>',
  'testID="food-log-date-control"',
  'accessibilityLabel="Datum für Tageslog auswählen"',
  'accessibilityLabel="Tageslog-Datum laden"',
  'accessibilityLabel={`${item.name} bearbeiten`}',
  '<EditFoodLogModal',
  'onSave={updateFoodLogEntry}',
  '<Text style={styles.cardTitle}>Noch keine Lebensmittel im Tageslog</Text>',
  '<Text style={styles.foodMetaText}>{formatServingLabel(item.servingLabel)}</Text>',
  '<Text style={styles.foodMetaText}>Protein {formatGramValue(item.p)}</Text>',
  '<Text style={styles.foodMetaText}>Kohlenhydrate {formatGramValue(item.c)}</Text>',
  '<Text style={styles.foodMetaText}>Fett {formatGramValue(item.f)}</Text>',
  '<Text style={styles.quickFoodMeta}>Protein {formatGramValue(item.p)} | Kohlenhydrate {formatGramValue(item.c)} | Fett {formatGramValue(item.f)}</Text>',
].forEach((term) => {
  if (!nutritionViewSource.includes(term)) {
    fail(`NutritionView enthaelt nicht das erwartete Nutrition-Accessibility-Merkmal: ${term}`);
  }
});

[
  '...textProps',
  'return <Text style={style} {...textProps}>{formatted}</Text>;',
].forEach((term) => {
  if (!motionSource.includes(term)) {
    fail(`CountUpText leitet aktuelle Text-/Accessibility-Properties nicht weiter: ${term}`);
  }
});
[
  "title: 'Kalorienbedarf offen'",
  'Kalorienbedarf offen:',
].forEach((term) => {
  if (nutritionViewSource.includes(term)) {
    fail(`NutritionView enthaelt noch alte Nutrition-Bedarf-Kurzsprache: ${term}`);
  }
});
[
  'const nutritionDetailAccessibilityLabel = `Ernährungsdetails anzeigen: ${todayCalories} kcal geloggt, ${formatRoundedGramValue(macroTotals.p)} Protein, ${formatRoundedGramValue(macroTotals.c)} Kohlenhydrate, ${formatRoundedGramValue(macroTotals.f)} Fett. ${heroMicroAccessibilityLabel}`;',
  'const nutritionDetailAccessibilityLabel = `Ernährungsdetails anzeigen: ${todayCalories} kcal geloggt, ${Math.round(macroTotals.p)}g Protein, ${Math.round(macroTotals.c)}g Kohlenhydrate, ${Math.round(macroTotals.f)}g Fett`;',
  '<Text style={styles.heroTitle}>{todayCalories} kcal geloggt</Text>',
  'accessibilityLabel={`Makro-Verlauf ${period.label}: ${Math.round(totals.p)}g Protein, ${Math.round(totals.c)}g Kohlenhydrate, ${Math.round(totals.f)}g Fett`}',
  'accessibilityLabel={`Makro-Verlauf ${period.label}: ${formatRoundedGramValue(totals.p)} Protein, ${formatRoundedGramValue(totals.c)} Kohlenhydrate, ${formatRoundedGramValue(totals.f)} Fett`}',
  'styles.graphColumnWide',
  'graphSegment:',
  '<Text style={styles.detailMacroValue}>{Math.round(value)}g / {Math.round(goal)}g</Text>',
  'Protein {preview.p}g | Kohlenhydrate {preview.c}g | Fett {preview.f}g',
  '<Text style={styles.foodMetaText}>Protein {item.p}g</Text>',
  '<Text style={styles.foodMetaText}>Kohlenhydrate {item.c}g</Text>',
  '<Text style={styles.foodMetaText}>Fett {item.f}g</Text>',
  '<Text style={styles.foodMetaText}>{item.servingLabel}</Text>',
  '<Text style={styles.quickFoodMeta}>Protein {item.p}g | Kohlenhydrate {item.c}g | Fett {item.f}g</Text>',
  '<Text style={styles.foodMetaText}>KH {item.c}g</Text>',
  '<Text style={styles.quickFoodMeta}>P {item.p}g | KH {item.c}g | F {item.f}g</Text>',
  '<Text style={styles.foodMetaText}>Kohlenh. {item.c}g</Text>',
  'Logge ein paar ' + 'Mahlzeiten',
  'Kalorien ' + 'offen',
  'placeholder="Name, z.B. Apfel"',
  'placeholder="z.B. Skyr, Hähnchenbrust oder 3274080005003"',
  '<Text style={styles.modalHint}>Trage die Werte pro 100g ein und darunter die gegessene Menge.</Text>',
  'placeholder="Kalorien pro 100g"',
  'placeholder="Protein g"',
  'placeholder="Kohlenhydrate g"',
  'placeholder="Fett g"',
  'placeholder="Kohlenh. g"',
  '<Text style={styles.lookupBadgeText}>Makro zuerst</Text>',
  '<Text style={styles.bestMatchText}>Top</Text>',
  'accessibilityLabel={`Mikros und Salz Details ${microsExpanded ? \'ausblenden\' : \'anzeigen\'}`}',
  'accessibilityLabel={`Mikros- und Salzdetails ${microsExpanded ? \'ausblenden\' : \'anzeigen\'}`}',
  'accessibilityState={{ expanded: microsExpanded }}',
  'aria-expanded={microsExpanded}',
  'microsExpanded',
  'setMicrosExpanded',
  'Mikros & Salz',
  '<Text style={styles.microToggleText}>Mikros und Salz optional</Text>',
  'accessibilityLabel={`Optionale Mikros und Salz ${showMicros ? \'ausblenden\' : \'einblenden\'}`}',
  'accessibilityLabel={`${info.name} optional eintragen`}',
  '<Text style={styles.sectionTitle}>Heutiges Log</Text>',
  '<Text style={styles.sectionTitle}>Heutiger Tageslog</Text>',
  'Makro-Empfehlungen',
  'accessibilityLabel="Makros erklären"',
  '<Text style={styles.lookupBadgeText}>Treffer zuerst</Text>',
  'accessibilityLabel="Trefferlogik erklären"',
  "openNutritionTerm('search-ranking')",
  'Namen und Marken werden nach passenden Treffern sortiert. Barcodes kannst du direkt eingeben.',
  'Makro-tauglich',
  'Nutrition-Details',
  'Nutrition-Zeitraum',
  'Nutrition-Begriff',
  'Food-Log',
  'Food-Logging',
  'Noch keine Lebensmittel im Log',
  "Basis: {food.kcal} kcal, Protein {food.p}g, Kohlenhydrate {food.c}g, Fett {food.f}g pro {food.servingLabel || '100g'}.",
  '<Text style={[styles.quickGramText, active && styles.quickGramTextActive]}>{value}g</Text>',
  'ueber Ziel',
].forEach((term) => {
  if (nutritionViewSource.includes(term)) {
    fail(`NutritionView enthaelt noch ein ungepolishtes sichtbares Nutrition-Label: ${term}`);
  }
});
[
  'const chartAccessibilityLabel = `Wochenübersicht Ernährung: ${weeklyKcal} kcal in den letzten 7 Tagen. Tagesziel ${goalKcal} kcal.`;',
  'accessibilityLabel={chartAccessibilityLabel}',
  'const dayAccessibilityLabel = `${dayLabels[i].accessibilityLabel}: ${kcal} kcal von ${goalKcal} kcal Tagesziel.`;',
  'accessibilityLabel={dayAccessibilityLabel}',
  '<Text style={styles.cardTitle}>Wochenübersicht</Text>',
  "if (daysAgo === 0) return 'Heute';",
  "if (daysAgo === 1) return 'Gestern';",
].forEach((term) => {
  if (!weeklySummaryChartSource.includes(term)) {
    fail(`WeeklySummaryChart enthaelt nicht das erwartete Accessibility-Merkmal: ${term}`);
  }
});
[
  "formatGermanText('Wochenuebersicht')",
].forEach((term) => {
  if (weeklySummaryChartSource.includes(term)) {
    fail(`WeeklySummaryChart enthaelt noch ungepolishte ASCII-Wochenuebersicht: ${term}`);
  }
});

const exerciseInfoSource = fs.readFileSync(exerciseInfoPath, 'utf8').replace(/\r\n/g, '\n');
[
  '<View style={styles.detailModal} accessibilityViewIsModal>',
  '<Text style={styles.detailTitle} accessibilityRole="header">{displayMeta.title}</Text>',
  '<View style={styles.glossaryModal} accessibilityViewIsModal>',
  '<Text style={styles.glossaryTitle} accessibilityRole="header">{formatGermanText(entry?.label || \'\')}</Text>',
  'accessibilityRole="tab"',
  'accessibilityLabel={`Bewegungsframe ${frameLabel} anzeigen`}',
  'accessibilityState={{ selected: active }}',
  'aria-selected={active}',
  'accessibilityLabel="Übungsdetails schließen"',
  'accessibilityHint="Schließt die Übungsdetails"',
  'accessibilityLabel="Begriffserklärung schließen"',
  'accessibilityHint="Schließt die aktuelle Begriffserklärung"',
  'accessibilityLabel="Begriffserklärung verstanden"',
  'accessibilityRole="button"',
  'accessibilityLabel={`${formatGermanText(entry.label)} Begriff erklären`}',
  "accessibilityHint={primaryActionLabel === 'Übung starten' ? 'Startet ein Training mit dieser Übung' : 'Fügt diese Übung zum aktuellen Training hinzu'}",
].forEach((term) => {
  if (!exerciseInfoSource.includes(term)) {
    fail(`ExerciseInfoModal enthaelt nicht das erwartete Uebungsinfo-Accessibility-Merkmal: ${term}`);
  }
});
if (exerciseInfoSource.includes('Startet ein Workout mit dieser Übung')) {
  fail('ExerciseInfoModal enthaelt noch altes Workout-Hint-Wording.');
}

const workoutReportSource = fs.readFileSync(workoutReportPath, 'utf8').replace(/\r\n/g, '\n');
[
  "<SafeAreaView style={styles.sheet} edges={['top', 'right', 'bottom', 'left']} accessibilityViewIsModal testID=\"workout-report-screen\">",
  'nestedScrollEnabled',
  'contentInsetAdjustmentBehavior="automatic"',
  'showsVerticalScrollIndicator',
  '<Text style={styles.eyebrow} accessibilityRole="header">Trainingsreport</Text>',
  'const reportSummaryAccessibilityLabel',
  'accessibilityLabel={reportSummaryAccessibilityLabel}',
  'accessibilityLiveRegion="polite"',
  'const weekBadgeText = sessionsLast7Days === 1 ? \'Einheit\' : \'Einheiten\';',
  'const currentStreakLabel = currentStreak === 1 ? \'1 Trainingstag\' : `${currentStreak} Tage am Stück`;',
  'const reportStreakAccessibilityLabel = (',
  'accessibilityLabel={reportStreakAccessibilityLabel}',
  '<Text style={styles.weekBadgeText}>{weekBadgeText}</Text>',
  'const streakMilestone = finishSummary.streak?.milestone || buildTrainingStreakMilestone(currentStreak);',
  'Serienziel: ${formatGermanText(streakMilestone.title)}',
  'styles.streakMilestoneCard',
  'styles.streakMilestoneTrack',
  'const workoutAnalysisAccessibilityLabel = [',
  '`Trainingsanalyse: ${analysis.status}`',
  '`Score ${analysis.score} von 100`',
  'const scoreBasisAccessibilityLabel = [',
  'const scoreNote = analysis.scoreNote ||',
  'const scoreGuidance = analysis.scoreGuidance || null;',
  '<Text style={styles.scoreBasisTitle}>Score-Basis</Text>',
  'accessibilityLabel={scoreBasisAccessibilityLabel}',
  'scoreFactors.length ? `Score-Basis: ${summarizeScoreFactors(scoreFactors)}` : null',
  "scoreGuidance?.text ? `${scoreGuidance.title || 'Score-Einordnung'}: ${scoreGuidance.text}` : null",
  'styles.scoreGuidanceBlock',
  "scoreGuidance.tone === 'positive' && styles.scoreGuidanceBlockPositive",
  "scoreGuidance.tone === 'warning' && styles.scoreGuidanceBlockWarning",
  "<Feather name=\"compass\" size={14} color={COLORS.bg} />",
  "<Text style={styles.scoreGuidanceTitle}>{scoreGuidance.title || 'Score-Einordnung'}</Text>",
  'accessibilityLabel={workoutAnalysisAccessibilityLabel}',
  'const reportOverviewAccessibilityLabel',
  'accessibilityLabel={reportOverviewAccessibilityLabel}',
  'const getPlanCompareStatusLabel = (status) => ({',
  "done: 'Erfüllt'",
  'const planComparisonAccessibilityLabel = planComparison ? [',
  'accessibilityLabel={planComparisonAccessibilityLabel}',
  'const getPlanCompareRowAccessibilityLabel = (row) => (',
  'accessibilityLabel={getPlanCompareRowAccessibilityLabel(row)}',
  'accessibilityRole="button"',
  'accessibilityLabel="Trainingsreport schließen"',
  'accessibilityHint="Schließt den Trainingsreport"',
  "'Speichert diese Einheit als wiederverwendbare Trainingsvorlage'",
  'hitSlop={{ top: 6, right: 6, bottom: 6, left: 6 }}',
  '<Text style={styles.sectionTitle}>Stärkste Zielbereiche</Text>',
  '<Text style={styles.targetMeta}>{formatMuscleLabel(target.muscle)}</Text>',
  '<Text style={styles.targetValue}>{Math.round(target.intensity * 100)}% Belastung</Text>',
].forEach((term) => {
  if (!workoutReportSource.includes(term)) {
    fail(`WorkoutReportModal enthaelt nicht das erwartete Report-Accessibility-Merkmal: ${term}`);
  }
});
if (workoutReportSource.includes('% Heat')) {
  fail('WorkoutReportModal enthaelt noch sichtbares Denglisch "% Heat" im Zielmuskelbereich.');
}
if (workoutReportSource.includes('Top Zielmuskeln')) {
  fail('WorkoutReportModal enthaelt noch den alten Ranking-Titel "Top Zielmuskeln".');
}
if (!workoutReportSource.includes('Die Einheit ist gespeichert und kann in Belastungsübersicht, Verlauf und Bestleistungen ausgewertet werden.')) {
  fail('WorkoutReportModal enthaelt nicht die deutsche Fallback-Copy fuer Belastungsuebersicht und Bestleistungen.');
}
if (workoutReportSource.includes('Die Einheit ist geloggt und kann in Belastungsübersicht, Verlauf und Bestleistungen ausgewertet werden.') ||
    workoutReportSource.includes('Die Einheit ist geloggt und kann in Heatmap, Verlauf und PRs ausgewertet werden.') ||
    workoutReportSource.includes('mehrere sauber geloggte Einheiten')) {
  fail('WorkoutReportModal enthaelt noch alte Fallback-Copy mit Heatmap/PRs.');
}
if (!workoutReportSource.includes("scoreNote: 'Score aus Training, Reizscore und vorhandenen Vergleichsdaten.'")) {
  fail('WorkoutReportModal nutzt nicht die deutsche Fallback-Score-Basis ohne sichtbares Log-Wording.');
}
[
  "label: '" + "Log'",
  'Score aus ' + 'Log',
].forEach((term) => {
  if (workoutReportSource.includes(term)) {
    fail(`WorkoutReportModal enthaelt noch technische Fallback-Copy: ${term}`);
  }
});

const plannerSource = fs.readFileSync(plannerViewPath, 'utf8').replace(/\r\n/g, '\n');
if (plannerSource.includes('Equipment Filter')) {
  fail('PlannerView enthaelt noch den sichtbaren englischen Titel "Equipment Filter".');
}
if (!plannerSource.includes('Equipment-Filter') || !plannerSource.includes('Muskel-Auswahl zurücksetzen')) {
  fail('PlannerView enthaelt nicht die erwarteten deutschen Planer-Polishing-Labels.');
}
[
  'placeholder="Übung suchen..."',
].forEach((term) => {
  if (plannerSource.includes(term)) {
    fail(`PlannerView enthaelt noch alten unkonkreten Suchplaceholder: ${term}`);
  }
});
[
  '<View style={styles.pickerCard} accessibilityViewIsModal>',
  '<Text style={styles.modalTitle} accessibilityRole="header">{formatMuscleLabel(pickerMuscle || \'Muskel\')} auswählen</Text>',
  'contentContainerStyle={styles.modalScrollContent}',
  '<Text style={styles.modalTitle} accessibilityRole="header">Alternativen</Text>',
  '<Text style={styles.modalTitle} accessibilityRole="header">Übung tauschen</Text>',
  'placeholder="Übung, Muskel oder Equipment suchen"',
  'accessibilityLabel="Übung im Planer suchen"',
  'accessibilityLabel="Übungssuche leeren"',
  'accessibilityLabel={`${displayMeta.title} Details anzeigen`}',
  'accessibilityLabel={`${displayMeta.title} Alternativen anzeigen`}',
  'accessibilityLabel={`${displayMeta.title} als Training starten`}',
  'accessibilityLabel={`${displayMeta.title} im Vorschlag austauschen`}',
  '<Text style={styles.prText}>Bestleistung: {state.prs[exercise.name].maxWeight} kg</Text>',
  'onRequestClose={() => setAlternatives([])}',
  'accessibilityLabel={`${displayMeta.title} Alternative, ${subLabel}, ${TYPE_LABELS[alternative.type]}`}',
  'label="Alternativen schließen"',
  'accessibilityHint="Schließt die Alternativenliste"',
  "accessibilityLabel={`${displayMeta.title} als Alternative übernehmen${reasonLabel ? `, ${reasonLabel}` : ''}`}",
  'Gleicher Bereich und dein Equipment stehen oben.',
  'formatSwapReason(alternative)',
  '<View style={styles.swapReasonRow}>',
  '<Text key={label} style={styles.swapReasonChip}>{label}</Text>',
  'label="Tausch abbrechen"',
  'accessibilityHint="Schließt den Tauschdialog ohne den Vorschlag zu ändern"',
  'accessibilityLabel="Muskel-Auswahl abbrechen"',
  'accessibilityHint="Schließt den Muskelpicker ohne die Auswahl zu ändern"',
  'accessibilityHint="Übernimmt die aktuelle Muskelbereich-Auswahl in den Planer"',
].forEach((term) => {
  if (!plannerSource.includes(term)) {
    fail(`PlannerView enthaelt nicht das erwartete Planer-Suche-/Alternativen-Accessibility-Merkmal: ${term}`);
  }
});
if (
  plannerSource.includes('PR: {state.prs[exercise.name].maxWeight}kg') ||
  plannerSource.includes('PR: {state.prs[exercise.name].maxWeight} kg')
) {
  fail('PlannerView enthaelt noch kurze PR-Copy auf Uebungskarten.');
}
const plannerModalContentCount = (plannerSource.match(/contentContainerStyle=\{styles\.modalScrollContent\}[\s\S]{0,80}?accessibilityViewIsModal/g) || []).length;
if (plannerModalContentCount < 2) {
  fail('PlannerView markiert Alternativen- und Tauschdialog nicht beide als Modal-Inhalt.');
}
[
  'const buildPlanBalanceInsight = (suggestedPlan = [], parentMuscles = []) => {',
  'Trainingsvorschlag Verteilung:',
  'Verteilt auf ${coveredRows.length} Zielbereiche',
  'style={styles.planBalanceNote}',
  '<Text style={styles.planBalanceTitle}>{planBalanceInsight.title}</Text>',
  '<Text style={styles.planBalanceText}>{planBalanceInsight.text}</Text>',
].forEach((term) => {
  if (!plannerSource.includes(term)) {
    fail(`PlannerView enthaelt nicht die erwartete Mehrmuskel-Verteilungsanzeige: ${term}`);
  }
});

[
  [plannerSource, 'Workout-Vorschlag'],
  [plannerSource, 'Leeres Workout'],
  [plannerSource, 'Empfohlenes Workout starten'],
  [plannerSource, 'schneller Workout-Vorschlag'],
  [plannerSource, 'neue Workouts'],
  [activeSessionSource, 'Workout abbrechen'],
  [activeSessionSource, 'Workout fertigstellen'],
  [activeSessionSource, 'Workout fortsetzen'],
  [activeSessionSource, 'Workout behalten'],
  [activeSessionSource, 'aus Workout entfernen'],
  [activeSessionSource, 'im Workout tauschen'],
  [activeSessionSource, 'Empfohlen für dieses Workout'],
  [activeSessionSource, 'dieses Workout'],
  [activeSessionSource, 'Workout-Vorlage'],
  [dataBackupPanelSource, '>Workouts<'],
  [statsViewSource, 'Beende ein Workout'],
  [workoutReportSource, 'Workout-Vorlage'],
  [workoutSummarySource, 'ähnlichen Workout'],
].forEach(([fileSource, term]) => {
  if (fileSource.includes(term)) {
    fail(`Aktive Trainings-UI enthaelt noch altes sichtbares Workout-Wording: ${term}`);
  }
});

[
  [activeSessionSource, 'Aktive Session'],
  [activeSessionSource, 'zur Session hinzufügen'],
  [activeSessionSource, 'zur aktuellen Session'],
  [activeSessionSource, 'aktive Session'],
  [activeSessionSource, 'dieser Session'],
  [workoutReportSource, 'Deine Session wurde gespeichert'],
  [workoutReportSource, 'Noch keine Daten für diese Session'],
  [homeViewSource, 'gesamte Sessions'],
  [homeViewSource, 'Noch keine Session gespeichert'],
  [workoutSummarySource, 'Sessions in den letzten 7 Tagen'],
].forEach(([fileSource, term]) => {
  if (fileSource.includes(term)) {
    fail(`Aktive Trainings-UI enthaelt noch altes sichtbares Session-Wording: ${term}`);
  }
});

[
  [plannerSource, 'Trainingsvorschlag'],
  [plannerSource, 'Leeres Training manuell zusammenstellen'],
  [plannerSource, 'Empfohlenes Training starten'],
  [plannerSource, '`${exercise.name} Training`'],
  [activeSessionSource, 'Aktives Training'],
  [activeSessionSource, 'Training abbrechen?'],
  [activeSessionSource, 'Training fertigstellen'],
  [activeSessionSource, 'Empfohlen für dieses Training'],
  [activeSessionSource, 'zum Training hinzufügen'],
  [activeSessionSource, 'zum aktuellen Training'],
  [activeSessionSource, 'aus dem aktiven Training'],
  [activeSessionSource, 'Training fortsetzen'],
  [activeSessionSource, 'Training abbrechen bestätigen'],
  [workoutReportSource, 'Dein Training wurde gespeichert.'],
  [workoutReportSource, 'Noch keine Daten für dieses Training.'],
  [homeViewSource, 'gesamte Trainings'],
  [homeViewSource, 'Noch kein Training gespeichert'],
  [workoutSummarySource, 'Einheiten in den letzten 7 Tagen.'],
  [dataBackupPanelSource, '>Trainings<'],
  [reducerSource, "'Trainingsvorlage'"],
  [workoutSummarySource, 'ähnlichen Training'],
].forEach(([fileSource, term]) => {
  if (!fileSource.includes(term)) {
    fail(`Aktive Trainings-UI enthaelt nicht das erwartete deutsche Training-Wording: ${term}`);
  }
});
if (workoutSummarySource.includes('Trainings in den letzten 7 Tagen.')) {
  fail('workoutSummary nutzt im Report-Win noch "Trainings" statt "Einheiten" fuer die letzten 7 Tage.');
}

const onboardingSource = fs.readFileSync(onboardingModalPath, 'utf8').replace(/\r\n/g, '\n');
if (onboardingSource.includes('>Carbs<') || onboardingSource.includes('>Carbs</Text>')) {
  fail('OnboardingModal enthaelt noch den sichtbaren englischen Makro-Begriff "Carbs".');
}
if (!onboardingSource.includes('>Kohlenhydrate<') && !onboardingSource.includes('>Kohlenhydrate</Text>')) {
  fail('OnboardingModal enthaelt nicht das erwartete deutsche Makro-Label "Kohlenhydrate".');
}
[
  'const formatOnboardingGramValue = (value = 0) => `${Number(value) || 0} g`;',
  "formatGermanText('Ernährung nutzt deine Makroziele. Der Planer berücksichtigt Equipment und Trainingsrhythmus direkt.')",
  'style={styles.sheet}',
  'accessibilityViewIsModal',
  '>Ziele einrichten</Text>',
  'const ONBOARDING_STAGES = [',
  "title: 'Profil & Ziel'",
  "title: 'Dein Trainingssetup'",
  "title: 'App-Bereiche & Tagesziele'",
  'accessibilityRole="progressbar"',
  'accessibilityLabel={`Profil einrichten, Schritt ${stageIndex + 1} von ${ONBOARDING_STAGES.length}: ${currentStage.title}`}',
  'accessibilityLabel="Zum vorherigen Profil-Schritt"',
  "accessibilityLabel={isLastStage ? 'Profil speichern' : 'Zum nächsten Profil-Schritt'}",
  'accessibilityLabel="Profil-Dialog schließen"',
  'accessibilityHint="Schließt den Profil-Dialog ohne zu speichern"',
  'placeholder="Dein Name"',
  'accessibilityLabel="Profilname"',
  'accessibilityHint="Wird für Begrüßung und gespeicherte Profilansicht genutzt"',
  'placeholder="Gewicht in kg"',
  'accessibilityLabel="Gewicht in Kilogramm"',
  'accessibilityHint="Wird zwischen 35 und 220 Kilogramm begrenzt und für Kalorienziele genutzt"',
  'placeholder="Größe in cm"',
  'accessibilityLabel="Größe in Zentimetern"',
  'accessibilityHint="Wird zwischen 120 und 230 Zentimetern begrenzt und für Kalorienziele genutzt"',
  'placeholder="Alter in Jahren"',
  'accessibilityLabel="Alter"',
  'accessibilityHint="Wird zwischen 12 und 90 Jahren begrenzt und für Kalorienziele genutzt"',
  'accessibilityRole="radio"',
  'accessibilityLabel={`Trainingsziel ${goalLabel} auswählen`}',
  'accessibilityLabel="Geschlecht Männlich auswählen"',
  'accessibilityLabel="Geschlecht Weiblich auswählen"',
  'accessibilityLabel={`Aktivität ${activityLabel} auswählen`}',
  'accessibilityLabel={`Trainingshäufigkeit ${frequencyLabel} auswählen`}',
  'accessibilityLabel={`Trainingserfahrung ${experienceLabel} auswählen`}',
  'accessibilityRole="checkbox"',
  'accessibilityLabel={`Equipment ${equipmentLabel} ${active ? \'entfernen\' : \'auswählen\'}`}',
  'accessibilityState={{ checked: active }}',
  'aria-checked={active}',
  'accessibilityLabel={`Tagesziele: ${goals.kcal} kcal, Protein ${goals.p} Gramm, Kohlenhydrate ${goals.c} Gramm, Fett ${goals.f} Gramm. Regeneration rechnet mit ${trainingFrequency.shortLabel}. Planer nutzt ${formatGermanText(trainingExperience.shortLabel)}.`}',
  'accessibilityLiveRegion="polite"',
  "? 'Speichert Profil, Tagesziele, Equipment, App-Bereiche und Trainingsrhythmus'",
  '<Text style={styles.macroValue}>{formatOnboardingGramValue(goals.p)}</Text>',
  '<Text style={styles.macroValue}>{formatOnboardingGramValue(goals.c)}</Text>',
  '<Text style={styles.macroValue}>{formatOnboardingGramValue(goals.f)}</Text>',
].forEach((term) => {
  if (!onboardingSource.includes(term)) {
    fail(`OnboardingModal enthaelt nicht das erwartete Onboarding-Accessibility-Merkmal: ${term}`);
  }
});
[
  'Recovery plant mit',
  'Nutrition nutzt deine Makro-Ziele',
  'Profil Dialog schließen',
  'placeholder="Name"',
  'placeholder="Gewicht kg"',
  'placeholder="Größe cm"',
  '{goals.p}g',
  '{goals.c}g',
  '{goals.f}g',
].forEach((term) => {
  if (onboardingSource.includes(term)) {
    fail(`OnboardingModal enthaelt noch alte Onboarding-Copy oder kompakte Grammwerte: ${term}`);
  }
});

removedLegacyUiPaths.forEach((filePath) => {
  if (fs.existsSync(filePath)) {
    fail(`${path.relative(root, filePath)} ist ein entfernter Legacy-UI-Pfad und darf nicht wieder als paralleler App-Flow auftauchen.`);
  }
});

console.log(JSON.stringify({
  ok: true,
  replacements: replacements.length,
  checked: [
    ...samples.map((sample) => sample.label),
    'sichtbare-vorlagen-fallbacks',
    'training-glossary-german-copy',
    'exercise-name-equipment-abbreviation-polish',
    'exercise-name-common-german-display-polish',
    'exercise-search-german-umlaut-query-normalization',
    'user-profile-direct-german-copy',
    'recovery-advisor-direct-german-copy',
    'recovery-rhythm-copy-polish',
    'exercise-database-direct-german-copy',
    'exercise-database-rack-pull-german-search-alias',
    'nutrition-local-food-direct-german-names',
    'nutrition-plant-pantry-food-aliases',
    'nutrition-foundation-staple-aliases',
    'nutrition-foundation-dairy-deli-aliases',
    'nutrition-foundation-grain-produce-seafood-aliases',
    'nutrition-foundation-protein-cut-aliases',
    'german-granular-cottage-cheese-alias',
    'nutrition-food-name-gram-spacing',
    'nutrition-apple-direct-german-names',
    'nutrition-visible-carbs-label-polish',
    'nutrition-manual-carbs-placeholder-polish',
    'nutrition-manual-macro-100g-placeholders',
    'nutrition-manual-100g-copy-polish',
    'nutrition-visible-example-placeholder-polish',
    'nutrition-visible-tageslog-wording',
    'nutrition-weekly-chart-accessibility',
    'nutrition-direct-german-weekly-usda-copy',
    'nutrition-stored-food-name-migration',
    'tabbar-accessibility-polish',
    'central-button-accessibility-overrides',
    'home-action-accessibility-labels',
    'home-action-accessibility-hints',
    'home-hero-calorie-rest-copy-polish',
    'home-secondary-actions-accessibility',
    'home-last-report-card-action',
    'home-recovery-menu-modal-accessibility',
    'home-recovery-compact-empty-copy',
    'home-recovery-empty-state-copy',
    'home-recovery-list-accessibility',
    'home-recovery-next-step-guidance',
    'home-recovery-training-wording',
    'recovery-empty-rhythm-copy-polish',
    'active-regeneration-wording-polish',
    'home-smart-suggestion-action-state',
    'home-smart-suggestion-action-copy',
    'home-smart-suggestion-live-region',
    'home-started-series-copy',
    'body-model-side-switch-polish',
    'body-model-selection-accessibility',
    'stats-period-selector-accessibility',
    'stats-pr-card-accessibility',
    'stats-month-rhythm-day-accessibility',
    'stats-overview-heatmap-accessibility',
    'stats-bestleistung-summary-wording-polish',
    'stats-month-rhythm-reference-time',
    'stats-streak-next-step-guidance',
    'settings-backup-modal-accessibility',
    'settings-backup-modal-action-accessibility',
    'settings-datensicherung-visible-copy',
    'settings-profile-onboarding-entry',
    'nutrition-search-result-first-ranking',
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
    'nutrition-empty-search-next-actions',
    'nutrition-product-barcode-seed-fallback',
    'nutrition-product-search-result-test-hook',
    'nutrition-openfoodfacts-legacy-product-search',
    'nutrition-saved-food-umlaut-query-normalization',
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
    'nutrition-product-specific-brand-seed',
    'nutrition-product-german-flavor-alias-ranking',
    'nutrition-product-ehrmann-schoko-seed-ranking',
    'nutrition-product-common-german-seed-ranking',
    'nutrition-product-expanded-german-flavor-alias-ranking',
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
    'nutrition-quick-foods-hidden-during-search',
    'nutrition-neutral-quality-chip-copy',
    'nutrition-hero-detail-card-accessibility',
    'nutrition-hero-ring-progress',
    'nutrition-visible-erfasst-language-polish',
    'nutrition-hero-micro-progress-accessibility',
    'nutrition-food-log-date-editing',
    'nutrition-bottom-micros-salt-removed',
    'nutrition-quick-favorites-collapse',
    'nutrition-quick-inline-favorite-toggle',
    'nutrition-detail-macro-micro-graph',
    'nutrition-detail-progress-accessibility',
    'nutrition-detail-kcal-need-copy-polish',
    'active-session-modal-accessibility',
    'active-session-add-swap-modal-semantics-accessibility',
    'active-session-confirmation-action-hints',
    'active-session-finish-requires-logged-set',
    'active-session-set-removal',
    'active-session-exercise-removal',
    'active-session-swap-logged-values',
    'active-session-swap-options-ranked-reasons',
    'active-session-preset-modal-accessibility',
    'active-session-preset-save-disabled-hint',
    'active-session-cancel-confirmation-accessibility',
    'active-session-reserve-input-removed',
    'home-recent-workout-german-exercise-badge',
    'active-session-german-repetition-labels',
    'active-session-set-language-polish',
    'active-session-visible-erfasst-language-polish',
    'active-exercise-erfassung-wording',
    'core-muscle-label-rumpf',
    'muscle-map-direct-german-submuscle-labels',
    'planner-engine-german-progression-volume-copy',
    'planner-engine-bestleistung-wording-polish',
    'planner-engine-split-direct-german-copy',
    'native-pr-alert-direct-german-copy',
    'bestleistung-visible-pr-wording-polish',
    'custom-exercise-modal-accessibility-polish',
    'custom-exercise-create-button-copy-polish',
    'custom-exercise-optional-field-copy-polish',
    'custom-exercise-choice-accessibility',
    'rare-exercise-modal-german-copy-polish',
    'nutrition-quick-actions-accessibility',
    'nutrition-portion-quick-grams-accessibility',
    'nutrition-portion-visible-gram-chip-polish',
    'nutrition-visible-macro-gram-spacing-polish',
    'nutrition-dialog-field-accessibility',
    'nutrition-manual-food-save-disabled',
    'nutrition-manual-micros-optional-copy-polish',
    'nutrition-portion-save-disabled',
    'nutrition-entry-modal-headings',
    'nutrition-search-action-disabled',
    'nutrition-capture-actions-accessibility',
    'nutrition-barcode-fallback-load-disabled',
    'nutrition-barcode-status-live-region',
    'nutrition-term-modal-accessibility-polish',
    'nutrition-term-german-wording',
    'nutrition-calorie-term-copy-polish',
    'exercise-info-modal-accessibility',
    'exercise-info-modal-semantics-accessibility',
    'workout-report-accessibility-labels',
    'workout-report-modal-semantics-accessibility',
    'workout-report-plan-comparison-accessibility',
    'workout-report-analysis-accessibility',
    'workout-report-score-basis',
    'workout-report-score-guidance',
    'workout-report-score-guidance-copy-polish',
    'workout-report-fallback-german-analysis-copy',
    'workout-report-target-title-wording-polish',
    'workout-report-visible-erfasst-language-polish',
    'rare-ui-no-pr-heatmap-log-wording',
    'workout-summary-training-language-polish',
    'workout-report-streak-accessibility',
    'workout-report-streak-milestone',
    'stats-streak-milestone-goal',
    'planner-equipment-filter-polish',
    'planner-search-alternatives-accessibility',
    'exercise-search-placeholder-polish',
    'planner-swap-options-ranked-reasons',
    'planner-modal-semantics-accessibility',
    'planner-multi-muscle-balanced-suggestion',
    'onboarding-macro-label-polish',
    'onboarding-preview-german-nutrition-copy',
    'onboarding-modal-semantics-accessibility',
    'onboarding-profile-input-placeholder-polish',
    'onboarding-choice-accessibility-labels',
    'active-training-wording-polish',
    'active-session-visible-training-wording',
    'stats-empty-training-wording',
    'legacy-unused-ui-cleanup',
  ],
}, null, 2));
