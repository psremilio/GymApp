const GLOSSARY_ENTRIES = {
  compound: {
    id: 'compound',
    label: 'Verbundübung',
    short: 'Eine Übung, bei der mehrere Gelenke und Muskelgruppen gleichzeitig arbeiten.',
    body: 'Verbundübungen sind meist die großen Basisübungen, zum Beispiel Bankdrücken, Kniebeugen, Rudern oder Klimmzüge. Sie sind effizient, weil du mit einer Übung mehrere Bereiche trainierst.',
    example: 'Bankdrücken trainiert nicht nur Brust, sondern auch Schulter und Trizeps.',
  },
  isolation: {
    id: 'isolation',
    label: 'Isolation',
    short: 'Eine Übung, die möglichst gezielt einen Muskelbereich trifft.',
    body: 'Isolationsübungen sind gut, wenn du einen bestimmten Muskel sauber spürst oder nach einer Grundübung extra reizen willst. Das Gewicht ist oft weniger wichtig als Kontrolle und Spannung.',
    example: 'Seitheben fokussiert vor allem die seitliche Schulter.',
  },
  reps: {
    id: 'reps',
    label: 'Wiederholungen',
    short: 'Wie oft du eine Bewegung in einem Satz machst.',
    body: 'Wenn du 10 Wiederholungen Bankdrücken machst, bewegst du die Hantel zehnmal runter und wieder hoch, bevor du Pause machst.',
    example: '3 Sätze x 10 Wiederholungen bedeutet: dreimal je zehn saubere Bewegungen.',
  },
  seconds: {
    id: 'seconds',
    label: 'Sekunden',
    short: 'Zeit statt Wiederholungen, meistens bei Halteübungen.',
    body: 'Bei Planks, Side Planks oder Carries zählt oft die gehaltene Zeit. Wichtig ist, dass die Position sauber bleibt.',
    example: 'Plank: 45 Sekunden halten, dann Pause.',
  },
  sets: {
    id: 'sets',
    label: 'Satz',
    short: 'Eine Gruppe von Wiederholungen oder eine gehaltene Zeit.',
    body: 'Ein Satz ist ein Durchgang einer Übung. Danach machst du kurz Pause und startest den nächsten Satz.',
    example: '3 Sätze Kniebeugen heißt: drei Durchgänge Kniebeugen.',
  },
  volume: {
    id: 'volume',
    label: 'Volumen',
    short: 'Wie viel Arbeit du für einen Muskel gemacht hast.',
    body: 'Volumen wird in der App vor allem über Sätze, Wiederholungen und Gewicht eingeschätzt. Es hilft zu sehen, welche Muskelgruppen viel oder wenig Belastung bekommen haben.',
    example: 'Mehr Sätze für Brust bedeuten meist mehr Brust-Volumen.',
  },
  barbell: {
    id: 'barbell',
    label: 'Langhantel',
    short: 'Eine lange Hantelstange, oft für schwere Grundübungen.',
    body: 'Mit der Langhantel kannst du stabil und oft schwer trainieren. Sie verlangt aber auch saubere Technik und Kontrolle.',
    example: 'Bankdrücken, Kniebeugen und Kreuzheben nutzen oft eine Langhantel.',
  },
  dumbbell: {
    id: 'dumbbell',
    label: 'Kurzhantel',
    short: 'Eine einzelne Hantel pro Hand.',
    body: 'Kurzhanteln erlauben mehr Bewegungsfreiheit und helfen, linke und rechte Seite separat zu kontrollieren.',
    example: 'Schrägbank-Kurzhantel-Drücken trainiert beide Seiten getrennt.',
  },
  cable: {
    id: 'cable',
    label: 'Kabelzug',
    short: 'Ein Gerät mit Seilzug, das konstanten Widerstand bietet.',
    body: 'Der Kabelzug hält die Spannung oft über die ganze Bewegung. Das ist praktisch für Flys, Pushdowns, Rows und viele Rumpf-Übungen.',
    example: 'Cable Flys halten Spannung auf der Brust.',
  },
  machine: {
    id: 'machine',
    label: 'Maschine',
    short: 'Ein geführtes Gerät mit fester Bewegungsbahn.',
    body: 'Maschinen sind oft leichter zu kontrollieren und können für Anfänger oder späte Sätze sicherer sein. Trotzdem muss die Einstellung zum Körper passen.',
    example: 'Beinpresse oder Chest Press sind typische Maschinenübungen.',
  },
  bodyweight: {
    id: 'bodyweight',
    label: 'Körpergewicht',
    short: 'Du trainierst mit deinem eigenen Körper als Widerstand.',
    body: 'Körpergewichtsübungen brauchen wenig Equipment und sind gut für Basisstärke, Kontrolle und Training unterwegs.',
    example: 'Liegestütze, Dips, Planks und Klimmzüge.',
  },
  band: {
    id: 'band',
    label: 'Band',
    short: 'Ein Widerstandsband, das Zug erzeugt.',
    body: 'Bänder sind leicht, flexibel und gut für Aufwärmen, Reha-nahe Arbeit oder kleinere Muskelgruppen. Der Widerstand wird meist stärker, je weiter das Band gedehnt wird.',
    example: 'Neck Flexion mit Band oder Banded Tibialis Raise.',
  },
  latissimus: {
    id: 'latissimus',
    label: 'Latissimus',
    short: 'Der breite Rückenmuskel an der Seite des Rückens.',
    body: 'Der Latissimus hilft beim Ziehen der Arme nach unten oder nach hinten. Er ist wichtig für einen breiteren Rücken.',
    example: 'Latzug und Klimmzüge treffen den Latissimus stark.',
  },
  brachialis: {
    id: 'brachialis',
    label: 'Brachialis',
    short: 'Ein Armmuskel unter dem Bizeps.',
    body: 'Der Brachialis hilft beim Beugen des Ellenbogens. Wenn er stärker wird, wirkt der Oberarm oft voller.',
    example: 'Hammer Curls treffen den Brachialis gut.',
  },
  adductors: {
    id: 'adductors',
    label: 'Adduktoren',
    short: 'Muskeln an der Innenseite der Oberschenkel.',
    body: 'Adduktoren ziehen das Bein nach innen und stabilisieren Hüfte und Knie. Sie sind bei Beintraining und seitlichen Bewegungen wichtig.',
    example: 'Adduktoren-Maschine und Cossack Squats trainieren sie direkt.',
  },
  hamstrings: {
    id: 'hamstrings',
    label: 'Hamstrings',
    short: 'Die Rückseite des Oberschenkels.',
    body: 'Hamstrings beugen das Knie und helfen bei Hüftstreckung. Sie sind wichtig für Kreuzheben, Laufen und stabile Knie.',
    example: 'Romanian Deadlift und Beinbeuger treffen die Hamstrings.',
  },
  glutes: {
    id: 'glutes',
    label: 'Gluteus',
    short: 'Die Gesäßmuskulatur.',
    body: 'Der Gluteus streckt die Hüfte und stabilisiert Becken und Knie. Er ist bei Kniebeugen, Ausfallschritten und Hip Thrusts wichtig.',
    example: 'Hip Thrust fokussiert den Gluteus stark.',
  },
  tibialis: {
    id: 'tibialis',
    label: 'Tibialis',
    short: 'Der Schienbeinmuskel vorne am Unterschenkel.',
    body: 'Der Tibialis zieht die Zehen nach oben und hilft bei Sprunggelenkskontrolle. Er kann für Knie- und Laufstabilität nützlich sein.',
    example: 'Tibialis Raise trainiert ihn direkt.',
  },
  traps: {
    id: 'traps',
    label: 'Trapez',
    short: 'Der obere Rücken-/Nackenmuskel.',
    body: 'Der Trapez bewegt und stabilisiert die Schulterblätter. Der obere Anteil arbeitet stark bei Shrugs.',
    example: 'Barbell Shrugs treffen den oberen Trapez.',
  },
  incline: {
    id: 'incline',
    label: 'Incline',
    short: 'Schrägbank oder aufwärts geneigter Winkel.',
    body: 'Incline bedeutet, dass die Bank oder Bewegung geneigt ist. Bei Brustübungen verschiebt das den Fokus oft mehr auf die obere Brust.',
    example: 'Incline Bench Press = Schrägbankdrücken.',
  },
  decline: {
    id: 'decline',
    label: 'Decline',
    short: 'Negativbank oder abwärts geneigter Winkel.',
    body: 'Decline bedeutet, dass der Oberkörper tiefer liegt oder die Bewegung nach unten geneigt ist. Bei Brustübungen liegt der Fokus oft mehr auf der unteren Brust.',
    example: 'Decline Press = Bankdrücken auf der Negativbank.',
  },
  row: {
    id: 'row',
    label: 'Row',
    short: 'Rudern: ein Zug nach hinten zum Körper.',
    body: 'Rows trainieren vor allem Rückenbereiche. Meist ziehst du einen Griff, eine Hantel oder Stange Richtung Bauch oder Brust.',
    example: 'Seated Cable Row = sitzendes Kabelrudern.',
  },
  pulldown: {
    id: 'pulldown',
    label: 'Pulldown',
    short: 'Ein Zug von oben nach unten.',
    body: 'Pulldowns trainieren meist den Latissimus und oberen Rücken. Du ziehst eine Stange oder einen Griff von oben Richtung Brust oder Hüfte.',
    example: 'Lat Pulldown = Latzug.',
  },
  fly: {
    id: 'fly',
    label: 'Fly',
    short: 'Eine Bogenbewegung mit fast gestreckten Armen.',
    body: 'Flys isolieren meistens Brust oder hintere Schulter. Das Gewicht ist weniger wichtig als kontrollierte Spannung.',
    example: 'Cable Flys trainieren die Brust in einer Bogenbewegung.',
  },
  curl: {
    id: 'curl',
    label: 'Curl',
    short: 'Eine Beugebewegung, meistens für Bizeps oder Unterarm.',
    body: 'Bei Curls beugst du den Ellenbogen oder das Handgelenk gegen Widerstand. Saubere Kontrolle ist wichtiger als Schwung.',
    example: 'Hammer Curl trainiert Brachialis und Unterarm mit.',
  },
  press: {
    id: 'press',
    label: 'Press',
    short: 'Drücken gegen Widerstand.',
    body: 'Press-Übungen sind Druckbewegungen. Je nach Winkel treffen sie Brust, Schulter oder Trizeps unterschiedlich stark.',
    example: 'Bench Press = Bankdrücken.',
  },
};

const SUBMUSCLE_TERM_MAP = {
  lats: 'latissimus',
  brachialis: 'brachialis',
  adductors: 'adductors',
  hamstrings: 'hamstrings',
  glutes: 'glutes',
  tibialis: 'tibialis',
  traps: 'traps',
};

const NAME_TERM_MATCHERS = [
  { id: 'incline', pattern: /\bincline\b/i },
  { id: 'decline', pattern: /\bdecline\b/i },
  { id: 'row', pattern: /\b(row|rudern)\b/i },
  { id: 'pulldown', pattern: /\bpulldown\b|\blatzug\b/i },
  { id: 'fly', pattern: /\bfly/i },
  { id: 'curl', pattern: /\bcurl/i },
  { id: 'press', pattern: /\bpress\b|druecken|drücken/i },
];

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

export const getGlossaryEntry = (id) => GLOSSARY_ENTRIES[id] || null;

export const getExerciseGlossaryEntries = (exercise) => {
  if (!exercise) return [];

  const ids = [
    exercise.type,
    exercise.trackingMode === 'time' ? 'seconds' : 'reps',
    'sets',
    exercise.equipment,
    SUBMUSCLE_TERM_MAP[exercise.subMuscleId],
    ...NAME_TERM_MATCHERS
      .filter((entry) => entry.pattern.test(`${exercise.name} ${(exercise.aliases || []).join(' ')}`))
      .map((entry) => entry.id),
  ];

  return unique(ids)
    .map((id) => GLOSSARY_ENTRIES[id])
    .filter(Boolean)
    .slice(0, 8);
};

export default GLOSSARY_ENTRIES;
