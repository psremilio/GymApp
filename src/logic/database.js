// Erweiterte Übungsdatenbank mit detaillierten Informationen
export const EXERCISE_DB = [
  // Brust
  { id: 'ex1', name: 'Bankdrücken (LH)', muscle: 'Brust', secondaryMuscles: ['Trizeps', 'Schulter'], type: 'compound', difficulty: 'mittel', equipment: 'Langhantel', description: 'Klassische Übung für die gesamte Brustmuskulatur' },
  { id: 'ex2', name: 'Schrägbank (KH)', muscle: 'Brust', secondaryMuscles: ['Schulter'], type: 'compound', difficulty: 'mittel', equipment: 'Kurzhanteln', description: 'Fokus auf obere Brustmuskulatur' },
  { id: 'ex3', name: 'Cable Flys', muscle: 'Brust', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Kabelzug', description: 'Isolation für Brustdehnung' },
  { id: 'ex11', name: 'Dips', muscle: 'Brust', secondaryMuscles: ['Trizeps', 'Schulter'], type: 'compound', difficulty: 'schwer', equipment: 'Dip-Stange', description: 'Schwere Körpergewichtsübung' },
  { id: 'ex15', name: 'Liegestütze', muscle: 'Brust', secondaryMuscles: ['Trizeps', 'Core'], type: 'compound', difficulty: 'leicht', equipment: 'Körpergewicht', description: 'Grundübung ohne Geräte' },
  { id: 'ex16', name: 'Butterfly Maschine', muscle: 'Brust', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Maschine', description: 'Geführte Isolationsübung' },

  // Schulter
  { id: 'ex4', name: 'Military Press', muscle: 'Schulter', secondaryMuscles: ['Trizeps'], type: 'compound', difficulty: 'schwer', equipment: 'Langhantel', description: 'Hauptübung für vordere Schulter' },
  { id: 'ex5', name: 'Seitheben', muscle: 'Schulter', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Kurzhanteln', description: 'Isolation für seitliche Schulter' },
  { id: 'ex13', name: 'Face Pulls', muscle: 'Schulter', secondaryMuscles: ['Rücken'], type: 'isolation', difficulty: 'leicht', equipment: 'Kabelzug', description: 'Hintere Schulter und Haltung' },
  { id: 'ex17', name: 'Arnold Press', muscle: 'Schulter', secondaryMuscles: ['Trizeps'], type: 'compound', difficulty: 'mittel', equipment: 'Kurzhanteln', description: 'Rotation für volle Schulteraktivierung' },
  { id: 'ex18', name: 'Frontheben', muscle: 'Schulter', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Kurzhanteln', description: 'Vordere Schulter isoliert' },

  // Beine
  { id: 'ex6', name: 'Kniebeugen', muscle: 'Beine', secondaryMuscles: ['Core', 'Rücken'], type: 'compound', difficulty: 'schwer', equipment: 'Langhantel', description: 'König aller Übungen' },
  { id: 'ex12', name: 'Beinpresse', muscle: 'Beine', secondaryMuscles: [], type: 'compound', difficulty: 'mittel', equipment: 'Maschine', description: 'Sichere Alternative zur Kniebeuge' },
  { id: 'ex19', name: 'Romanian Deadlift', muscle: 'Beine', secondaryMuscles: ['Rücken'], type: 'compound', difficulty: 'mittel', equipment: 'Langhantel', description: 'Fokus auf hintere Oberschenkel' },
  { id: 'ex20', name: 'Beinstrecker', muscle: 'Beine', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Maschine', description: 'Quadrizeps Isolation' },
  { id: 'ex21', name: 'Beinbeuger', muscle: 'Beine', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Maschine', description: 'Beinbizeps Isolation' },
  { id: 'ex22', name: 'Wadenheben', muscle: 'Beine', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Maschine', description: 'Wadenmuskulatur' },
  { id: 'ex23', name: 'Ausfallschritte', muscle: 'Beine', secondaryMuscles: ['Core'], type: 'compound', difficulty: 'mittel', equipment: 'Kurzhanteln', description: 'Unilaterale Beinübung' },

  // Rücken
  { id: 'ex7', name: 'Kreuzheben', muscle: 'Rücken', secondaryMuscles: ['Beine', 'Core'], type: 'compound', difficulty: 'schwer', equipment: 'Langhantel', description: 'Volle Körperkraft' },
  { id: 'ex8', name: 'Latzug', muscle: 'Rücken', secondaryMuscles: ['Bizeps'], type: 'compound', difficulty: 'mittel', equipment: 'Kabelzug', description: 'V-Form Rücken' },
  { id: 'ex24', name: 'Klimmzüge', muscle: 'Rücken', secondaryMuscles: ['Bizeps'], type: 'compound', difficulty: 'schwer', equipment: 'Klimmzugstange', description: 'Schwere Körpergewichtsübung' },
  { id: 'ex25', name: 'Rudern (LH)', muscle: 'Rücken', secondaryMuscles: ['Bizeps'], type: 'compound', difficulty: 'mittel', equipment: 'Langhantel', description: 'Rückendicke aufbauen' },
  { id: 'ex26', name: 'Kabelrudern', muscle: 'Rücken', secondaryMuscles: ['Bizeps'], type: 'compound', difficulty: 'leicht', equipment: 'Kabelzug', description: 'Geführtes Rudern' },
  { id: 'ex27', name: 'T-Bar Row', muscle: 'Rücken', secondaryMuscles: ['Bizeps'], type: 'compound', difficulty: 'mittel', equipment: 'T-Bar', description: 'Schwere Reihenbewegung' },

  // Arme - Bizeps
  { id: 'ex10', name: 'Hammer Curls', muscle: 'Bizeps', secondaryMuscles: ['Unterarm'], type: 'isolation', difficulty: 'leicht', equipment: 'Kurzhanteln', description: 'Neutraler Griff Curls' },
  { id: 'ex14', name: 'Langhantel Curls', muscle: 'Bizeps', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Langhantel', description: 'Klassische Bizeps-Übung' },
  { id: 'ex28', name: 'Preacher Curls', muscle: 'Bizeps', secondaryMuscles: [], type: 'isolation', difficulty: 'mittel', equipment: 'Scott-Bank', description: 'Strenge Isolation' },
  { id: 'ex29', name: 'Kabel-Curls', muscle: 'Bizeps', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Kabelzug', description: 'Konstante Spannung' },

  // Arme - Trizeps
  { id: 'ex9', name: 'Trizepsdrücken', muscle: 'Trizeps', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Kabelzug', description: 'Trizeps am Kabel' },
  { id: 'ex30', name: 'French Press', muscle: 'Trizeps', secondaryMuscles: [], type: 'isolation', difficulty: 'mittel', equipment: 'Langhantel', description: 'Überkopf Trizeps' },
  { id: 'ex31', name: 'Enge Liegestütze', muscle: 'Trizeps', secondaryMuscles: ['Brust'], type: 'compound', difficulty: 'mittel', equipment: 'Körpergewicht', description: 'Körpergewicht Trizeps' },
  { id: 'ex32', name: 'Kickbacks', muscle: 'Trizeps', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Kurzhanteln', description: 'Rückwärts Trizeps Extension' },

  // Core
  { id: 'ex33', name: 'Plank', muscle: 'Core', secondaryMuscles: ['Schulter'], type: 'isolation', difficulty: 'mittel', equipment: 'Körpergewicht', description: 'Statische Rumpfstabilität' },
  { id: 'ex34', name: 'Crunches', muscle: 'Core', secondaryMuscles: [], type: 'isolation', difficulty: 'leicht', equipment: 'Körpergewicht', description: 'Obere Bauchmuskeln' },
  { id: 'ex35', name: 'Beinheben', muscle: 'Core', secondaryMuscles: [], type: 'isolation', difficulty: 'mittel', equipment: 'Klimmzugstange', description: 'Untere Bauchmuskeln' },
  { id: 'ex36', name: 'Russian Twist', muscle: 'Core', secondaryMuscles: [], type: 'isolation', difficulty: 'mittel', equipment: 'Gewicht', description: 'Seitliche Bauchmuskulatur' },
  { id: 'ex37', name: 'Ab Wheel Rollout', muscle: 'Core', secondaryMuscles: ['Schulter'], type: 'compound', difficulty: 'schwer', equipment: 'Ab Wheel', description: 'Fortgeschrittene Core-Übung' },
];

// Mapping von alten "Arme" zu Bizeps/Trizeps für Kompatibilität
export const MUSCLE_GROUPS = {
  'Brust': { color: '#FF6B6B', label: 'Brust' },
  'Rücken': { color: '#4ECDC4', label: 'Rücken' },
  'Schulter': { color: '#45B7D1', label: 'Schulter' },
  'Bizeps': { color: '#96CEB4', label: 'Bizeps' },
  'Trizeps': { color: '#FFEAA7', label: 'Trizeps' },
  'Beine': { color: '#DDA0DD', label: 'Beine' },
  'Core': { color: '#98D8C8', label: 'Core/Bauch' },
};

// Erweiterte Lebensmittel-Datenbank mit mehr Mikronährstoffen
export const FOOD_DB_EXTENDED = [
  { id: 'f1', name: 'Hähnchen (100g)', kcal: 165, p: 31, c: 0, f: 3.6, micros: { zn: 1, mg: 25, fe: 1, vitB12: 0.3 }, tags: ['protein', 'dinner'] },
  { id: 'f2', name: 'Reis (200g)', kcal: 260, p: 5, c: 56, f: 0.5, micros: { mg: 30, fe: 0.4 }, tags: ['carbs', 'lunch'] },
  { id: 'f3', name: 'Ei (Stk)', kcal: 70, p: 6, c: 0.6, f: 5, micros: { zn: 0.6, vitD: 1, vitB12: 0.6 }, tags: ['fat', 'breakfast'] },
  { id: 'f4', name: 'Whey Shake', kcal: 110, p: 24, c: 2, f: 1, micros: { ca: 100, vitB12: 0.5 }, tags: ['protein', 'snack'] },
  { id: 'f5', name: 'Haferflocken (50g)', kcal: 180, p: 7, c: 30, f: 3.5, micros: { mg: 60, zn: 1.5, fe: 2 }, tags: ['carbs', 'breakfast'] },
  { id: 'f6', name: 'Magerquark (250g)', kcal: 170, p: 30, c: 10, f: 1, micros: { ca: 250, vitB12: 0.8 }, tags: ['protein', 'dinner'] },
  { id: 'f7', name: 'Lachs (150g)', kcal: 280, p: 30, c: 0, f: 18, micros: { omega3: 3.5, vitD: 12, vitB12: 4 }, tags: ['protein', 'fat', 'dinner'] },
  { id: 'f8', name: 'Banane', kcal: 95, p: 1.2, c: 22, f: 0.3, micros: { mg: 32, vitC: 10 }, tags: ['carbs', 'snack'] },
  { id: 'f9', name: 'Spinat (100g)', kcal: 23, p: 2.9, c: 1.4, f: 0.4, micros: { fe: 2.7, mg: 79, ca: 99, vitC: 28 }, tags: ['vegetable'] },
  { id: 'f10', name: 'Mandeln (30g)', kcal: 180, p: 6, c: 2, f: 16, micros: { mg: 80, vitE: 7.3, ca: 75 }, tags: ['fat', 'snack'] },
  { id: 'f11', name: 'Avocado (1/2)', kcal: 160, p: 2, c: 8, f: 15, micros: { mg: 30, vitC: 10, vitE: 2 }, tags: ['fat', 'snack'] },
  { id: 'f12', name: 'Brokkoli (150g)', kcal: 51, p: 4.2, c: 6.5, f: 0.5, micros: { vitC: 135, ca: 72, fe: 1.1 }, tags: ['vegetable'] },
  { id: 'f13', name: 'Süßkartoffel (200g)', kcal: 180, p: 3.5, c: 41, f: 0.1, micros: { mg: 50, vitC: 5, vitA: 960 }, tags: ['carbs'] },
  { id: 'f14', name: 'Griechischer Joghurt (200g)', kcal: 130, p: 20, c: 8, f: 0.7, micros: { ca: 200, vitB12: 1.2 }, tags: ['protein', 'snack'] },
  { id: 'f15', name: 'Thunfisch Dose (150g)', kcal: 165, p: 36, c: 0, f: 1, micros: { omega3: 0.5, vitD: 3, vitB12: 4 }, tags: ['protein'] },
  { id: 'f16', name: 'Kidneybohnen (150g)', kcal: 200, p: 13, c: 30, f: 1, micros: { fe: 4, mg: 60, zn: 1.5 }, tags: ['protein', 'carbs'] },
  { id: 'f17', name: 'Vollkornbrot (2 Scheiben)', kcal: 160, p: 8, c: 28, f: 2, micros: { fe: 2, mg: 40, zn: 1 }, tags: ['carbs', 'breakfast'] },
  { id: 'f18', name: 'Käse (30g)', kcal: 120, p: 7.5, c: 0.5, f: 10, micros: { ca: 200, vitB12: 0.5, zn: 1 }, tags: ['fat', 'protein'] },
  { id: 'f19', name: 'Orange', kcal: 60, p: 1.2, c: 12, f: 0.2, micros: { vitC: 70, ca: 50 }, tags: ['carbs', 'snack'] },
  { id: 'f20', name: 'Rindfleisch (150g)', kcal: 250, p: 38, c: 0, f: 10, micros: { fe: 4, zn: 6, vitB12: 4 }, tags: ['protein', 'dinner'] },
];

// Mikronährstoff-Referenzwerte (empfohlene Tagesdosis)
export const MICRO_RDA = {
  zn: { name: 'Zink', unit: 'mg', rda: 15, description: 'Wichtig für Immunsystem und Wundheilung' },
  mg: { name: 'Magnesium', unit: 'mg', rda: 400, description: 'Wichtig für Muskelfunktion und Energie' },
  ca: { name: 'Calcium', unit: 'mg', rda: 1000, description: 'Wichtig für Knochen und Zähne' },
  fe: { name: 'Eisen', unit: 'mg', rda: 15, description: 'Wichtig für Sauerstofftransport' },
  vitD: { name: 'Vitamin D', unit: 'µg', rda: 20, description: 'Wichtig für Knochen und Immunsystem' },
  vitC: { name: 'Vitamin C', unit: 'mg', rda: 100, description: 'Antioxidans, wichtig für Immunsystem' },
  vitB12: { name: 'Vitamin B12', unit: 'µg', rda: 4, description: 'Wichtig für Nerven und Blutbildung' },
  omega3: { name: 'Omega-3', unit: 'g', rda: 2, description: 'Wichtig für Herz und Gehirn' },
};

// Barcode Datenbank
export const BARCODE_DB = {
  '40000001': { id: 'f1', name: 'Hähnchen (100g)', kcal: 165, p: 31, c: 0, f: 3.6, micros: { zn: 1, mg: 25 }, tags: ['protein', 'dinner'] },
  '40000002': { id: 'f4', name: 'Whey Shake', kcal: 110, p: 24, c: 2, f: 1, micros: { ca: 100 }, tags: ['protein', 'snack'] },
  '40000003': { id: 'f7', name: 'Lachs (150g)', kcal: 280, p: 30, c: 0, f: 18, micros: { omega3: 3.5, vitD: 12, vitB12: 4 }, tags: ['protein', 'fat', 'dinner'] },
};

// Vordefinierte Workout-Vorlagen
export const WORKOUT_TEMPLATES = [
  {
    id: 'w1',
    name: 'Push Day',
    description: 'Brust, Schulter, Trizeps',
    exercises: ['ex1', 'ex2', 'ex4', 'ex5', 'ex9', 'ex30'],
    estimatedTime: 60,
    difficulty: 'mittel',
  },
  {
    id: 'w2',
    name: 'Pull Day',
    description: 'Rücken, Bizeps',
    exercises: ['ex7', 'ex8', 'ex25', 'ex10', 'ex14'],
    estimatedTime: 55,
    difficulty: 'mittel',
  },
  {
    id: 'w3',
    name: 'Leg Day',
    description: 'Komplettes Beintraining',
    exercises: ['ex6', 'ex12', 'ex19', 'ex20', 'ex21', 'ex22'],
    estimatedTime: 65,
    difficulty: 'schwer',
  },
  {
    id: 'w4',
    name: 'Upper Body',
    description: 'Kompletter Oberkörper',
    exercises: ['ex1', 'ex4', 'ex8', 'ex10', 'ex9'],
    estimatedTime: 50,
    difficulty: 'mittel',
  },
  {
    id: 'w5',
    name: 'Full Body',
    description: 'Ganzkörpertraining',
    exercises: ['ex6', 'ex1', 'ex8', 'ex4', 'ex33'],
    estimatedTime: 70,
    difficulty: 'schwer',
  },
  {
    id: 'w6',
    name: 'Core Blast',
    description: 'Intensives Bauchtraining',
    exercises: ['ex33', 'ex34', 'ex35', 'ex36', 'ex37'],
    estimatedTime: 30,
    difficulty: 'mittel',
  },
];
