export const NUTRITION_TERMS = [
  {
    id: 'calories',
    label: 'Kalorien',
    short: 'Energie, die dein Körper aus Lebensmitteln bekommt.',
    body: 'Kalorien zeigen grob, wie viel Energie du über den Tag aufnimmst. In der App sind sie der Rahmen für dein Ziel, während die Makros erklären, woraus diese Energie kommt.',
    example: 'Wenn dir noch 400 kcal bis zum Tagesziel fehlen, passt noch eine kleinere Mahlzeit oder ein Snack.',
  },
  {
    id: 'macros',
    label: 'Makros',
    short: 'Die drei großen Nährwerte: Protein, Kohlenhydrate und Fett.',
    body: 'Makros helfen dir, Essen praktischer einzuordnen. Sie sind wichtiger für den Alltag als sehr viele Detailwerte, weil sie Sättigung, Energie und Regeneration direkt beeinflussen.',
    example: 'Ein Essen kann wenig Kalorien haben, aber trotzdem kaum Protein liefern. Dann hilft ein Blick auf die Makros.',
  },
  {
    id: 'search-ranking',
    label: 'Suchlogik',
    short: 'Produkte, eigene Lebensmittel und Basiswerte werden nach Textnähe sortiert.',
    body: 'Die Suche sortiert Barcode, eigene Lebensmittel und klare Produkt-, Namens- oder Markentreffer nach oben. Nährwerte zählen nur noch als Zusatz, wenn der Text wirklich passt.',
    example: 'Bei Milka soll ein Milka-Produkt vor generischen Basiswerten stehen; bei Haferflocken bleibt der lokale Basiswert vor schwachen Produktvorschlägen.',
  },
  {
    id: 'protein',
    label: 'Protein',
    short: 'Hilft beim Aufbau und Erhalt von Muskeln.',
    body: 'Protein wird oft auch Eiweiß genannt. Es unterstützt Muskeln, Sättigung und Regeneration, besonders wenn du regelmäßig trainierst.',
    example: 'Skyr, Eier, Hülsenfrüchte, Fisch oder Hähnchen erhöhen den Proteinwert einer Mahlzeit.',
  },
  {
    id: 'carbs',
    label: 'Kohlenhydrate',
    short: 'Schnell nutzbare Energie für Training und Alltag.',
    body: 'Kohlenhydrate sind nicht automatisch schlecht. Sie füllen Energiespeicher und können vor oder nach dem Training besonders praktisch sein.',
    example: 'Haferflocken, Reis, Kartoffeln oder Obst liefern Kohlenhydrate für Leistung und Alltag.',
  },
  {
    id: 'fat',
    label: 'Fett',
    short: 'Ein Makro für Energie, Hormone und Sättigung.',
    body: 'Fett liefert pro Gramm mehr Kalorien als Protein oder Kohlenhydrate. Deshalb lohnt sich ein Blick auf die Menge, ohne Fett grundsätzlich zu vermeiden.',
    example: 'Nüsse, Öl, Avocado oder Käse können schnell viele Kalorien liefern, auch wenn die Portion klein wirkt.',
  },
  {
    id: 'micros',
    label: 'Mikros',
    short: 'Kleine Werte, die trotzdem wichtig sind.',
    body: 'Mikros sind Vitamine und Mineralstoffe. Die App zeigt sie als Nebencheck, damit der Nutrition-Screen nicht von Details überladen wird.',
    example: 'Magnesium, Zink und Salz sind Detailwerte, die du bei Bedarf prüfen kannst.',
  },
  {
    id: 'salt',
    label: 'Salz',
    short: 'Ein Mineralwert, der vor allem bei Produkten schnell steigt.',
    body: 'Salz ist in vielen fertigen Produkten, Snacks und Saucen enthalten. Der Wert ist ein Hinweis, ob ein Produkt im Tagesverlauf stark ins Gewicht fällt.',
    example: 'Wenn Fertiggerichte und salzige Snacks zusammenkommen, steigt der Salzwert oft schneller als erwartet.',
  },
];

export const getNutritionTermById = (termId) => (
  NUTRITION_TERMS.find((term) => term.id === termId) || null
);
