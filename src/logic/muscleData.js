// Erweiterte Muskel-Datenbank mit Sub-Muskeln und Gewichtungen

// Detaillierte Muskelgruppen mit Untergruppen
export const DETAILED_MUSCLES = {
    // BRUST
    'Brust': {
        label: 'Brust',
        color: '#FF6B6B',
        subMuscles: {
            'Obere Brust': { label: 'Obere Brust (Clavicularis)', color: '#FF8B8B' },
            'Mittlere Brust': { label: 'Mittlere Brust (Sternocostalis)', color: '#FF6B6B' },
            'Untere Brust': { label: 'Untere Brust (Abdominalis)', color: '#FF4B4B' },
        },
    },
    // RÜCKEN
    'Rücken': {
        label: 'Rücken',
        color: '#4ECDC4',
        subMuscles: {
            'Latissimus': { label: 'Latissimus (Breiter Rücken)', color: '#4ECDC4' },
            'Oberer Rücken': { label: 'Oberer Rücken (Trapez)', color: '#6EDDD4' },
            'Mittlerer Rücken': { label: 'Mittlerer Rücken (Rhomboid)', color: '#3EBDB4' },
            'Unterer Rücken': { label: 'Unterer Rücken (Erector Spinae)', color: '#2EADA4' },
        },
    },
    // SCHULTER
    'Schulter': {
        label: 'Schulter',
        color: '#45B7D1',
        subMuscles: {
            'Vordere Schulter': { label: 'Vordere Schulter (Anterior)', color: '#55C7E1' },
            'Seitliche Schulter': { label: 'Seitliche Schulter (Lateral)', color: '#45B7D1' },
            'Hintere Schulter': { label: 'Hintere Schulter (Posterior)', color: '#35A7C1' },
        },
    },
    // BIZEPS
    'Bizeps': {
        label: 'Bizeps',
        color: '#96CEB4',
        subMuscles: {
            'Langer Kopf': { label: 'Langer Bizeps-Kopf', color: '#A6DEC4' },
            'Kurzer Kopf': { label: 'Kurzer Bizeps-Kopf', color: '#86BEA4' },
            'Brachialis': { label: 'Brachialis (Armbeuger)', color: '#76AE94' },
        },
    },
    // TRIZEPS
    'Trizeps': {
        label: 'Trizeps',
        color: '#FFEAA7',
        subMuscles: {
            'Langer Trizeps-Kopf': { label: 'Langer Kopf', color: '#FFFAB7' },
            'Seitlicher Trizeps-Kopf': { label: 'Seitlicher Kopf (Lateral)', color: '#FFEAA7' },
            'Mittlerer Trizeps-Kopf': { label: 'Mittlerer Kopf (Medial)', color: '#FFDA97' },
        },
    },
    // BEINE
    'Beine': {
        label: 'Beine',
        color: '#DDA0DD',
        subMuscles: {
            'Quadrizeps': { label: 'Quadrizeps (Vorderseite)', color: '#EDB0ED' },
            'Hamstrings': { label: 'Hamstrings (Rückseite)', color: '#DDA0DD' },
            'Adduktoren': { label: 'Adduktoren (Innenseite)', color: '#CD90CD' },
            'Abduktoren': { label: 'Abduktoren (Außenseite)', color: '#BD80BD' },
            'Waden': { label: 'Waden (Gastrocnemius)', color: '#AD70AD' },
            'Gesäß': { label: 'Gesäß (Gluteus)', color: '#C990C9' },
        },
    },
    // CORE
    'Core': {
        label: 'Core',
        color: '#98D8C8',
        subMuscles: {
            'Obere Bauchmuskeln': { label: 'Obere Bauchmuskeln', color: '#A8E8D8' },
            'Untere Bauchmuskeln': { label: 'Untere Bauchmuskeln', color: '#98D8C8' },
            'Seitliche Bauchmuskeln': { label: 'Seitliche (Obliques)', color: '#88C8B8' },
            'Tiefe Core-Muskeln': { label: 'Tiefe Stabilisatoren', color: '#78B8A8' },
        },
    },
    // UNTERARM
    'Unterarm': {
        label: 'Unterarm',
        color: '#B8A9C9',
        subMuscles: {
            'Unterarm-Beuger': { label: 'Unterarm-Beuger', color: '#C8B9D9' },
            'Unterarm-Strecker': { label: 'Unterarm-Strecker', color: '#A899B9' },
        },
    },
};

// Übungen mit detaillierten Muskel-Gewichtungen
// Format: { primaryMuscle: weight, secondaryMuscle: weight }
// Gewichtungen sind prozentual (0-1), wobei 1 = 100% der Übung aktiviert diesen Muskel
export const EXERCISE_MUSCLE_WEIGHTS = {
    // BRUST ÜBUNGEN
    'Bankdrücken (LH)': {
        'Mittlere Brust': 0.6,
        'Untere Brust': 0.2,
        'Vordere Schulter': 0.1,
        'Trizeps': 0.1,
    },
    'Schrägbank (KH)': {
        'Obere Brust': 0.7,
        'Mittlere Brust': 0.1,
        'Vordere Schulter': 0.15,
        'Trizeps': 0.05,
    },
    'Cable Flys': {
        'Mittlere Brust': 0.8,
        'Obere Brust': 0.1,
        'Untere Brust': 0.1,
    },
    'Dips': {
        'Untere Brust': 0.5,
        'Trizeps': 0.35,
        'Vordere Schulter': 0.15,
    },
    'Liegestütze': {
        'Mittlere Brust': 0.5,
        'Trizeps': 0.25,
        'Vordere Schulter': 0.15,
        'Core': 0.1,
    },
    'Butterfly Maschine': {
        'Mittlere Brust': 0.9,
        'Vordere Schulter': 0.1,
    },

    // SCHULTER ÜBUNGEN
    'Military Press': {
        'Vordere Schulter': 0.6,
        'Seitliche Schulter': 0.2,
        'Trizeps': 0.15,
        'Obere Brust': 0.05,
    },
    'Seitheben': {
        'Seitliche Schulter': 0.85,
        'Vordere Schulter': 0.1,
        'Hintere Schulter': 0.05,
    },
    'Face Pulls': {
        'Hintere Schulter': 0.6,
        'Oberer Rücken': 0.25,
        'Seitliche Schulter': 0.15,
    },
    'Arnold Press': {
        'Vordere Schulter': 0.4,
        'Seitliche Schulter': 0.4,
        'Trizeps': 0.2,
    },
    'Frontheben': {
        'Vordere Schulter': 0.9,
        'Seitliche Schulter': 0.1,
    },

    // RÜCKEN ÜBUNGEN
    'Kreuzheben': {
        'Unterer Rücken': 0.35,
        'Hamstrings': 0.25,
        'Gesäß': 0.2,
        'Latissimus': 0.1,
        'Oberer Rücken': 0.1,
    },
    'Latzug': {
        'Latissimus': 0.7,
        'Bizeps': 0.15,
        'Mittlerer Rücken': 0.1,
        'Hintere Schulter': 0.05,
    },
    'Klimmzüge': {
        'Latissimus': 0.65,
        'Bizeps': 0.2,
        'Mittlerer Rücken': 0.1,
        'Core': 0.05,
    },
    'Rudern (LH)': {
        'Mittlerer Rücken': 0.4,
        'Latissimus': 0.3,
        'Bizeps': 0.15,
        'Hintere Schulter': 0.1,
        'Unterer Rücken': 0.05,
    },
    'Kabelrudern': {
        'Mittlerer Rücken': 0.45,
        'Latissimus': 0.35,
        'Bizeps': 0.15,
        'Hintere Schulter': 0.05,
    },
    'T-Bar Row': {
        'Mittlerer Rücken': 0.4,
        'Latissimus': 0.35,
        'Bizeps': 0.15,
        'Unterer Rücken': 0.1,
    },

    // BEIN ÜBUNGEN
    'Kniebeugen': {
        'Quadrizeps': 0.5,
        'Gesäß': 0.3,
        'Hamstrings': 0.1,
        'Core': 0.05,
        'Unterer Rücken': 0.05,
    },
    'Beinpresse': {
        'Quadrizeps': 0.6,
        'Gesäß': 0.25,
        'Hamstrings': 0.15,
    },
    'Romanian Deadlift': {
        'Hamstrings': 0.5,
        'Gesäß': 0.3,
        'Unterer Rücken': 0.2,
    },
    'Beinstrecker': {
        'Quadrizeps': 1.0,
    },
    'Beinbeuger': {
        'Hamstrings': 0.9,
        'Waden': 0.1,
    },
    'Wadenheben': {
        'Waden': 1.0,
    },
    'Ausfallschritte': {
        'Quadrizeps': 0.4,
        'Gesäß': 0.4,
        'Hamstrings': 0.15,
        'Core': 0.05,
    },

    // BIZEPS ÜBUNGEN
    'Hammer Curls': {
        'Brachialis': 0.5,
        'Langer Kopf': 0.3,
        'Unterarm-Beuger': 0.2,
    },
    'Langhantel Curls': {
        'Kurzer Kopf': 0.5,
        'Langer Kopf': 0.4,
        'Unterarm-Beuger': 0.1,
    },
    'Preacher Curls': {
        'Kurzer Kopf': 0.7,
        'Langer Kopf': 0.3,
    },
    'Kabel-Curls': {
        'Kurzer Kopf': 0.45,
        'Langer Kopf': 0.45,
        'Unterarm-Beuger': 0.1,
    },

    // TRIZEPS ÜBUNGEN
    'Trizepsdrücken': {
        'Seitlicher Trizeps-Kopf': 0.5,
        'Mittlerer Trizeps-Kopf': 0.35,
        'Langer Trizeps-Kopf': 0.15,
    },
    'French Press': {
        'Langer Trizeps-Kopf': 0.6,
        'Mittlerer Trizeps-Kopf': 0.25,
        'Seitlicher Trizeps-Kopf': 0.15,
    },
    'Enge Liegestütze': {
        'Trizeps': 0.6,
        'Mittlere Brust': 0.3,
        'Vordere Schulter': 0.1,
    },
    'Kickbacks': {
        'Langer Trizeps-Kopf': 0.5,
        'Seitlicher Trizeps-Kopf': 0.3,
        'Mittlerer Trizeps-Kopf': 0.2,
    },

    // CORE ÜBUNGEN
    'Plank': {
        'Tiefe Core-Muskeln': 0.5,
        'Obere Bauchmuskeln': 0.2,
        'Seitliche Bauchmuskeln': 0.2,
        'Vordere Schulter': 0.1,
    },
    'Crunches': {
        'Obere Bauchmuskeln': 0.9,
        'Seitliche Bauchmuskeln': 0.1,
    },
    'Beinheben': {
        'Untere Bauchmuskeln': 0.8,
        'Tiefe Core-Muskeln': 0.2,
    },
    'Russian Twist': {
        'Seitliche Bauchmuskeln': 0.7,
        'Obere Bauchmuskeln': 0.2,
        'Tiefe Core-Muskeln': 0.1,
    },
    'Ab Wheel Rollout': {
        'Obere Bauchmuskeln': 0.4,
        'Tiefe Core-Muskeln': 0.3,
        'Untere Bauchmuskeln': 0.2,
        'Vordere Schulter': 0.1,
    },
};

// Funktion: Berechne Muskel-Heatmap aus Workout-Logs
export const calculateMuscleHeatmap = (workoutLogs, exerciseWeights = EXERCISE_MUSCLE_WEIGHTS) => {
    const muscleVolume = {};

    if (!workoutLogs) return muscleVolume;

    Object.entries(workoutLogs).forEach(([exerciseName, sets]) => {
        const weights = exerciseWeights[exerciseName];

        if (!weights) {
            // Fallback: Versuche die Übung dem Standard-Muskel zuzuordnen
            return;
        }

        // Berechne Gesamtvolumen für diese Übung
        let totalVolume = 0;
        if (Array.isArray(sets)) {
            sets.forEach(set => {
                const weight = parseFloat(set.weight) || 0;
                const reps = parseInt(set.reps) || 0;
                totalVolume += weight * reps;
            });
        }

        // Verteile Volumen auf Muskeln nach Gewichtung
        Object.entries(weights).forEach(([muscle, percentage]) => {
            if (!muscleVolume[muscle]) muscleVolume[muscle] = 0;
            muscleVolume[muscle] += totalVolume * percentage;
        });
    });

    return muscleVolume;
};

// Funktion: Normalisiere Heatmap-Werte auf 0-1
export const normalizeHeatmap = (heatmap) => {
    const values = Object.values(heatmap);
    if (values.length === 0) return {};

    const maxValue = Math.max(...values);
    if (maxValue === 0) return {};

    const normalized = {};
    Object.entries(heatmap).forEach(([muscle, value]) => {
        normalized[muscle] = value / maxValue;
    });

    return normalized;
};

// Funktion: Aggregiere Heatmap über mehrere Workouts
export const aggregateHeatmaps = (workoutHistory, limit = 5) => {
    const recentWorkouts = workoutHistory.slice(-limit);
    const aggregated = {};

    recentWorkouts.forEach(workout => {
        if (!workout.logs) return;

        const heatmap = calculateMuscleHeatmap(workout.logs);
        Object.entries(heatmap).forEach(([muscle, value]) => {
            if (!aggregated[muscle]) aggregated[muscle] = 0;
            aggregated[muscle] += value;
        });
    });

    return normalizeHeatmap(aggregated);
};

// Fitness-Ziele mit Makro-Verteilungen
export const FITNESS_GOALS = {
    'Muskelaufbau': {
        label: 'Muskelaufbau',
        description: 'Muskelmasse aufbauen',
        calorieMultiplier: 1.15, // 15% Überschuss
        macros: { p: 0.30, c: 0.45, f: 0.25 }, // 30% Protein, 45% Carbs, 25% Fett
    },
    'Lean Bulk': {
        label: 'Lean Bulk',
        description: 'Sauberer Aufbau mit wenig Fett',
        calorieMultiplier: 1.10, // 10% Überschuss
        macros: { p: 0.32, c: 0.43, f: 0.25 },
    },
    'Stabil': {
        label: 'Gewicht halten',
        description: 'Aktuelles Gewicht halten',
        calorieMultiplier: 1.0,
        macros: { p: 0.25, c: 0.50, f: 0.25 },
    },
    'Langsam Abnehmen': {
        label: 'Langsam Abnehmen',
        description: '~0.25kg pro Woche',
        calorieMultiplier: 0.92, // 8% Defizit
        macros: { p: 0.30, c: 0.40, f: 0.30 },
    },
    'Moderat Abnehmen': {
        label: 'Moderat Abnehmen',
        description: '~0.5kg pro Woche',
        calorieMultiplier: 0.85, // 15% Defizit
        macros: { p: 0.35, c: 0.35, f: 0.30 },
    },
    'Schnell Abnehmen': {
        label: 'Schnell Abnehmen',
        description: '~0.75kg pro Woche',
        calorieMultiplier: 0.75, // 25% Defizit
        macros: { p: 0.40, c: 0.30, f: 0.30 },
    },
};

// Berechne angepasste Mikronährstoff-Ziele basierend auf Gewicht/Alter/Geschlecht
export const calculateMicroGoals = (user) => {
    const { weight, age, gender, activityLevel } = user;

    // Basis-RDA Anpassungen
    const activityMultiplier = {
        'sedentär': 1.0,
        'leicht': 1.05,
        'moderat': 1.1,
        'aktiv': 1.2,
        'sehr aktiv': 1.3,
    }[activityLevel] || 1.0;

    const genderMultiplier = gender === 'female' ? 0.85 : 1.0;
    const ageMultiplier = age > 50 ? 1.1 : (age < 25 ? 0.95 : 1.0);

    return {
        zn: Math.round(15 * genderMultiplier * activityMultiplier),
        mg: Math.round((gender === 'male' ? 400 : 350) * activityMultiplier),
        ca: Math.round(1000 * ageMultiplier),
        fe: Math.round((gender === 'female' ? 18 : 10) * activityMultiplier),
        vitD: Math.round(20 * ageMultiplier),
        vitC: Math.round(100 * activityMultiplier),
        vitB12: 4,
        omega3: Math.round(2 * activityMultiplier * 10) / 10,
    };
};

export default EXERCISE_MUSCLE_WEIGHTS;
