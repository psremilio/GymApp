import usdaFoundationData from '../data/usdaFoundationFoods.json';

const OFF_PRODUCT_FIELDS = [
  'code',
  'product_name_de',
  'product_name',
  'product_name_en',
  'generic_name_de',
  'generic_name',
  'generic_name_en',
  'brands',
  'serving_size',
  'countries_tags',
  'stores_tags',
  'categories_tags',
  'image_front_small_url',
  'image_front_thumb_url',
  'nutriments',
].join(',');
const OFF_PRODUCT_SEARCH_FIELDS = [
  'code',
  'product_name_de',
  'product_name',
  'product_name_en',
  'generic_name_de',
  'generic_name',
  'generic_name_en',
  'brands',
  'countries_tags',
  'stores_tags',
  'categories_tags',
  'nutriments',
].join(',');
const OFF_BROWSER_PRODUCT_SEARCH_FIELDS = [
  'code',
  'product_name_de',
  'product_name',
  'product_name_en',
  'generic_name_de',
  'generic_name',
  'generic_name_en',
  'brands',
  'countries_tags',
  'stores_tags',
  'categories_tags',
  'nutriments',
].join(',');
const OFF_PRODUCT_SEARCH_PAGE_SIZE = '80';
const OFF_BROWSER_PRODUCT_SEARCH_PAGE_SIZE = '30';
const OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT = 3;

const OFF_BASE_URL = 'https://world.openfoodfacts.org';
const OFF_BARCODE_LOOKUP_BASE_URLS = [
  OFF_BASE_URL,
  'https://de.openfoodfacts.org',
  'https://world-de.openfoodfacts.org',
  'https://ssl-api.openfoodfacts.org',
];
const OFF_LEGACY_SEARCH_URL = 'https://world.openfoodfacts.org/cgi/search.pl';
const OFF_BROWSER_LEGACY_SEARCH_URL = 'https://ssl-api.openfoodfacts.org/cgi/search.pl';
const OFF_LEGACY_SEARCH_URLS = [
  'https://de.openfoodfacts.org/cgi/search.pl',
  'https://world-de.openfoodfacts.org/cgi/search.pl',
  OFF_LEGACY_SEARCH_URL,
];
const OFF_SEARCH_INDEX_URL = 'https://search.openfoodfacts.org/search';
const OFF_BROWSER_SEARCH_PROXY_URL = 'https://corsproxy.io/?';
// Eigener Proxy (Vercel-Function unter /api). Fehlt er (z. B. lokaler Dev-Server), greift der externe Proxy.
const OFF_SAME_ORIGIN_PROXY_PATH = '/api/off-proxy?url=';

const USDA_QUERY_ALIASES = [
  [/(haehnchenbrust|hahnchenbrust|huehnerbrust|huhnerbrust|chicken\s+breast).*(gegart|gekocht|gebraten|cooked)|(gegart|gekocht|gebraten|cooked).*(haehnchenbrust|hahnchenbrust|huehnerbrust|huhnerbrust|chicken\s+breast)/i, 'chicken broiler breast skinless boneless cooked braised'],
  [/(haehnchenschenkel|hahnchenschenkel|huehnerschenkel|huhnerschenkel|drumstick).*(gegart|gekocht|gebraten|cooked)|(gegart|gekocht|gebraten|cooked).*(haehnchenschenkel|hahnchenschenkel|huehnerschenkel|huhnerschenkel|drumstick)/i, 'chicken broilers drumstick cooked braised'],
  [/(putenhack|truthahnhack|hackfleisch\s+pute|turkey\s+ground|ground\s+turkey).*(gegart|gekocht|gebraten|cooked)|(gegart|gekocht|gebraten|cooked).*(putenhack|truthahnhack|hackfleisch\s+pute|turkey\s+ground|ground\s+turkey)/i, 'turkey ground 93 lean pan broiled'],
  [/haehnchenbrust|hahnchenbrust|huehnerbrust|huhnerbrust|chicken\s+breast/i, 'chicken breast boneless skinless raw'],
  [/haehnchenschenkel|hahnchenschenkel|huehnerschenkel|huhnerschenkel|drumstick/i, 'chicken drumstick'],
  [/haehnchenhack|hahnchenhack|hackfleisch\s+(haehnchen|hahnchen|huhn)|chicken\s+ground|ground\s+chicken/i, 'chicken ground raw'],
  [/haehnchenoberkeule|hahnchenoberkeule|chicken\s+thigh/i, 'chicken thigh boneless skinless raw'],
  [/haehnchenfluegel|hahnchenflugel|chicken\s+wing/i, 'chicken wing'],
  [/rinderhack|rindhack|hackfleisch\s+rind|beef\s+ground|ground\s+beef/i, 'beef ground 90'],
  [/flanksteak|flank\s+steak/i, 'beef flank steak'],
  [/rinderfilet|filetsteak|beef\s+tenderloin|tenderloin\s+steak/i, 'beef loin tenderloin'],
  [/ribeye|entrecote/i, 'beef ribeye steak'],
  [/rumpsteak|roastbeef|strip\s+steak|ny\s+strip/i, 'beef short loin steak raw'],
  [/putenhack|truthahnhack|hackfleisch\s+pute|turkey\s+ground|ground\s+turkey/i, 'turkey ground 93 lean raw'],
  [/schweinehack|hackfleisch\s+schwein|pork\s+ground|ground\s+pork/i, 'pork ground raw'],
  [/schweinekotelett|kotelett|pork\s+chop/i, 'pork chop center cut raw'],
  [/schweinefilet|pork\s+tenderloin/i, 'pork loin tenderloin boneless raw'],
  [/schweinebauch|pork\s+belly/i, 'pork belly with skin raw'],
  [/thunfisch\s+dose|dosenthunfisch|tuna\s+canned|canned\s+tuna/i, 'tuna canned water'],
  [/(^|[^a-z0-9])(haehnchen|hahnchen|huhn|pute|truthahn)([^a-z0-9]|$)/i, 'chicken'],
  [/(^|[^a-z0-9])(rind|rindfleisch)([^a-z0-9]|$)/i, 'beef'],
  [/(^|[^a-z0-9])(schwein|schweinefleisch)([^a-z0-9]|$)/i, 'pork'],
  [/(^|[^a-z0-9])lachs([^a-z0-9]|$)/i, 'salmon'],
  [/(^|[^a-z0-9])thunfisch([^a-z0-9]|$)/i, 'tuna'],
  [/(^|[^a-z0-9])(kabeljau|dorsch|cod)([^a-z0-9]|$)/i, 'cod raw'],
  [/(^|[^a-z0-9])(garnele|garnelen|shrimp|shrimps)([^a-z0-9]|$)/i, 'shrimp raw'],
  [/(koernig|koerniger|koernige|koernigem|kornig|korniger|kornige|kornigem)\s+(frischkaese|frischkase|cottage)|cottage\s+cheese/i, 'cottage cheese'],
  [/skyr|magerquark|quark|griechischer?\s+joghurt|griechischer?\s+yogurt|joghurt|yogurt/i, 'yogurt greek plain nonfat'],
  [/huettenkaese|huttenkase|cottage/i, 'cottage cheese'],
  [/hafermilch|oat\s+milk/i, 'oat milk'],
  [/mandelmilch|almond\s+milk/i, 'almond milk'],
  [/kokosoel|kokosol|coconut\s+oil/i, 'oil coconut'],
  [/saure\s+sahne|sauerrahm|schmand|sour\s+cream/i, 'cream sour full fat'],
  [/schlagsahne|sahne|heavy\s+cream/i, 'cream heavy'],
  [/buttermilch|butter\s+milk/i, 'buttermilk low fat'],
  [/bulgur/i, 'bulgur dry raw'],
  [/buchweizen|buckwheat/i, 'buckwheat whole grain'],
  [/wildreis|wild\s+rice/i, 'wild rice'],
  [/roter\s+reis|red\s+rice/i, 'rice red'],
  [/naturreis|brauner\s+reis|vollkornreis/i, 'rice brown'],
  [/weisser\s+reis|weiser\s+reis/i, 'rice white'],
  [/(^|[^a-z0-9])reis([^a-z0-9]|$)/i, 'rice'],
  [/(^|[^a-z0-9])(nudel|nudeln|pasta|spaghetti)([^a-z0-9]|$)/i, 'pasta'],
  [/(^|[^a-z0-9])(hafer|haferflocken)([^a-z0-9]|$)/i, 'oats'],
  [/suesskartoffel|susskartoffel/i, 'sweet potatoes'],
  [/(^|[^a-z0-9])kartoffeln?([^a-z0-9]|$)/i, 'potato'],
  [/eiklar|eiweiss|egg\s+white/i, 'egg white'],
  [/(^|\s)(ei|eier)(\s|$)/i, 'egg'],
  [/vollmilch/i, 'milk whole'],
  [/fettarme?\s+milch|milch\s+fettarm/i, 'milk lowfat'],
  [/(^|[^a-z0-9])milch([^a-z0-9]|$)/i, 'milk'],
  [/(^|[^a-z0-9])(kaese|kase)([^a-z0-9]|$)/i, 'cheese'],
  [/(^|[^a-z0-9])(linse|linsen)([^a-z0-9]|$)/i, 'lentils'],
  [/(^|[^a-z0-9])(kichererbse|kichererbsen|chickpea)([^a-z0-9]|$)/i, 'chickpeas'],
  [/schwarze\s+bohnen|black\s+beans/i, 'beans black canned'],
  [/cannellini|weisse\s+bohnen|weise\s+bohnen|white\s+beans/i, 'beans cannellini'],
  [/(^|[^a-z0-9])(bohne|bohnen|kidneybohnen|kidney)([^a-z0-9]|$)/i, 'beans kidney'],
  [/(^|[^a-z0-9])(erbse|erbsen)([^a-z0-9]|$)/i, 'peas green sweet canned'],
  [/(^|[^a-z0-9])(brokkoli|broccoli)([^a-z0-9]|$)/i, 'broccoli'],
  [/tomate|tomaten|cherrytomate|cherrytomaten|kirschtomate|kirschtomaten/i, 'tomatoes grape raw'],
  [/karotte|karotten|moehre|moehren|mohre|mohren/i, 'carrots raw'],
  [/(^|[^a-z0-9])(mais|zuckermais|maiskolben|sweet\s+corn)([^a-z0-9]|$)/i, 'corn sweet raw'],
  [/rote\s+beete|rote\s+bete|beetroot/i, 'beets raw'],
  [/blumenkohl|cauliflower/i, 'cauliflower raw'],
  [/gruenkohl|grunkohl|kale/i, 'kale raw'],
  [/spargel|asparagus/i, 'asparagus raw'],
  [/aubergine|eggplant/i, 'eggplant raw'],
  [/romana|romaine|kopfsalat|eisbergsalat|salatkopf/i, 'lettuce romaine raw'],
  [/rucola|arugula/i, 'arugula raw'],
  [/spinat/i, 'spinach raw'],
  [/gurke|gurken|salatgurke/i, 'cucumber raw'],
  [/paprika/i, 'peppers bell raw'],
  [/champignon|champignons|pilz|pilze/i, 'mushrooms white button'],
  [/zwiebel|zwiebeln/i, 'onions raw'],
  [/knoblauch/i, 'garlic raw'],
  [/zucchini/i, 'zucchini raw'],
  [/avocado/i, 'avocado'],
  [/apfel/i, 'apple'],
  [/banane/i, 'banana'],
  [/erdbeere|erdbeeren/i, 'strawberries raw'],
  [/blaubeere|blaubeeren|heidelbeere|heidelbeeren/i, 'blueberries raw'],
  [/weintraube|weintrauben|traube|trauben/i, 'grapes raw'],
  [/kiwi|kiwifruit/i, 'kiwifruit green raw'],
  [/mango/i, 'mango raw'],
  [/aprikose|aprikosen|apricot/i, 'apricot raw'],
  [/birne|birnen/i, 'pear raw'],
  [/ananas|pineapple/i, 'pineapple raw'],
  [/himbeere|himbeeren|raspberry|raspberries/i, 'raspberries raw'],
  [/brombeere|brombeeren|blackberry|blackberries/i, 'blackberries raw'],
  [/feige|feigen|figs?/i, 'figs dried'],
  [/wassermelone|watermelon/i, 'watermelon flesh raw'],
  [/orange|orangen/i, 'oranges raw'],
  [/erdnussbutter|erdnussmus|peanut\s+butter/i, 'peanut butter'],
  [/erdnuss/i, 'peanut'],
  [/mandelmus|mandelbutter/i, 'almond butter'],
  [/walnuss|walnusse|walnuesse|walnut/i, 'walnuts raw'],
  [/cashew/i, 'cashew nuts raw'],
  [/haselnuss|haselnusse|haselnuesse|hazelnut/i, 'hazelnuts raw'],
  [/pinienkern|pinienkerne|pine\s+nuts/i, 'pine nuts raw'],
  [/pistazie|pistazien|pistachio/i, 'pistachio nuts raw'],
  [/pekannuss|pekannusse|pekannuesse|pecan/i, 'pecans raw'],
  [/macadamia/i, 'macadamia nuts raw'],
  [/kuerbiskern|kurbiskern|kuerbiskerne|kurbiskerne|pumpkin\s+seeds/i, 'pumpkin seeds raw'],
  [/sonnenblumenkern|sonnenblumenkerne|sunflower\s+seeds/i, 'sunflower seed raw'],
  [/chia|chiasamen|chia\s+seeds/i, 'chia seeds raw'],
  [/leinsamen|flaxseed/i, 'flaxseed ground'],
  [/sardelle|sardellen|anchovies|anchovy/i, 'anchovies canned'],
  [/frischkaese|frischkase|frischkäse|cream\s+cheese/i, 'cream cheese'],
  [/feta/i, 'cheese feta'],
  [/olive|oliven/i, 'olives green'],
  [/mozzarella/i, 'cheese mozzarella'],
  [/cheddar/i, 'cheese cheddar'],
  [/parmesan/i, 'cheese parmesan'],
  [/ricotta/i, 'cheese ricotta'],
  [/provolone/i, 'cheese provolone'],
  [/emmentaler|schweizer\s+kaese|schweizer\s+kase|swiss\s+cheese/i, 'cheese swiss'],
  [/monterey/i, 'cheese monterey jack'],
  [/butter/i, 'butter stick'],
  [/speck|bacon/i, 'pork cured bacon cooked'],
  [/kochschinken|schinken|ham/i, 'ham sliced'],
  [/wuerstchen|würstchen|wurstchen|wiener|frankfurter|hot\s*dog/i, 'frankfurter beef'],
  [/bratwurst|italienische\s+wurst|italian\s+sausage/i, 'sausage italian pork mild cooked'],
  [/chorizo/i, 'sausage pork chorizo cooked'],
  [/mandel/i, 'almond'],
];

const SEARCH_TIMEOUT_MS = 12000;
const LOCAL_FOUNDATION_TIMEOUT_MS = 1800;
const ONLINE_PRODUCT_SEARCH_TIMEOUT_MS = 4500;
const PRODUCT_SEED_TIMEOUT_MS = 4500;
const PRODUCT_SPECIFIC_MATCH_SCORE = 180;
const OFF_LEGACY_SEARCH_SORT = 'popularity_key';
const OPEN_FOOD_FACTS_BRAND_VARIANT_LIMIT = 6;
const OPEN_FOOD_FACTS_PRODUCT_QUERY_VARIANT_LIMIT = 5;
const COMMON_FOUNDATION_FOOD_ENTRIES = [
  {
    pattern: /(^|[^a-z0-9])(nudel|nudeln|pasta|spaghetti|macaroni|noodle|noodles)([^a-z0-9]|$)/i,
    food: {
      id: 'common-pasta-dry',
      name: 'Nudeln, trocken',
      kcal: 371,
      p: 13,
      c: 75,
      f: 1.5,
      micros: { mg: 53, zn: 1.5, fe: 1.3, salt: 0.01 },
      category: 'Cereal Grains and Pasta',
      source: 'USDA Foundation',
      servingLabel: '100g',
      searchText: 'nudeln nudel pasta spaghetti macaroni noodles dry raw cereal grains pasta',
    },
  },
];
const GERMAN_MARKET_COUNTRY_TAGS = new Set([
  'en:germany',
  'en:austria',
  'en:switzerland',
]);
const GERMAN_MARKET_STORE_TERMS = [
  'aldi',
  'dm',
  'edeka',
  'kaufland',
  'lidl',
  'netto',
  'penny',
  'rewe',
];
const SEARCH_STOP_WORDS = new Set([
  'and',
  'der',
  'das',
  'dem',
  'den',
  'die',
  'for',
  'mit',
  'und',
  'von',
]);
const PRODUCT_BRAND_SEARCH_STOP_TERMS = new Set([
  ...SEARCH_STOP_WORDS,
  'bar',
  'banana',
  'banane',
  'bio',
  'caramel',
  'cherry',
  'chocolate',
  'classic',
  'coconut',
  'drink',
  'erdbeer',
  'erdbeere',
  'erdbeeren',
  'eiweiss',
  'fettarm',
  'geschmack',
  'high',
  'himbeer',
  'himbeere',
  'himbeeren',
  'joghurt',
  'karamell',
  'kirsch',
  'kirsche',
  'kokos',
  'klassik',
  'lemon',
  'milch',
  'milchreis',
  'natur',
  'nuss',
  'pudding',
  'protein',
  'quark',
  'raspberry',
  'riegel',
  'schoko',
  'schokolade',
  'skyr',
  'strawberry',
  'vanilla',
  'vanille',
  'yogurt',
  'zitrone',
]);

const PRODUCT_FLAVOR_ALIAS_GROUPS = [
  ['schoko', 'schokolade', 'chocolate'],
  ['vanille', 'vanilla'],
  ['erdbeer', 'erdbeere', 'erdbeeren', 'strawberry'],
  ['himbeer', 'himbeere', 'himbeeren', 'raspberry'],
  ['kirsche', 'kirsch', 'cherry'],
  ['banane', 'banana'],
  ['karamell', 'caramel'],
  ['kokos', 'coconut'],
  ['zitrone', 'lemon'],
];

const PRODUCT_TYPE_INTENT_TERMS = new Set([
  'bar',
  'drink',
  'joghurt',
  'milchreis',
  'pesto',
  'protein',
  'pudding',
  'quark',
  'rice',
  'riegel',
  'skyr',
  'spaghetti',
  'yogurt',
]);

const PRODUCT_QUERY_ALIAS_REPLACEMENTS = [
  [/\beiweissriegel\b/g, 'protein bar'],
  [/\beiweiss\s+riegel\b/g, 'protein bar'],
  [/\beiweissbar\b/g, 'protein bar'],
  [/\beiweiss\s+bar\b/g, 'protein bar'],
  [/\bproteinriegel\b/g, 'protein bar'],
  [/\bproteinbar\b/g, 'protein bar'],
  [/\beiweisspudding\b/g, 'protein pudding'],
  [/\beiweiss\s+pudding\b/g, 'protein pudding'],
  [/\bproteinpudding\b/g, 'protein pudding'],
  [/\bhighprotein\b/g, 'high protein'],
  [/\bmilchreis\b/g, 'rice pudding'],
  [/\beiweiss\b/g, 'protein'],
  [/\bschoko\b/g, 'chocolate'],
  [/\bschokolade\b/g, 'chocolate'],
  [/\bzuckerfrei\b/g, 'zero sugar'],
  [/\berdbeer\b/g, 'strawberry'],
  [/\berdbeere\b/g, 'strawberry'],
  [/\berdbeeren\b/g, 'strawberry'],
  [/\bhimbeer\b/g, 'raspberry'],
  [/\bhimbeere\b/g, 'raspberry'],
  [/\bhimbeeren\b/g, 'raspberry'],
  [/\bkirsche\b/g, 'cherry'],
  [/\bkirsch\b/g, 'cherry'],
  [/\bbanane\b/g, 'banana'],
  [/\bkaramell\b/g, 'caramel'],
  [/\bkokos\b/g, 'coconut'],
  [/\bzitrone\b/g, 'lemon'],
  [/\bvanille\b/g, 'vanilla'],
];

const PRODUCT_QUERY_BARCODE_SEEDS = [
  { terms: ['nutella', 'nuss nougat creme', 'haselnusscreme', 'hazelnut spread'], codes: ['3017620422003'] },
  { terms: ['milka', 'alpenmilch'], codes: ['7622300200237'] },
  { terms: ['kinder bueno'], codes: ['03214747', '5413548193229'] },
  { terms: ['kinder pingui', 'pingui'], codes: ['4008400290423'] },
  { terms: ['oreo'], codes: ['7622210625243'] },
  { terms: ['coca cola', 'coke original', 'cola'], codes: ['5449000000996'] },
  { terms: ['red bull', 'energy drink'], codes: ['9002490205973'] },
  { terms: ['snickers'], codes: ['5000159484480'] },
  { terms: ['haribo'], codes: ['4001686371718'] },
  { terms: ['milka joghurt', 'milka schokolade joghurt', 'milka crispy joghurt'], codes: ['4025700001450', '7622400904608'] },
  { terms: ['rewe protein pudding', 'rewe high protein pudding', 'high protein pudding rewe'], codes: ['4337256327817', '4337256177832'] },
  { terms: ['rewe high protein pudding schoko', 'rewe high protein pudding schokolade', 'rewe high protein pudding chocolate', 'high protein pudding rewe schoko', 'high protein pudding rewe chocolate'], codes: ['4337256382564'] },
  { terms: ['ehrmann pudding', 'pudding ehrmann', 'pudding ehrmann vanille', 'ehrmann protein pudding', 'ehrmann high protein pudding', 'high protein pudding ehrmann'], codes: ['4002971247602'] },
  { terms: ['ehrmann high protein pudding schoko', 'ehrmann high protein pudding schokolade', 'ehrmann high protein pudding chocolate', 'high protein pudding ehrmann schoko', 'high protein pudding ehrmann chocolate'], codes: ['4002971243703'] },
  { terms: ['ja milchreis', 'ja! milchreis', 'ja milchreis classic'], codes: ['4337256770200', '4337256028264'] },
  { terms: ['muller milchreis', 'mueller milchreis', 'milchreis klassik'], codes: ['40255699', '4025500170615', '4025500303297'] },
  { terms: ['muller milchreis erdbeer', 'muller milchreis erdbeere', 'mueller milchreis erdbeer', 'mueller milchreis erdbeere', 'milchreis erdbeer muller', 'milchreis erdbeere muller'], codes: ['40255613'] },
  { terms: ['fanta zero', 'fanta zero orange', 'fanta orange zero', 'fanta zero sugar', 'fanta ohne zucker'], codes: ['54491397'] },
  { terms: ['dr oetker pudding', 'oetker pudding', 'dr oetker high protein pudding', 'oetker high protein pudding'], codes: ['4023600013498', '4023600013511', '4000521200213'] },
  { terms: ['monster energy', 'monster energy drink'], codes: ['5060337504072'] },
  { terms: ['ja protein pudding', 'ja! protein pudding', 'ja high protein pudding', 'ja! high protein pudding', 'ja protein pudding schoko', 'ja high protein pudding schoko'], codes: ['4337527655564'] },
  { terms: ['bifi roll', 'bi fi roll', 'bifi snack'], codes: ['4251097410289'] },
  { terms: ['skyr vanille', 'skyr vanilla', 'milbona skyr vanille', 'milbona skyr vanilla'], codes: ['4056489491248'] },
  { terms: ['monte', 'zott monte'], codes: ['4014500036830'], exactOnly: true },
  { terms: ['barilla spaghetti', 'barilla pasta', 'barilla nudeln'], codes: ['8076800195057'] },
  { terms: ['barilla pesto', 'barilla pesto genovese', 'pesto barilla'], codes: ['8076809513753', '8076809523547'], fetchLimit: 2 },
  { terms: ['barilla'], codes: ['8076809538725'] },
  { terms: ['protein bar', 'proteinbar', 'proteinriegel', 'eiweissriegel', 'eiweiss riegel', 'eiweiss bar', 'eiweißriegel'], codes: ['4058172969362', '7340001800999'], exactOnly: true },
];

const USDA_NAME_RULES = [
  [/^Chicken, breast, boneless, skinless, raw/i, 'Hähnchenbrust, roh'],
  [/^Chicken, broiler.*breast.*cooked/i, 'Hähnchenbrust, gegart'],
  [/^Chicken, breast, meat and skin, raw/i, 'Hähnchenbrust mit Haut, roh'],
  [/^Chicken, drumstick/i, 'Hähnchenschenkel'],
  [/^Chicken, ground/i, 'Hähnchenhack, roh'],
  [/^Chicken, thigh, boneless, skinless/i, 'Hähnchenoberkeule, roh'],
  [/^Chicken, thigh/i, 'Hähnchenkeule, roh'],
  [/^Chicken, wing/i, 'Hähnchenflügel, roh'],
  [/^Beef, ground, 90%/i, 'Rinderhack 90/10, roh'],
  [/^Beef, ground, 80%/i, 'Rinderhack 80/20, roh'],
  [/^Beef, flank, steak/i, 'Rinder-Flanksteak, roh'],
  [/^Beef, loin, tenderloin/i, 'Rinderfilet, gegart'],
  [/^Beef, ribeye/i, 'Ribeye-Steak, roh'],
  [/^Beef, short loin \(NY strip steak\)/i, 'Rumpsteak, roh'],
  [/^Beef, short loin, porterhouse/i, 'Porterhouse-Steak, roh'],
  [/^Beef, short loin, t-bone/i, 'T-Bone-Steak, gegart'],
  [/^Beef, chuck, roast/i, 'Rinderbraten, roh'],
  [/^Pork, belly/i, 'Schweinebauch, roh'],
  [/^Pork, chop/i, 'Schweinekotelett, roh'],
  [/^Pork, ground, raw/i, 'Schweinehack, roh'],
  [/^Pork, loin, tenderloin/i, 'Schweinefilet, roh'],
  [/^Pork, loin, boneless/i, 'Schweinelende, roh'],
  [/^Fish, salmon, Atlantic/i, 'Lachs, Atlantik, roh'],
  [/^Fish, salmon, sockeye/i, 'Lachs, Wildlachs, roh'],
  [/^Fish, tuna, light, canned/i, 'Thunfisch, Dose in Wasser'],
  [/^Tuna, ahi/i, 'Thunfisch Ahi, roh'],
  [/^Fish, cod, Atlantic/i, 'Kabeljau, Atlantik, roh'],
  [/^Cod, Pacific/i, 'Kabeljau, Pazifik, roh'],
  [/^Crustaceans, shrimp/i, 'Garnelen, roh'],
  [/^Bulgur, dry/i, 'Bulgur, trocken'],
  [/^Buckwheat, whole grain/i, 'Buchweizen, ganz'],
  [/^Wild rice/i, 'Wildreis, trocken'],
  [/^Rice, red/i, 'Roter Reis, roh'],
  [/^Rice, black/i, 'Reis schwarz, roh'],
  [/^Rice, brown/i, 'Naturreis, roh'],
  [/^Rice, white/i, 'Reis weiß, roh'],
  [/^Oats, whole grain, rolled/i, 'Haferflocken, kernig'],
  [/^Oats, whole grain, steel cut/i, 'Hafer, geschrotet'],
  [/^Eggs, Grade A, Large, egg whole/i, 'Ei, ganz'],
  [/^Eggs, Grade A, Large, egg white/i, 'Eiklar'],
  [/^Eggs, Grade A, Large, egg yolk/i, 'Eigelb'],
  [/^Egg, whole/i, 'Ei, ganz'],
  [/^Egg, white/i, 'Eiklar'],
  [/^Egg, yolk/i, 'Eigelb'],
  [/^Potatoes, gold/i, 'Kartoffeln, roh'],
  [/^Potatoes, red/i, 'Kartoffeln rot, roh'],
  [/^Potatoes, russet/i, 'Kartoffeln mehlig, roh'],
  [/^Sweet potatoes/i, 'Süßkartoffel, roh'],
  [/^Apple juice/i, 'Apfelsaft'],
  [/^Apples, fuji/i, 'Apfel Fuji, roh'],
  [/^Apples, gala/i, 'Apfel Gala, roh'],
  [/^Apples, granny smith/i, 'Apfel Granny Smith, roh'],
  [/^Apples, honeycrisp/i, 'Apfel Honeycrisp, roh'],
  [/^Apples, red delicious/i, 'Apfel Red Delicious, roh'],
  [/^Applesauce/i, 'Apfelmus, ungesüßt'],
  [/^Bananas, ripe/i, 'Banane, reif'],
  [/^Bananas, overripe/i, 'Banane, sehr reif'],
  [/^Milk, whole/i, 'Vollmilch'],
  [/^Milk, lowfat/i, 'Milch fettarm'],
  [/^Cheese, cottage/i, 'Hüttenkäse'],
  [/^Cottage cheese/i, 'Hüttenkäse'],
  [/^Peanut butter/i, 'Erdnussbutter'],
  [/^Peanuts, raw/i, 'Erdnüsse, roh'],
  [/^Almond butter/i, 'Mandelmus'],
  [/^Almond milk/i, 'Mandelmilch, ungesüßt'],
  [/^Oat milk/i, 'Hafermilch, ungesüßt'],
  [/^Oil, coconut/i, 'Kokosöl'],
  [/^Yogurt, Greek, plain, nonfat/i, 'Griechischer Joghurt, natur, fettfrei'],
  [/^Yogurt, Greek, plain, whole milk/i, 'Griechischer Joghurt, natur'],
  [/^Yogurt, plain, nonfat/i, 'Joghurt, natur, fettfrei'],
  [/^Yogurt, plain, whole milk/i, 'Joghurt, natur'],
  [/^Buttermilk, low fat/i, 'Buttermilch, fettarm'],
  [/^Cream, heavy/i, 'Sahne'],
  [/^Cream, sour/i, 'Saure Sahne'],
  [/^Lentils, dry/i, 'Linsen, trocken'],
  [/^Chickpeas.*canned/i, 'Kichererbsen, Dose'],
  [/^Chickpeas.*dry/i, 'Kichererbsen, trocken'],
  [/^Beans, black, canned/i, 'Schwarze Bohnen, Dose'],
  [/^Beans, cannellini, canned/i, 'Cannellini-Bohnen, Dose'],
  [/^Beans, cannellini, dry/i, 'Cannellini-Bohnen, trocken'],
  [/^Beans, kidney, dark red/i, 'Kidneybohnen, Dose'],
  [/^Beans, kidney, light red/i, 'Kidneybohnen hell, Dose'],
  [/^Peas, green, sweet, canned/i, 'Erbsen, Dose'],
  [/^Broccoli, raw/i, 'Brokkoli, roh'],
  [/^Corn, sweet/i, 'Mais, roh'],
  [/^Beets, raw/i, 'Rote Bete, roh'],
  [/^Cauliflower, raw/i, 'Blumenkohl, roh'],
  [/^Kale, raw/i, 'Grünkohl, roh'],
  [/^Asparagus, green/i, 'Spargel grün, roh'],
  [/^Eggplant, raw/i, 'Aubergine, roh'],
  [/^Arugula/i, 'Rucola, roh'],
  [/^Lettuce, cos or romaine/i, 'Romanasalat, roh'],
  [/^Lettuce, romaine/i, 'Romanasalat, roh'],
  [/^Lettuce, iceberg/i, 'Eisbergsalat, roh'],
  [/^Tomatoes, grape/i, 'Cherrytomaten, roh'],
  [/^Tomato, roma/i, 'Tomate Roma, roh'],
  [/^Tomatoes, canned/i, 'Tomaten, Dose'],
  [/^Tomatoes, crushed/i, 'Tomaten gehackt, Dose'],
  [/^Tomato, paste/i, 'Tomatenmark'],
  [/^Tomato, puree/i, 'Tomatenpueree'],
  [/^Tomato, sauce/i, 'Tomatensauce'],
  [/^Carrots, mature/i, 'Karotten, roh'],
  [/^Carrots, baby/i, 'Babykarotten, roh'],
  [/^Spinach, baby/i, 'Babyspinat, roh'],
  [/^Spinach, mature/i, 'Spinat, roh'],
  [/^Cucumber, with peel/i, 'Gurke, roh'],
  [/^Peppers, bell, green/i, 'Paprika grün, roh'],
  [/^Peppers, bell, red/i, 'Paprika rot, roh'],
  [/^Peppers, bell, yellow/i, 'Paprika gelb, roh'],
  [/^Peppers, bell, orange/i, 'Paprika orange, roh'],
  [/^Mushrooms, white button/i, 'Champignons, roh'],
  [/^Mushroom, crimini/i, 'Champignons braun, roh'],
  [/^Onions, red/i, 'Rote Zwiebel, roh'],
  [/^Onions, white/i, 'Weiße Zwiebel, roh'],
  [/^Onions, yellow/i, 'Gelbe Zwiebel, roh'],
  [/^Garlic, raw/i, 'Knoblauch, roh'],
  [/^Squash, summer, green, zucchini/i, 'Zucchini, roh'],
  [/^Avocado, Hass/i, 'Avocado, roh'],
  [/^Oranges, raw/i, 'Orange, roh'],
  [/^Strawberries, raw/i, 'Erdbeeren, roh'],
  [/^Blueberries, raw/i, 'Blaubeeren, roh'],
  [/^Grapes, green/i, 'Weintrauben grün, roh'],
  [/^Grapes, red/i, 'Weintrauben rot, roh'],
  [/^Kiwifruit \(kiwi\), green, peeled/i, 'Kiwi, geschält, roh'],
  [/^Kiwifruit, green/i, 'Kiwi, roh'],
  [/^Mango, Ataulfo/i, 'Mango Ataulfo, roh'],
  [/^Mango, Tommy Atkins/i, 'Mango Tommy Atkins, roh'],
  [/^Apricot/i, 'Aprikose, roh'],
  [/^Pear, Anjou/i, 'Birne Anjou, roh'],
  [/^Pears, raw, bartlett/i, 'Birne Bartlett, roh'],
  [/^Pineapple, raw/i, 'Ananas, roh'],
  [/^Raspberries, raw/i, 'Himbeeren, roh'],
  [/^Blackberries, raw/i, 'Brombeeren, roh'],
  [/^Figs, dried/i, 'Feigen, getrocknet'],
  [/^Watermelon, seedless, flesh/i, 'Wassermelone, roh'],
  [/^Cream cheese/i, 'Frischkäse'],
  [/^Cheese, feta/i, 'Feta'],
  [/^Cheese, mozzarella/i, 'Mozzarella'],
  [/^Cheese, cheddar/i, 'Cheddar'],
  [/^Cheese, parmesan/i, 'Parmesan, gerieben'],
  [/^Cheese, ricotta/i, 'Ricotta'],
  [/^Cheese, provolone/i, 'Provolone'],
  [/^Cheese, swiss/i, 'Schweizer Käse'],
  [/^Cheese, monterey jack/i, 'Monterey Jack'],
  [/^Butter, stick, salted/i, 'Butter, gesalzen'],
  [/^Butter, stick, unsalted/i, 'Butter, ungesalzen'],
  [/^Nuts, walnuts/i, 'Walnüsse, roh'],
  [/^Nuts, cashew/i, 'Cashews, roh'],
  [/^Nuts, hazelnuts/i, 'Haselnüsse, roh'],
  [/^Nuts, pine nuts/i, 'Pinienkerne, roh'],
  [/^Nuts, pistachio/i, 'Pistazien, roh'],
  [/^Nuts, pecans/i, 'Pekannüsse, roh'],
  [/^Nuts, macadamia/i, 'Macadamia, roh'],
  [/^Seeds, pumpkin/i, 'Kürbiskerne, roh'],
  [/^Seeds, sunflower seed, kernel/i, 'Sonnenblumenkerne, roh'],
  [/^Seeds, sunflower seed kernels/i, 'Sonnenblumenkerne, geröstet'],
  [/^Chia seeds/i, 'Chiasamen, roh'],
  [/^Flaxseed, ground/i, 'Leinsamen, gemahlen'],
  [/^Anchovies/i, 'Sardellen, Dose in Olivenöl'],
  [/^Olives, green/i, 'Oliven grün'],
  [/^Pork, cured, bacon/i, 'Speck, gegart'],
  [/^Ham, sliced, pre-packaged/i, 'Kochschinken, fettarm'],
  [/^Ham, sliced, restaurant/i, 'Schinken'],
  [/^Frankfurter, beef/i, 'Rindswürstchen'],
  [/^Sausage, Italian, pork/i, 'Bratwurst, gegart'],
  [/^Sausage, pork, chorizo/i, 'Chorizo, gegart'],
  [/^Sausage, turkey/i, 'Putenwürstchen'],
  [/^Turkey, ground, 93% lean\/ 7% fat, raw/i, 'Putenhack 93/7, roh'],
  [/^Turkey, ground, 93% lean, 7% fat, pan-broiled/i, 'Putenhack 93/7, gegart'],
];

const roundValue = (value, digits = 1) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Number(numeric.toFixed(digits));
};

const normalizeBarcode = (value = '') => value.replace(/\D/g, '');

const isWebBrowserRuntime = () => (
  typeof window !== 'undefined' &&
  typeof document !== 'undefined'
);

const normalizeAliasText = (value = '') => value
  .toLowerCase()
  .normalize('NFD')
  .replace(/ß/g, 'ss')
  .replace(/[\u0300-\u036f]/g, '');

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

const pickFirstNutrient = (nutriments, keys, nutrientName) => {
  for (const key of keys) {
    const value = nutriments?.[key];
    if (value !== undefined && value !== null && value !== '') {
      const numeric = Number(value);
      if (Number.isFinite(numeric)) {
        return {
          value: numeric,
          unit: nutriments?.[`${nutrientName}_unit`] || nutriments?.[`${key}_unit`] || '',
        };
      }
    }
  }
  return { value: 0, unit: '' };
};

const pickFirstText = (...values) => values
  .map((value) => (
    Array.isArray(value)
      ? value.filter((item) => typeof item === 'string' && item.trim().length > 0).join(', ')
      : value
  ))
  .find((value) => typeof value === 'string' && value.trim().length > 0)?.trim() || '';

const uniqueProductTexts = (...values) => {
  const seen = new Set();
  return values
    .map((value) => pickFirstText(value))
    .filter(Boolean)
    .filter((value) => {
      const key = normalizeSearchText(value);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const normalizeTagList = (value) => (
  Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : []
).map((item) => normalizeAliasText(item).replace(/[^a-z0-9:]+/g, ' ').trim()).filter(Boolean);

const uniqueById = (items = []) => {
  const seen = new Set();
  return items.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
};

const uniqueOpenFoodFactsProducts = (products = []) => {
  const seen = new Set();
  const seenDisplayIdentities = new Set();
  return products.filter((product) => {
    const displayIdentity = normalizeSearchText([
      pickFirstText(product?.brands),
      pickFirstText(
        product?.product_name_de,
        product?.product_name,
        product?.product_name_en,
        product?.generic_name_de,
        product?.generic_name,
        product?.generic_name_en
      ),
    ].filter(Boolean).join(' '));
    const key = normalizeBarcode(product?.code || '') || displayIdentity;
    if (
      !key ||
      seen.has(key) ||
      (displayIdentity && seenDisplayIdentities.has(displayIdentity))
    ) {
      return false;
    }
    seen.add(key);
    if (displayIdentity) seenDisplayIdentities.add(displayIdentity);
    return true;
  });
};

const joinBrandAndProductName = (brand = '', name = '') => {
  const cleanBrand = brand.trim();
  const cleanName = name.trim();
  if (!cleanBrand) return cleanName;
  if (!cleanName) return cleanBrand;

  const normalizedName = normalizeSearchText(cleanName);
  const normalizedBrand = normalizeSearchText(cleanBrand);
  if (!normalizedBrand || normalizedName.startsWith(normalizedBrand)) return cleanName;

  const brandParts = cleanBrand.split(/\s+/);
  const nameParts = cleanName.split(/\s+/);
  const normalizedBrandParts = brandParts.map(normalizeSearchText);
  const normalizedNameParts = nameParts.map(normalizeSearchText);
  const maxOverlap = Math.min(normalizedBrandParts.length, normalizedNameParts.length);
  for (let overlap = maxOverlap; overlap > 0; overlap -= 1) {
    const brandTail = normalizedBrandParts.slice(-overlap).join(' ');
    const nameHead = normalizedNameParts.slice(0, overlap).join(' ');
    if (brandTail && brandTail === nameHead) {
      return `${cleanBrand} ${nameParts.slice(overlap).join(' ')}`.trim();
    }
  }
  return `${cleanBrand} ${cleanName}`;
};

const withTimeout = (promise, timeoutMs = SEARCH_TIMEOUT_MS) => Promise.race([
  promise,
  new Promise((_, reject) => {
    setTimeout(() => reject(new Error('timeout')), timeoutMs);
  }),
]);

const hasUsableMacros = (food = {}) => (
  Number(food.kcal) > 0 ||
  Number(food.p) > 0 ||
  Number(food.c) > 0 ||
  Number(food.f) > 0
);

const normalizeMineralToMg = ({ value, unit }) => {
  if (!value) return 0;
  const normalizedUnit = String(unit || '').toLowerCase();
  if (normalizedUnit.includes('mg')) return value;
  if (normalizedUnit.includes('\u00b5g') || normalizedUnit.includes('ug')) return value / 1000;
  if (normalizedUnit === 'g' || normalizedUnit === 'gram' || value < 2) return value * 1000;
  return value;
};

const mapMicros = (nutriments) => {
  const magnesium = normalizeMineralToMg(pickFirstNutrient(nutriments, ['magnesium_serving', 'magnesium_100g'], 'magnesium'));
  const zinc = normalizeMineralToMg(pickFirstNutrient(nutriments, ['zinc_serving', 'zinc_100g'], 'zinc'));
  const calcium = normalizeMineralToMg(pickFirstNutrient(nutriments, ['calcium_serving', 'calcium_100g'], 'calcium'));
  const iron = normalizeMineralToMg(pickFirstNutrient(nutriments, ['iron_serving', 'iron_100g'], 'iron'));
  const salt = pickFirstNumber(nutriments, ['salt_serving', 'salt_100g']);
  const sodium = pickFirstNumber(nutriments, ['sodium_serving', 'sodium_100g']);
  const normalizedSalt = salt > 0 ? salt : sodium > 0 ? sodium * 2.5 : 0;

  return {
    ...(magnesium > 0 ? { mg: roundValue(magnesium, 2) } : {}),
    ...(zinc > 0 ? { zn: roundValue(zinc, 2) } : {}),
    ...(calcium > 0 ? { ca: roundValue(calcium, 2) } : {}),
    ...(iron > 0 ? { fe: roundValue(iron, 2) } : {}),
    ...(normalizedSalt > 0 ? { salt: roundValue(normalizedSalt, 2) } : {}),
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
  const directProductNames = uniqueProductTexts(
    product.product_name_de,
    product.product_name,
    product.product_name_en
  );
  const genericProductNames = uniqueProductTexts(
    product.generic_name_de,
    product.generic_name,
    product.generic_name_en
  );
  const productNames = uniqueProductTexts(...directProductNames, ...genericProductNames);
  const name = directProductNames[0] || genericProductNames[0];
  if (!name) return null;

  const brand = pickFirstText(product.brands);
  const displayName = joinBrandAndProductName(brand, name);
  const nutriments = product.nutriments || {};
  const servingMeta = buildServingMeta(product);
  const suffix = servingMeta.suffix;
  const countryTags = normalizeTagList(product.countries_tags);
  const storeTags = normalizeTagList(product.stores_tags);
  const categoryTags = normalizeTagList(product.categories_tags);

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
    productNameText: normalizeSearchText(directProductNames.join(' ')),
    genericNameText: normalizeSearchText(genericProductNames.join(' ')),
    searchText: normalizeSearchText([...productNames, brand].filter(Boolean).join(' ')),
    source: 'Open Food Facts',
    sourceLabel: barcode ? 'Barcode/Produkt' : 'Produktdatenbank',
    servingLabel: servingMeta.label,
    countryTags,
    storeTags,
    categoryTags,
    imageUrl: pickFirstText(product.image_front_small_url, product.image_front_thumb_url),
  };
};

const localizeUsdaName = (name = '') => {
  const match = USDA_NAME_RULES.find(([pattern]) => pattern.test(name));
  if (match) return match[1];
  return name
    .replace(/^Chicken,/i, 'Hähnchen,')
    .replace(/^Beef,/i, 'Rind,')
    .replace(/^Fish,/i, 'Fisch,')
    .replace(/^Potatoes,/i, 'Kartoffeln,')
    .replace(/^Apples,/i, 'Äpfel,')
    .replace(/^Bananas,/i, 'Bananen,')
    .replace(/^Rice,/i, 'Reis,')
    .replace(/^Oats,/i, 'Hafer,')
    .replace(/, raw$/i, ', roh')
    .replace(/, cooked$/i, ', gegart');
};

const normalizeUsdaFood = (food) => ({
  ...food,
  originalName: food.name,
  name: localizeUsdaName(food.name),
  sourceLabel: 'Basislebensmittel',
  servingLabel: food.servingLabel || '100g',
});

const applyQuerySpecificUsdaDisplay = (food, query = '') => {
  const normalizedQuery = normalizeSearchText(query);
  if (
    /\bskyr\b/.test(normalizedQuery) &&
    /^Yogurt, Greek, plain, nonfat/i.test(food.originalName || food.name || '')
  ) {
    return {
      ...food,
      name: 'Skyr-ähnlich: Griechischer Joghurt, fettfrei',
    };
  }
  return food;
};

const getUsdaQuery = (query) => {
  const normalizedQuery = normalizeAliasText(query);
  const matchedAlias = USDA_QUERY_ALIASES.find(([pattern]) => pattern.test(normalizedQuery));
  return matchedAlias ? matchedAlias[1] : query;
};

const normalizeSearchText = (value = '') => normalizeAliasText(value).replace(/[^a-z0-9]+/g, ' ').trim();

const foldGermanAsciiUmlauts = (value = '') => String(value || '')
  .replace(/ae/g, 'a')
  .replace(/oe/g, 'o')
  .replace(/ue/g, 'u');

const getGermanSearchTextVariants = (value = '') => {
  const normalized = normalizeSearchText(value);
  const folded = foldGermanAsciiUmlauts(normalized);
  return Array.from(new Set([normalized, folded].filter(Boolean)));
};

const getProductQueryAlias = (query = '') => {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return '';
  return PRODUCT_QUERY_ALIAS_REPLACEMENTS.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    normalizedQuery
  ).replace(/\s+/g, ' ').trim();
};

const getProductSearchQueryVariants = (query = '') => {
  const trimmed = query.trim();
  const normalizedQuery = normalizeSearchText(query);
  const productAliasQuery = getProductQueryAlias(query);
  const foldedQuery = foldGermanAsciiUmlauts(normalizedQuery);
  const foldedProductAliasQuery = foldGermanAsciiUmlauts(productAliasQuery);
  const primaryProductQueries = productAliasQuery && productAliasQuery !== normalizedQuery
    ? [productAliasQuery, foldedProductAliasQuery, trimmed, normalizedQuery, foldedQuery]
    : [trimmed, normalizedQuery, foldedQuery];
  return uniqueTerms(primaryProductQueries)
    .filter((variant) => variant.length >= 2)
    .slice(0, OPEN_FOOD_FACTS_PRODUCT_QUERY_VARIANT_LIMIT);
};

const getCommonFoundationFoodMatches = (query = '') => {
  const normalizedQuery = normalizeAliasText(query);
  return COMMON_FOUNDATION_FOOD_ENTRIES
    .filter((entry) => entry.pattern.test(normalizedQuery))
    .map((entry) => entry.food);
};

const getSeededProductMatchesForQuery = (query = '') => {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return [];
  const compactNormalizedQuery = normalizedQuery.replace(/\s+/g, '');
  const queryTerms = getQueryTerms(normalizedQuery);

  const matchedSeedEntries = PRODUCT_QUERY_BARCODE_SEEDS
    .map((entry) => ({
      ...entry,
      matchedTerms: entry.terms
        .filter((term) => {
          const normalizedTerm = normalizeSearchText(term);
          const normalizedTermTerms = getQueryTerms(normalizedTerm);
          const compactNormalizedTerm = normalizedTerm.replace(/\s+/g, '');
          const compactTermMatches = (
            compactNormalizedTerm.length >= 5 &&
            compactNormalizedQuery.includes(compactNormalizedTerm)
          );
          const tokenTermMatches = (
            normalizedTermTerms.length > 0 &&
            normalizedTermTerms.every((termPart) => queryTerms.includes(termPart))
          );
          const phraseTermMatches = (
            normalizedTermTerms.length > 1 &&
            normalizedQuery.includes(normalizedTerm)
          );
          if (entry.exactOnly) {
            return normalizedQuery === normalizedTerm || compactNormalizedQuery === compactNormalizedTerm;
          }
          return normalizedQuery === normalizedTerm || tokenTermMatches || phraseTermMatches || compactTermMatches;
        }),
    }))
    .filter((entry) => entry.matchedTerms.length > 0);
  if (matchedSeedEntries.length === 0) return [];

  const maxMatchedTermWordCount = Math.max(
    ...matchedSeedEntries.flatMap((entry) => entry.matchedTerms.map((term) => getQueryTerms(term).length))
  );
  const specificSeedEntries = matchedSeedEntries.filter((entry) => (
    entry.matchedTerms.some((term) => getQueryTerms(term).length === maxMatchedTermWordCount)
  ));
  const byCode = new Map();
  specificSeedEntries.forEach((entry) => {
    entry.codes.forEach((code) => {
      const previous = byCode.get(code) || { code, matchedTerms: [], fetchLimit: 1 };
      byCode.set(code, {
        code,
        matchedTerms: uniqueTerms(previous.matchedTerms, entry.matchedTerms.map(normalizeSearchText)),
        fetchLimit: Math.max(previous.fetchLimit || 1, entry.fetchLimit || 1),
      });
    });
  });

  return Array.from(byCode.values());
};

const getSeededProductCodesForQuery = (query = '') => getSeededProductMatchesForQuery(query)
  .map((entry) => entry.code);

const getQueryTerms = (value = '') => normalizeSearchText(value)
  .split(' ')
  .filter((term) => term.length > 1 && !SEARCH_STOP_WORDS.has(term));

const uniqueTerms = (...groups) => Array.from(new Set(groups.flat().filter(Boolean)));

const isLikelyProductBrandTerm = (term = '') => (
  term.length >= 2 &&
  !PRODUCT_BRAND_SEARCH_STOP_TERMS.has(term)
);

const isLikelyProductBrandTerms = (terms = []) => {
  if (terms.length === 0) return false;
  return terms.every(isLikelyProductBrandTerm) && terms.join('').length >= 3;
};

const getProductBrandAnchorTerms = (terms = []) => terms.filter(isLikelyProductBrandTerm);

const getProductTypeIntentTerms = (terms = []) => terms.filter((term) => (
  PRODUCT_TYPE_INTENT_TERMS.has(term)
));

const getProductFlavorGroupIndexes = (terms = []) => {
  const normalizedTerms = new Set(terms.map(normalizeSearchText).filter(Boolean));
  return new Set(PRODUCT_FLAVOR_ALIAS_GROUPS
    .map((group, index) => (group.some((term) => normalizedTerms.has(term)) ? index : null))
    .filter((index) => index !== null));
};

const hasConflictingProductFlavor = (identityText = '', queryTerms = [], productAliasTerms = []) => {
  const queryFlavorGroups = getProductFlavorGroupIndexes(uniqueTerms(queryTerms, productAliasTerms));
  if (queryFlavorGroups.size === 0) return false;
  const identityFlavorGroups = getProductFlavorGroupIndexes(getQueryTerms(identityText));
  return Array.from(identityFlavorGroups).some((index) => !queryFlavorGroups.has(index));
};

const buildProductBrandSearchCandidate = (terms = [], brandStart = 0, brandLength = 1) => {
  const brandTerms = terms.slice(brandStart, brandStart + brandLength);
  const remainingTerms = [
    ...terms.slice(0, brandStart),
    ...terms.slice(brandStart + brandLength),
  ];
  return {
    brandTerms,
    remainingTerms,
    isEdgeBrand: brandStart === 0 || brandStart + brandLength === terms.length,
  };
};

const isUsefulProductBrandSearchCandidate = ({ brandTerms = [], remainingTerms = [] }) => {
  if (
    remainingTerms.length === 0 ||
    !isLikelyProductBrandTerms(brandTerms)
  ) {
    return false;
  }
  if (brandTerms.length > 1 || remainingTerms.length > 1) return true;
  return remainingTerms.join('').length >= 3;
};

const getProductBrandSearchVariants = (query = '') => {
  const terms = getQueryTerms(query);
  if (terms.length < 2) return [];

  const candidates = [1, 2]
    .flatMap((brandLength) => terms
      .slice(0, Math.max(0, terms.length - brandLength + 1))
      .map((_, brandStart) => buildProductBrandSearchCandidate(terms, brandStart, brandLength)));
  const seen = new Set();

  return candidates
    .filter(isUsefulProductBrandSearchCandidate)
    .map(({ brandTerms, remainingTerms, isEdgeBrand }) => ({
      brand: brandTerms.join(' '),
      query: remainingTerms.join(' '),
      score: (brandTerms.length === 1 ? 8 : 2) + (isEdgeBrand ? 3 : 0) + Math.min(4, remainingTerms.length),
    }))
    .sort((a, b) => b.score - a.score || a.brand.localeCompare(b.brand))
    .filter((variant) => {
      const key = `${variant.brand}|${variant.query}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, OPEN_FOOD_FACTS_BRAND_VARIANT_LIMIT)
    .map(({ brand, query }) => ({ brand, query }));
};

const seededProductMatchCoversFullQuery = (query = '') => {
  const queryTerms = getQueryTerms(query);
  if (queryTerms.length === 0) return false;
  const matchedSeedTerms = uniqueTerms(
    getSeededProductMatchesForQuery(query)
      .flatMap((entry) => entry.matchedTerms)
      .flatMap(getQueryTerms)
  );
  const compactQuery = compactSearchText(query);
  const compactMatchedSeedText = compactSearchText(matchedSeedTerms.join(' '));
  return (
    queryTerms.every((term) => matchedSeedTerms.includes(term)) ||
    (compactQuery.length >= 5 && compactMatchedSeedText.includes(compactQuery))
  );
};

const compactSearchText = (value = '') => normalizeSearchText(value).replace(/\s+/g, '');

const getCompactGermanSearchTextVariants = (value = '') => {
  const compact = compactSearchText(value);
  const folded = foldGermanAsciiUmlauts(compact);
  return uniqueTerms(compact, folded);
};

const countTermMatches = (text = '', terms = []) => (
  terms.filter((term) => text.includes(term)).length
);

const canTokenMatchTerm = (token = '', term = '') => {
  const tokenVariants = uniqueTerms(token, foldGermanAsciiUmlauts(token));
  const termVariants = uniqueTerms(term, foldGermanAsciiUmlauts(term));
  return termVariants.some((termVariant) => {
    const stem = termVariant.replace(/(ern|er|en|es|e|n|s)$/i, '');
    return tokenVariants.some((tokenVariant) => (
      tokenVariant === termVariant ||
      (termVariant.length >= 4 && tokenVariant.startsWith(termVariant)) ||
      (stem.length >= 4 && tokenVariant === stem)
    ));
  });
};

const countTokenTermMatches = (text = '', terms = []) => {
  const tokens = getQueryTerms(text);
  const compactTextVariants = getCompactGermanSearchTextVariants(text);
  return terms.filter((term) => (
    getCompactGermanSearchTextVariants(term).some((termVariant) => (
      termVariant.length >= 5 &&
      compactTextVariants.some((textVariant) => textVariant.includes(termVariant))
    )) ||
    tokens.some((token) => canTokenMatchTerm(token, term))
  )).length;
};

const foodIdentityCoversQueryTerms = (food = {}, queryTerms = []) => {
  if (queryTerms.length === 0) return false;
  const isProductResult = isOpenFoodFactsResult(food);
  const identityText = isProductResult
    ? [
        food.productNameText,
        food.brand,
        !food.productNameText && !food.genericNameText ? food.name : '',
      ].filter(Boolean).join(' ')
    : [
        food.name,
        food.originalName,
        food.brand,
      ].filter(Boolean).join(' ');
  return countTokenTermMatches(identityText, queryTerms) >= queryTerms.length;
};

const isOpenFoodFactsResult = (food = {}) => (
  food.source === 'Open Food Facts' ||
  food.sourceLabel === 'Barcode/Produkt' ||
  (food.tags || []).includes('open-food-facts')
);

const getGermanMarketScore = (food = {}) => {
  if (!isOpenFoodFactsResult(food)) return 0;
  const countryTags = Array.isArray(food.countryTags) ? food.countryTags : [];
  const storeTags = Array.isArray(food.storeTags) ? food.storeTags : [];
  let score = 0;
  if (countryTags.some((tag) => GERMAN_MARKET_COUNTRY_TAGS.has(tag))) score += 18;
  if (storeTags.some((tag) => GERMAN_MARKET_STORE_TERMS.some((term) => tag.includes(term)))) score += 6;
  return score;
};

const hasStrongLocalFoundationMatch = (foods = [], query = '') => {
  const normalizedQuery = normalizeSearchText(query);
  const normalizedUsdaQuery = normalizeSearchText(getUsdaQuery(query));
  const queryWasAliased = normalizedUsdaQuery && normalizedUsdaQuery !== normalizedQuery;
  if (foods.length === 0) return false;
  if (queryWasAliased) return true;

  return foods.slice(0, 3).some((food) => {
    const name = normalizeSearchText(food.name || '');
    const originalName = normalizeSearchText(food.originalName || '');
    return (
      name === normalizedQuery ||
      name.startsWith(normalizedQuery) ||
      originalName === normalizedQuery ||
      originalName.startsWith(normalizedQuery)
    );
  });
};

const parseJson = async (response) => {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
};

const parseJsonOrJsonp = async (response) => {
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    const trimmed = text.trim();
    const match = trimmed.match(/^[\w$]+\(([\s\S]*)\);?$/);
    if (!match) throw new Error('ungueltige-open-food-facts-antwort');
    return JSON.parse(match[1]);
  }
};

const fetchOpenFoodFactsJson = async (url) => {
  const options = isWebBrowserRuntime()
    ? { headers: { Accept: 'application/json' } }
    : {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'GymApp/1.0 Android Barcode Lookup',
      },
    };
  return parseJson(await fetch(url, options));
};

const buildOpenFoodFactsBarcodeUrl = (baseUrl, barcode) => (
  `${baseUrl}/api/v2/product/${barcode}.json?fields=${OFF_PRODUCT_FIELDS}`
);

export const fetchFoodByBarcode = async (rawBarcode) => {
  const barcode = normalizeBarcode(rawBarcode);
  if (barcode.length < 8) {
    throw new Error('ungueltiger-barcode');
  }

  const lookupUrls = OFF_BARCODE_LOOKUP_BASE_URLS.map((baseUrl) => buildOpenFoodFactsBarcodeUrl(baseUrl, barcode));
  let sawNoProductResponse = false;
  let lastError;

  for (const url of lookupUrls) {
    try {
      const data = await fetchOpenFoodFactsJson(url);
      if (data?.product) {
        return normalizeOpenFoodFactsProduct({ ...data.product, code: barcode });
      }
      sawNoProductResponse = true;
    } catch (error) {
      lastError = error;
    }
  }

  if (sawNoProductResponse) return null;
  throw lastError || new Error('openfoodfacts-barcode-nicht-erreichbar');
};

const fetchSeededProductResultsByQuery = async (query) => {
  const matches = getSeededProductMatchesForQuery(query);
  if (matches.length === 0) return [];

  const browserSeedFetchLimit = Math.max(1, ...matches.map((match) => match.fetchLimit || 1));
  const matchesToFetch = isWebBrowserRuntime() ? matches.slice(0, browserSeedFetchLimit) : matches;
  const settled = await Promise.allSettled(matchesToFetch.map(async (match) => ({
    match,
    food: await fetchFoodByBarcode(match.code),
  })));
  return settled
    .filter((entry) => entry.status === 'fulfilled' && entry.value?.food)
    .map((entry) => ({
      ...entry.value.food,
      searchText: uniqueTerms(
        getQueryTerms(entry.value.food.searchText || ''),
        entry.value.match.matchedTerms.flatMap(getQueryTerms)
      ).join(' '),
      tags: Array.from(new Set([...(entry.value.food.tags || []), 'product-seed'])),
      sourceLabel: entry.value.food.sourceLabel || 'Barcode/Produkt',
    }));
};

const mergeOpenFoodFactsSearchPayloads = (payloads = []) => ({
  products: uniqueOpenFoodFactsProducts(
    payloads.flatMap((payload) => (Array.isArray(payload?.products) ? payload.products : []))
  ),
});

const collectOpenFoodFactsSearches = (promises = [], timeoutMs = ONLINE_PRODUCT_SEARCH_TIMEOUT_MS) => (
  new Promise((resolve) => {
    const payloads = [];
    let pending = promises.length;
    if (pending === 0) {
      resolve({ products: [] });
      return;
    }

    let resolved = false;
    const finish = () => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timerId);
      resolve(mergeOpenFoodFactsSearchPayloads(payloads));
    };

    const timerId = setTimeout(finish, timeoutMs);
    promises.forEach((promise) => {
      promise
        .then((payload) => {
          if (Array.isArray(payload?.products)) payloads.push(payload);
        })
        .catch(() => {})
        .finally(() => {
          pending -= 1;
          if (pending <= 0) finish();
        });
    });
  })
);

const buildOpenFoodFactsLegacySearchUrl = (
  query,
  callbackName = '',
  searchUrl = OFF_LEGACY_SEARCH_URL,
  extraParams = {},
  sortBy = OFF_LEGACY_SEARCH_SORT
) => {
  const legacyParams = new URLSearchParams({
    search_terms: query,
    search_simple: '1',
    action: 'process',
    json: '1',
    page_size: OFF_PRODUCT_SEARCH_PAGE_SIZE,
  });
  if (sortBy) {
    legacyParams.set('sort_by', sortBy);
  }
  if (callbackName) {
    legacyParams.set('callback', callbackName);
  }
  Object.entries(extraParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim()) {
      legacyParams.set(key, String(value).trim());
    }
  });
  const searchFields = isWebBrowserRuntime()
    ? OFF_BROWSER_PRODUCT_SEARCH_FIELDS
    : OFF_PRODUCT_SEARCH_FIELDS;
  return `${searchUrl}?${legacyParams.toString()}&fields=${searchFields}`;
};

const buildOpenFoodFactsBrandApiSearchUrl = ({ query, brand }) => {
  const brandTag = normalizeSearchText(brand).replace(/\s+/g, '-');
  const params = new URLSearchParams({
    search_terms: query,
    brands_tags: brandTag,
    page_size: OFF_PRODUCT_SEARCH_PAGE_SIZE,
    fields: OFF_PRODUCT_SEARCH_FIELDS,
  });
  return `${OFF_BASE_URL}/api/v2/search?${params.toString()}`;
};

const fetchOpenFoodFactsLegacySearch = async ({
  query,
  searchUrl = OFF_LEGACY_SEARCH_URL,
  extraParams = {},
  sortBy = OFF_LEGACY_SEARCH_SORT,
}) => {
  return parseJsonOrJsonp(await fetch(buildOpenFoodFactsLegacySearchUrl(query, '', searchUrl, extraParams, sortBy)));
};

const fetchOpenFoodFactsBrandApiSearch = async (request) => (
  parseJson(await fetch(buildOpenFoodFactsBrandApiSearchUrl(request)))
);

const getOpenFoodFactsLegacySearchUrls = () => (
  isWebBrowserRuntime() ? [OFF_BROWSER_LEGACY_SEARCH_URL] : OFF_LEGACY_SEARCH_URLS
);

const getOpenFoodFactsLegacySortModes = (query = '') => {
  if (isWebBrowserRuntime()) return [''];
  return getQueryTerms(query).length > 1
    ? ['', OFF_LEGACY_SEARCH_SORT]
    : [OFF_LEGACY_SEARCH_SORT];
};

const getOpenFoodFactsLegacySearchRequests = (query) => {
  const browserRuntime = isWebBrowserRuntime();
  const searchUrls = getOpenFoodFactsLegacySearchUrls();
  const queryVariants = getProductSearchQueryVariants(query)
    .slice(0, browserRuntime
      ? OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT
      : OPEN_FOOD_FACTS_PRODUCT_QUERY_VARIANT_LIMIT);
  const sortModes = getOpenFoodFactsLegacySortModes(query);
  const primarySearchUrls = searchUrls.slice(0, 2);
  const focusedSearchUrls = searchUrls.slice(0, 1);
  const baseExtraParams = browserRuntime
    ? { page_size: OFF_BROWSER_PRODUCT_SEARCH_PAGE_SIZE }
    : {};
  const brandVariantLimit = browserRuntime
    ? OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT
    : OPEN_FOOD_FACTS_BRAND_VARIANT_LIMIT;
  const baseRequests = queryVariants.flatMap((variantQuery, index) => (
    (index === 0 ? primarySearchUrls : focusedSearchUrls).flatMap((searchUrl) => (
      (index === 0 ? sortModes : sortModes.slice(0, 1))
        .map((sortBy) => ({ query: variantQuery, searchUrl, sortBy, extraParams: baseExtraParams }))
    ))
  ));
  const brandRequests = queryVariants
    .flatMap((variantQuery) => getProductBrandSearchVariants(variantQuery))
    .slice(0, brandVariantLimit)
    .flatMap((variant) => focusedSearchUrls.map((searchUrl) => ({
        query: variant.query,
        searchUrl,
        extraParams: {
          tagtype_0: 'brands',
          tag_contains_0: 'contains',
          tag_0: variant.brand,
        },
        sortBy: '',
      })));
  return [...baseRequests, ...brandRequests];
};

const fetchOpenFoodFactsLegacySearches = (query) => collectOpenFoodFactsSearches(
  getOpenFoodFactsLegacySearchRequests(query).map((request) => fetchOpenFoodFactsLegacySearch(request))
);

const getOpenFoodFactsBrandApiSearchRequests = (
  query,
  limit = OPEN_FOOD_FACTS_BRAND_VARIANT_LIMIT
) => getProductSearchQueryVariants(query)
  .flatMap((variantQuery) => getProductBrandSearchVariants(variantQuery))
  .slice(0, limit);

const fetchOpenFoodFactsBrandApiSearches = (query) => collectOpenFoodFactsSearches(
  getOpenFoodFactsBrandApiSearchRequests(query)
    .map((request) => fetchOpenFoodFactsBrandApiSearch(request))
);

const buildOpenFoodFactsIndexSearchUrl = (query, pageSize = OFF_PRODUCT_SEARCH_PAGE_SIZE) => {
  const indexParams = new URLSearchParams({
    q: query,
    page_size: pageSize,
    fields: OFF_PRODUCT_SEARCH_FIELDS,
  });
  return `${OFF_SEARCH_INDEX_URL}?${indexParams.toString()}`;
};

const buildOpenFoodFactsBrowserIndexSearchUrl = (query) => {
  const indexParams = new URLSearchParams({
    q: query,
    page_size: OFF_BROWSER_PRODUCT_SEARCH_PAGE_SIZE,
    fields: OFF_BROWSER_PRODUCT_SEARCH_FIELDS,
  });
  return `${OFF_SEARCH_INDEX_URL}?${indexParams.toString()}`;
};

const buildOpenFoodFactsBrowserProxyUrl = (url) => (
  `${OFF_BROWSER_SEARCH_PROXY_URL}${encodeURIComponent(url)}`
);

const buildOpenFoodFactsSameOriginProxyUrl = (url) => (
  `${OFF_SAME_ORIGIN_PROXY_PATH}${encodeURIComponent(url)}`
);

// null = noch unbekannt, true = eigener Proxy antwortet, false = nicht vorhanden (dann nur externer Proxy).
let sameOriginProxyAvailable = null;

export const resetOpenFoodFactsProxyState = () => {
  sameOriginProxyAvailable = null;
};

const looksLikeProxyResponse = (response) => {
  if (!response || !response.ok) return false;
  const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase();
  // Ein SPA-Rewrite liefert HTML zurueck; das ist keine Proxy-Antwort.
  return !contentType.includes('text/html');
};

const getProxyTargetUrl = (externalProxyUrl) => (
  externalProxyUrl.startsWith(OFF_BROWSER_SEARCH_PROXY_URL)
    ? decodeURIComponent(externalProxyUrl.slice(OFF_BROWSER_SEARCH_PROXY_URL.length))
    : externalProxyUrl
);

const fetchThroughBrowserProxy = async (externalProxyUrl) => {
  const targetUrl = getProxyTargetUrl(externalProxyUrl);
  if (sameOriginProxyAvailable !== false) {
    try {
      const response = await fetch(buildOpenFoodFactsSameOriginProxyUrl(targetUrl));
      if (looksLikeProxyResponse(response)) {
        sameOriginProxyAvailable = true;
        return response;
      }
      // 404/HTML: Es gibt keinen eigenen Proxy. Andere Fehler (z. B. 502 von OFF) sagen nichts ueber seine Existenz.
      const contentType = String(response?.headers?.get?.('content-type') || '').toLowerCase();
      if (response?.status === 404 || contentType.includes('text/html')) {
        sameOriginProxyAvailable = false;
      }
    } catch {
      // Netzwerkfehler: einmal extern versuchen, den eigenen Proxy aber nicht abschreiben.
    }
  }
  return fetch(externalProxyUrl);
};

const buildOpenFoodFactsBrowserProxySearchUrl = (query) => (
  buildOpenFoodFactsBrowserProxyUrl(buildOpenFoodFactsBrowserIndexSearchUrl(query))
);

const fetchOpenFoodFactsIndexSearches = (query) => collectOpenFoodFactsSearches(
  getProductSearchQueryVariants(query).map((variantQuery) => fetchOpenFoodFactsIndexSearch(variantQuery))
);

const fetchOpenFoodFactsBrowserIndexSearch = async (query) => parseJson(
  await fetchThroughBrowserProxy(buildOpenFoodFactsBrowserProxySearchUrl(query))
).then((indexData) => ({
  products: Array.isArray(indexData?.hits) ? indexData.hits : [],
}));

const fetchOpenFoodFactsBrowserIndexSearches = (query) => collectOpenFoodFactsSearches(
  getProductSearchQueryVariants(query)
    .slice(0, OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT)
    .map((variantQuery) => fetchOpenFoodFactsBrowserIndexSearch(variantQuery))
);

const fetchOpenFoodFactsBrowserLegacySearch = async (request) => parseJsonOrJsonp(
  await fetchThroughBrowserProxy(buildOpenFoodFactsBrowserProxyUrl(
    buildOpenFoodFactsLegacySearchUrl(
      request.query,
      '',
      request.searchUrl,
      request.extraParams,
      request.sortBy
    )
  ))
);

const fetchOpenFoodFactsBrowserLegacySearches = (query) => collectOpenFoodFactsSearches(
  getOpenFoodFactsLegacySearchRequests(query)
    .map((request) => fetchOpenFoodFactsBrowserLegacySearch(request))
);

const fetchOpenFoodFactsBrowserBrandApiSearch = async (request) => parseJson(
  await fetchThroughBrowserProxy(buildOpenFoodFactsBrowserProxyUrl(buildOpenFoodFactsBrandApiSearchUrl(request)))
);

const fetchOpenFoodFactsBrowserBrandApiSearches = (query) => collectOpenFoodFactsSearches(
  getOpenFoodFactsBrandApiSearchRequests(query, OPEN_FOOD_FACTS_BROWSER_PRODUCT_QUERY_VARIANT_LIMIT)
    .map((request) => fetchOpenFoodFactsBrowserBrandApiSearch(request))
);

const fetchOpenFoodFactsSearchIndexFallback = async (query) => {
  const [legacyPayload, indexPayload, brandApiPayload] = await Promise.all([
    fetchOpenFoodFactsLegacySearches(query),
    fetchOpenFoodFactsIndexSearches(query).catch(() => ({ products: [] })),
    fetchOpenFoodFactsBrandApiSearches(query),
  ]);
  return mergeOpenFoodFactsSearchPayloads([legacyPayload, indexPayload, brandApiPayload]);
};

const fetchOpenFoodFactsLegacyJsonpSearch = ({
  query,
  searchUrl = OFF_LEGACY_SEARCH_URL,
  extraParams = {},
  sortBy = OFF_LEGACY_SEARCH_SORT,
}) => new Promise((resolve, reject) => {
  if (!isWebBrowserRuntime()) {
    fetchOpenFoodFactsLegacySearch({ query, searchUrl, extraParams, sortBy }).then(resolve).catch(reject);
    return;
  }

  const callbackName = `__gymAppOpenFoodFactsSearch${Date.now()}${Math.round(Math.random() * 100000)}`;
  const script = document.createElement('script');
  let timerId;

  const cleanup = () => {
    clearTimeout(timerId);
    delete window[callbackName];
    script.remove();
  };

  window[callbackName] = (data) => {
    cleanup();
    resolve(data || { products: [] });
  };

  script.async = true;
  script.onerror = () => {
    cleanup();
    reject(new Error('open-food-facts-jsonp-fehler'));
  };
  script.src = buildOpenFoodFactsLegacySearchUrl(query, callbackName, searchUrl, extraParams, sortBy);
  timerId = setTimeout(() => {
    cleanup();
    reject(new Error('open-food-facts-jsonp-timeout'));
  }, ONLINE_PRODUCT_SEARCH_TIMEOUT_MS);
  document.head.appendChild(script);
});

const fetchOpenFoodFactsLegacyJsonpSearches = (query) => collectOpenFoodFactsSearches(
  getOpenFoodFactsLegacySearchRequests(query).map((request) => fetchOpenFoodFactsLegacyJsonpSearch(request))
);

const fetchOpenFoodFactsBrowserSearches = async (query) => {
  const [indexPayload, legacyPayload, brandApiPayload] = await Promise.all([
    fetchOpenFoodFactsBrowserIndexSearches(query).catch(() => ({ products: [] })),
    fetchOpenFoodFactsBrowserLegacySearches(query).catch(() => ({ products: [] })),
    fetchOpenFoodFactsBrowserBrandApiSearches(query).catch(() => ({ products: [] })),
  ]);
  return mergeOpenFoodFactsSearchPayloads([indexPayload, legacyPayload, brandApiPayload]);
};

const fetchOpenFoodFactsIndexSearch = async (query) => {
  return parseJson(await fetch(buildOpenFoodFactsIndexSearchUrl(query)))
    .then((indexData) => ({
      products: Array.isArray(indexData?.hits) ? indexData.hits : [],
    }));
};

export const searchFoodsByQuery = async (query) => {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const usdaFoods = await searchUsdaFoundationFoodsByQuery(trimmed);
  const strongLocalMatch = hasStrongLocalFoundationMatch(usdaFoods, trimmed);
  const localResults = rankFoodSearchResults(usdaFoods, trimmed);
  const queryTerms = getQueryTerms(trimmed);
  const normalizedQuery = normalizeSearchText(trimmed);
  const normalizedProductQuery = getProductQueryAlias(trimmed);
  const productAliasTerms = normalizedProductQuery !== normalizedQuery
    ? getQueryTerms(normalizedProductQuery)
    : [];
  const normalizedUsdaQuery = normalizeSearchText(getUsdaQuery(trimmed));
  const queryHasLocalAlias = Boolean(normalizedUsdaQuery && normalizedUsdaQuery !== normalizedQuery);
  const hasSeededProductMatches = getSeededProductCodesForQuery(trimmed).length > 0;
  const queryLooksProductSpecific = queryTerms.length > 1 || productAliasTerms.length > 1 || hasSeededProductMatches;
  const seededProductsCoverQuery = seededProductMatchCoversFullQuery(trimmed);
  const localTopCoversQueryTerms = foodIdentityCoversQueryTerms(localResults[0], queryTerms);
  const localAliasNeedsProductLookup = (
    (hasSeededProductMatches || productAliasTerms.length > 1) &&
    queryHasLocalAlias &&
    !localTopCoversQueryTerms
  );
  const shouldWaitForProductResults = (
    !strongLocalMatch ||
    (queryLooksProductSpecific && hasSeededProductMatches) ||
    localAliasNeedsProductLookup ||
    (queryLooksProductSpecific && (localResults[0]?.searchScore || 0) < PRODUCT_SPECIFIC_MATCH_SCORE)
  );

  if (strongLocalMatch && !shouldWaitForProductResults) {
    return uniqueById(localResults).slice(0, 16);
  }

  const openFoodFactsResult = await Promise.allSettled([
    withTimeout(
      searchOpenFoodFactsByQuery(trimmed),
      shouldWaitForProductResults ? SEARCH_TIMEOUT_MS : LOCAL_FOUNDATION_TIMEOUT_MS
    ),
  ]);

  const openFoodFactsFoods = openFoodFactsResult[0].status === 'fulfilled' ? openFoodFactsResult[0].value : [];
  const strictProductResults = rankFoodSearchResults(openFoodFactsFoods, trimmed);
  const productResults = (
    strictProductResults.length === 0 &&
    queryLooksProductSpecific &&
    (!strongLocalMatch || localAliasNeedsProductLookup)
  )
    ? rankFoodSearchResults(openFoodFactsFoods, trimmed, { allowNearProductMatches: true })
    : strictProductResults;
  const seededProductResults = productResults.filter((food) => (food.tags || []).includes('product-seed'));

  if (localAliasNeedsProductLookup && productResults.length === 0) {
    return uniqueById(localResults.filter((food) => foodIdentityCoversQueryTerms(food, queryTerms))).slice(0, 16);
  }

  if (seededProductResults.length > 0) {
    const seededProductResultsWithFullCoverage = seededProductResults.filter((food) => (
      seededProductsCoverQuery ||
      foodIdentityCoversQueryTerms(food, queryTerms) ||
      (productAliasTerms.length > 1 && foodIdentityCoversQueryTerms(food, productAliasTerms))
    ));
    if (seededProductResultsWithFullCoverage.length > 0) {
      const boostedSeedIds = new Set(seededProductResultsWithFullCoverage.map((food) => food.id));
      const boostedSeededProductResults = seededProductResultsWithFullCoverage.map((food) => ({
        ...food,
        searchScore: Math.max(food.searchScore || 0, PRODUCT_SPECIFIC_MATCH_SCORE + 1000),
      }));
      const seededLocalResultsToKeep = queryLooksProductSpecific
        ? localResults.filter((food) => foodIdentityCoversQueryTerms(food, queryTerms))
        : localResults;
      return uniqueById([
        ...boostedSeededProductResults,
        ...productResults.filter((food) => !boostedSeedIds.has(food.id)),
        ...seededLocalResultsToKeep,
      ]).slice(0, 16);
    }
  }

  const productTopCoversQueryTerms = foodIdentityCoversQueryTerms(productResults[0], queryTerms);
  const productTopCoversProductAliasTerms = foodIdentityCoversQueryTerms(productResults[0], productAliasTerms);
  const productResultIsSpecific = (
    seededProductsCoverQuery ||
    productTopCoversQueryTerms ||
    productTopCoversProductAliasTerms ||
    (productResults[0]?.searchScore || 0) >= PRODUCT_SPECIFIC_MATCH_SCORE
  );
  const productCanOvertakeLocalAlias = (
    !queryHasLocalAlias ||
    hasSeededProductMatches ||
    !localTopCoversQueryTerms
  );
  const productResultShouldLead = (
    queryLooksProductSpecific &&
    productResultIsSpecific &&
    productCanOvertakeLocalAlias &&
    (
      localAliasNeedsProductLookup ||
      seededProductsCoverQuery ||
      !strongLocalMatch ||
      (productResults[0]?.searchScore || 0) > (localResults[0]?.searchScore || 0)
    )
  );

  if (productResultShouldLead) {
    const leadingProductResults = localAliasNeedsProductLookup
      ? productResults.map((food, index) => ({
          ...food,
          searchScore: Math.max(
            food.searchScore || 0,
            (localResults[0]?.searchScore || PRODUCT_SPECIFIC_MATCH_SCORE) + PRODUCT_SPECIFIC_MATCH_SCORE - index
          ),
        }))
      : productResults;
    const productLeadScore = leadingProductResults[0]?.searchScore || 0;
    const localResultsToKeep = localResults.filter((food) => (
      localAliasNeedsProductLookup ||
      (food.searchScore || 0) >= productLeadScore
    ));
    if (localAliasNeedsProductLookup && localResultsToKeep.length > 0) {
      const leadingProductLimit = 8;
      return uniqueById([
        ...leadingProductResults.slice(0, leadingProductLimit),
        ...localResultsToKeep,
        ...leadingProductResults.slice(leadingProductLimit),
      ]).slice(0, 16);
    }
    return uniqueById([
      ...leadingProductResults,
      ...localResultsToKeep,
    ]).slice(0, 16);
  }

  if (strongLocalMatch) {
    return uniqueById(productResultShouldLead
      ? [...productResults, ...localResults]
      : [...localResults, ...productResults]).slice(0, 16);
  }

  return uniqueById([...productResults, ...localResults]).slice(0, 16);
};

export const searchOpenFoodFactsByQuery = async (query) => {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const seededProductsCoverQuery = seededProductMatchCoversFullQuery(trimmed);
  const seededProductsPromise = withTimeout(
    fetchSeededProductResultsByQuery(trimmed),
    PRODUCT_SEED_TIMEOUT_MS
  ).catch(() => []);

  if (isWebBrowserRuntime() && seededProductsCoverQuery) {
    const seededProducts = await seededProductsPromise;
    if (seededProducts.length > 0) {
      return uniqueById(seededProducts);
    }
  }

  const productSearchPromise = (
    isWebBrowserRuntime()
      ? fetchOpenFoodFactsBrowserSearches(trimmed)
      : fetchOpenFoodFactsSearchIndexFallback(trimmed)
  ).catch(() => ({ products: [] }));
  const [data, seededProducts] = await Promise.all([
    withTimeout(productSearchPromise, ONLINE_PRODUCT_SEARCH_TIMEOUT_MS)
      .catch(() => ({ products: [] })),
    seededProductsPromise,
  ]);
  const products = Array.isArray(data?.products) ? data.products : [];

  return uniqueById([
    ...seededProducts,
    ...products.map(normalizeOpenFoodFactsProduct).filter(Boolean),
  ]);
};

const scoreUsdaFood = (food, normalizedQuery, queryTerms) => {
  if (!food?.searchText) return 0;
  const normalizedName = normalizeAliasText(food.name || '').replace(/[^a-z0-9]+/g, ' ').trim();
  const normalizedCategory = normalizeAliasText(food.category || '').replace(/[^a-z0-9]+/g, ' ').trim();
  const normalizedSearchText = normalizeSearchText(food.searchText || '');
  const genericEggQuery = normalizedQuery === 'egg';
  const genericRiceQuery = normalizedQuery === 'rice';
  const genericPastaQuery = normalizedQuery === 'pasta';
  if (genericEggQuery && !/\beggs?\b/.test(normalizedName)) return 0;
  if (
    genericPastaQuery &&
    !/^common-pasta/.test(food.id || '') &&
    !/\b(pasta|spaghetti|macaroni|noodle|noodles)\b/.test(normalizedName)
  ) {
    return 0;
  }
  const phraseCanMatch = normalizedQuery.includes(' ') || normalizedQuery.length >= 4;
  const matchedFoundationTerms = countTokenTermMatches(
    [normalizedName, normalizedSearchText].filter(Boolean).join(' '),
    queryTerms
  );
  const matchedCategoryTerms = countTokenTermMatches(normalizedCategory, queryTerms);
  const hasExactPhraseMatch = normalizedName === normalizedQuery || normalizedSearchText === normalizedQuery;
  const hasSafePhraseMatch = phraseCanMatch && (
    normalizedName.startsWith(normalizedQuery) ||
    normalizedName.includes(normalizedQuery) ||
    normalizedSearchText.startsWith(normalizedQuery) ||
    normalizedSearchText.includes(normalizedQuery)
  );
  if (!hasExactPhraseMatch && !hasSafePhraseMatch && matchedFoundationTerms === 0) return 0;
  if (queryTerms.length > 1 && !hasExactPhraseMatch && !hasSafePhraseMatch && matchedFoundationTerms < queryTerms.length) return 0;

  let score = 0;
  if (normalizedName === normalizedQuery) score += 90;
  if (phraseCanMatch && normalizedName.startsWith(normalizedQuery)) score += 55;
  if (phraseCanMatch && normalizedName.includes(normalizedQuery)) score += 36;
  if (normalizedSearchText === normalizedQuery) score += 35;
  if (phraseCanMatch && normalizedSearchText.startsWith(normalizedQuery)) score += 20;
  if (phraseCanMatch && normalizedSearchText.includes(normalizedQuery)) score += 10;
  queryTerms.forEach((term) => {
    const nameTermMatches = countTokenTermMatches(normalizedName, [term]) > 0;
    const searchTermMatches = countTokenTermMatches(normalizedSearchText, [term]) > 0;
    if (nameTermMatches) score += 16;
    else if (searchTermMatches) score += 6;
    if (countTokenTermMatches(normalizedCategory, [term]) > 0) score += 2;
  });
  if (queryTerms.length > 1 && matchedFoundationTerms >= queryTerms.length) score += 24;
  if (matchedCategoryTerms > 0) score += Math.min(4, matchedCategoryTerms * 2);
  if (genericRiceQuery) {
    if (/^Rice, white, long grain/i.test(food.name || '')) score += 36;
    else if (/^Rice, brown/i.test(food.name || '')) score += 26;
    else if (/^Rice, black|^Rice, red|^Wild rice/i.test(food.name || '')) score -= 18;
    if (/^Flour, rice/i.test(food.name || '')) score -= 40;
  }
  if (genericEggQuery) {
    if (/^Eggs, Grade A, Large, egg whole/i.test(food.name || '')) score += 34;
    else if (/egg white|egg yolk/i.test(food.name || '')) score += 12;
  }
  if (genericPastaQuery) {
    if (/^common-pasta/.test(food.id || '')) score += 70;
    if (/sauce|squash/i.test(food.name || '')) score -= 28;
  }
  if (/flour|juice|restaurant|powder|dried/i.test(food.name || '')) score -= 8;
  if (hasUsableMacros(food)) score += 4;
  if (food.source === 'USDA Foundation') score += 3;
  return score;
};

const scoreFoodResult = (
  food,
  normalizedQuery,
  normalizedAliasQuery,
  normalizedProductQuery,
  queryTerms,
  aliasTerms,
  productAliasTerms,
  index,
  options = {}
) => {
  const isProductResult = isOpenFoodFactsResult(food);
  const name = normalizeAliasText(food.name || '').replace(/[^a-z0-9]+/g, ' ').trim();
  const originalName = normalizeAliasText(food.originalName || '').replace(/[^a-z0-9]+/g, ' ').trim();
  const brand = normalizeAliasText(food.brand || '').replace(/[^a-z0-9]+/g, ' ').trim();
  const productNameText = normalizeSearchText(food.productNameText || '');
  const genericNameText = normalizeSearchText(food.genericNameText || '');
  const searchText = normalizeSearchText(food.searchText || '');
  const combined = [name, originalName, brand].filter(Boolean).join(' ');
  const directProductIdentityText = isProductResult
    ? [
        productNameText,
        brand,
        !productNameText && !genericNameText ? name : '',
      ].filter(Boolean).join(' ')
    : combined;
  const nameVariants = uniqueTerms(name, foldGermanAsciiUmlauts(name));
  const originalNameVariants = uniqueTerms(originalName, foldGermanAsciiUmlauts(originalName));
  const combinedVariants = uniqueTerms(combined, foldGermanAsciiUmlauts(combined));
  const directProductIdentityVariants = uniqueTerms(
    directProductIdentityText,
    foldGermanAsciiUmlauts(directProductIdentityText)
  );
  const searchTextVariants = uniqueTerms(searchText, foldGermanAsciiUmlauts(searchText));
  const productMatchText = [combined, searchText].filter(Boolean).join(' ');
  const productMatchTextVariants = uniqueTerms(productMatchText, foldGermanAsciiUmlauts(productMatchText));
  const queryPhrases = uniqueTerms(normalizedQuery, normalizedAliasQuery, normalizedProductQuery)
    .flatMap(getGermanSearchTextVariants);
  const queryPhraseVariants = uniqueTerms(queryPhrases, queryPhrases.map(foldGermanAsciiUmlauts));
  const matchedNameTerms = countTokenTermMatches(combined, queryTerms);
  const matchedAliasTerms = countTermMatches(searchText, aliasTerms);
  const matchedProductTerms = countTokenTermMatches(productMatchText, queryTerms);
  const matchedIdentityTerms = countTokenTermMatches(directProductIdentityText, queryTerms);
  const matchedProductAliasTerms = countTokenTermMatches(productMatchText, productAliasTerms);
  const matchedIdentityAliasTerms = countTokenTermMatches(directProductIdentityText, productAliasTerms);
  const brandAnchorTerms = getProductBrandAnchorTerms(queryTerms);
  const matchedBrandAnchorTerms = countTokenTermMatches(directProductIdentityText, brandAnchorTerms);
  const nearProductTerms = uniqueTerms(queryTerms, productAliasTerms)
    .filter((term) => !brandAnchorTerms.includes(term));
  const matchedNearProductTerms = countTokenTermMatches(directProductIdentityText, nearProductTerms);
  const productTypeIntentTerms = getProductTypeIntentTerms(uniqueTerms(queryTerms, productAliasTerms));
  const matchedProductTypeIntentTerms = countTokenTermMatches(directProductIdentityText, productTypeIntentTerms);
  const relevanceTerms = uniqueTerms(queryTerms, productAliasTerms);
  const isReadyProteinPuddingQuery = (
    relevanceTerms.includes('protein') &&
    relevanceTerms.includes('pudding') &&
    !relevanceTerms.some((term) => term === 'powder' || term === 'pulver')
  );
  const hasFullLocalAliasCoverage = (
    productAliasTerms.length === 0 &&
    aliasTerms.length > 0 &&
    matchedAliasTerms >= aliasTerms.length
  );
  const exactNameMatch = queryPhraseVariants.some((phrase) => (
    nameVariants.includes(phrase) ||
    originalNameVariants.includes(phrase)
  ));
  const startsNameMatch = queryPhraseVariants.some((phrase) => (
    nameVariants.some((variant) => variant.startsWith(phrase)) ||
    originalNameVariants.some((variant) => variant.startsWith(phrase))
  ));
  const phraseNameMatch = queryPhraseVariants.some((phrase) => (
    combinedVariants.some((variant) => variant.includes(phrase))
  ));
  const directProductIdentityPhraseMatch = queryPhraseVariants.some((phrase) => (
    directProductIdentityVariants.some((variant) => variant.includes(phrase))
  ));
  const requiresProductIdentitySignal = (
    isProductResult &&
    (queryTerms.length > 1 || productAliasTerms.length > 1)
  );
  const hasProductIdentitySignal = (
    !requiresProductIdentitySignal ||
    directProductIdentityPhraseMatch ||
    matchedIdentityTerms >= queryTerms.length ||
    (productAliasTerms.length > 1 && matchedIdentityAliasTerms >= productAliasTerms.length)
  );
  const compactProductMatchTextVariants = getCompactGermanSearchTextVariants(productMatchText);
  const phraseProductTextMatch = queryPhraseVariants.some((phrase) => (
    productMatchTextVariants.some((variant) => variant.includes(phrase)) ||
    getCompactGermanSearchTextVariants(phrase).some((phraseVariant) => (
      phraseVariant.length >= 6 &&
      compactProductMatchTextVariants.some((textVariant) => textVariant.includes(phraseVariant))
    ))
  ));
  const phraseSearchTextMatch = queryPhraseVariants.some((phrase) => (
    searchTextVariants.some((variant) => variant.includes(phrase))
  ));
  const normalizedQueryVariants = getGermanSearchTextVariants(normalizedQuery);
  const exactUserNameMatch = normalizedQueryVariants.some((phrase) => (
    nameVariants.includes(phrase) ||
    originalNameVariants.includes(phrase)
  ));
  const startsUserNameMatch = normalizedQueryVariants.some((phrase) => (
    nameVariants.some((variant) => variant.startsWith(phrase)) ||
    originalNameVariants.some((variant) => variant.startsWith(phrase))
  ));
  const phraseUserNameMatch = normalizedQueryVariants.some((phrase) => (
    phrase.length > 0 &&
    combinedVariants.some((variant) => variant.includes(phrase))
  ));
  const hasTextMatch = (
    exactNameMatch ||
    startsNameMatch ||
    phraseNameMatch ||
    phraseSearchTextMatch ||
    matchedNameTerms > 0 ||
    matchedAliasTerms > 0 ||
    matchedProductAliasTerms > 0
  );
  const aliasedLocalMultiwordMismatch = (
    !isProductResult &&
    normalizedAliasQuery !== normalizedQuery &&
    queryTerms.length > 1 &&
    matchedNameTerms === 0 &&
    !hasFullLocalAliasCoverage &&
    !exactUserNameMatch &&
    !startsUserNameMatch &&
    !phraseUserNameMatch
  );
  const hasStrictProductCoverage = (
    !isProductResult ||
    queryTerms.length === 0 ||
    matchedProductTerms >= queryTerms.length ||
    (productAliasTerms.length > 1 && matchedProductAliasTerms >= productAliasTerms.length) ||
    phraseProductTextMatch
  );
  const hasBrandAnchoredNearProductMatch = (
    options.allowNearProductMatches &&
    isProductResult &&
    queryTerms.length > 2 &&
    brandAnchorTerms.length > 0 &&
    nearProductTerms.length > 0 &&
    matchedBrandAnchorTerms >= brandAnchorTerms.length &&
    matchedNearProductTerms > 0 &&
    (
      productTypeIntentTerms.length === 0 ||
      matchedProductTypeIntentTerms >= productTypeIntentTerms.length
    ) &&
    !hasConflictingProductFlavor(directProductIdentityText, queryTerms, productAliasTerms)
  );
  const hasProductCoverage = hasStrictProductCoverage || hasBrandAnchoredNearProductMatch;

  if (!hasTextMatch) return Number.NEGATIVE_INFINITY;
  if (!hasProductIdentitySignal && !hasBrandAnchoredNearProductMatch) return Number.NEGATIVE_INFINITY;
  if (aliasedLocalMultiwordMismatch) return Number.NEGATIVE_INFINITY;
  if (!hasProductCoverage) return Number.NEGATIVE_INFINITY;

  let score = Math.max(0, 12 - index);

  if (food.barcode) score += 8;
  if (food.sourceLabel === 'Basislebensmittel') score += 8;
  if (exactNameMatch) score += 150;
  if (startsNameMatch) score += 95;
  if (phraseNameMatch) score += 70;
  if (phraseProductTextMatch) score += 38;
  if (phraseSearchTextMatch) score += 34;
  score += matchedNameTerms * 20;
  score += matchedAliasTerms * 10;
  score += matchedProductAliasTerms * 16;
  if (queryTerms.length > 1 && matchedNameTerms >= queryTerms.length) score += 28;
  if (queryTerms.length > 1 && matchedProductTerms >= queryTerms.length) score += 26;
  if (queryTerms.length > 1 && matchedIdentityTerms >= queryTerms.length) score += 180;
  if (productAliasTerms.length > 1 && matchedProductAliasTerms >= productAliasTerms.length) score += 42;
  if (productAliasTerms.length > 1 && matchedIdentityAliasTerms >= productAliasTerms.length) score += 180;
  score += matchedIdentityTerms * 16;
  score += matchedIdentityAliasTerms * 16;
  if (hasBrandAnchoredNearProductMatch) {
    score += 58 + (matchedBrandAnchorTerms * 18) + (matchedNearProductTerms * 14);
    score -= Math.max(0, nearProductTerms.length - matchedNearProductTerms) * 12;
  }
  if (aliasTerms.length > 1 && matchedAliasTerms >= aliasTerms.length) score += 18;
  queryTerms.forEach((term) => {
    if (name.includes(term) || originalName.includes(term)) score += 12;
    if (brand.includes(term)) score += 14;
  });
  score += getGermanMarketScore(food);
  if (hasUsableMacros(food)) score += 4;
  if (Object.keys(food.micros || {}).length > 0) score += 3;
  if (isProductResult && queryTerms.length > 1 && !brand) score -= 70;
  if (isProductResult && isReadyProteinPuddingQuery && (Number(food.p) >= 30 || Number(food.kcal) >= 220)) {
    score -= 220;
  }
  if (/flour|saft|juice|restaurant|powder|dried/i.test(food.originalName || food.name || '')) score -= 10;
  if (!hasUsableMacros(food)) score -= 18;
  return score;
};

export const rankFoodSearchResults = (foods = [], query = '', options = {}) => {
  const normalizedQuery = normalizeSearchText(query);
  const normalizedAliasQuery = normalizeSearchText(getUsdaQuery(query));
  const normalizedProductQuery = getProductQueryAlias(query);
  const queryTerms = getQueryTerms(query);
  const aliasTerms = getQueryTerms(getUsdaQuery(query));
  const productAliasTerms = normalizedProductQuery !== normalizedQuery
    ? getQueryTerms(normalizedProductQuery)
    : [];

  return foods
    .map((food, index) => ({
      food,
      score: scoreFoodResult(
        food,
        normalizedQuery,
        normalizedAliasQuery,
        normalizedProductQuery,
        queryTerms,
        aliasTerms,
        productAliasTerms,
        index,
        options
      ),
    }))
    .filter((entry) => Number.isFinite(entry.score) && entry.score > 0)
    .sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name))
    .map((entry) => ({ ...entry.food, searchScore: Math.round(entry.score) }));
};

export const searchUsdaFoundationFoodsByQuery = async (query) => {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const normalizedQuery = normalizeSearchText(getUsdaQuery(trimmed));
  const queryTerms = normalizedQuery.split(' ').filter((term) => term.length > 1);
  if (!normalizedQuery) return [];

  const commonFoods = getCommonFoundationFoodMatches(trimmed)
    .map((food) => ({ food, score: scoreUsdaFood(food, normalizedQuery, queryTerms) + 80 }))
    .filter((entry) => entry.score > 0);

  return [
    ...commonFoods,
    ...(usdaFoundationData.foods || [])
    .map((food) => ({ food, score: scoreUsdaFood(food, normalizedQuery, queryTerms) }))
    .filter((entry) => entry.score > 0),
  ]
    .sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name))
    .slice(0, 10)
    .map((entry) => applyQuerySpecificUsdaDisplay(normalizeUsdaFood(entry.food), trimmed));
};

export const isBarcodeQuery = (value = '') => normalizeBarcode(value).length >= 8;
export const cleanBarcode = normalizeBarcode;
