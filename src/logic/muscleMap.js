export const MUSCLE_ORDER = ['Brust', 'Ruecken', 'Schulter', 'Arme', 'Beine', 'Core', 'Nacken'];

export const MUSCLE_TO_BODY_PARTS = {
  Brust: ['chest'],
  Ruecken: ['upper-back', 'lower-back', 'trapezius'],
  Schulter: ['deltoids'],
  Arme: ['biceps', 'triceps', 'forearm'],
  Beine: ['quadriceps', 'hamstring', 'calves', 'gluteal', 'adductors', 'tibialis'],
  Core: ['abs', 'obliques'],
  Nacken: ['neck'],
};

export const SUBMUSCLE_OPTIONS = [
  { id: 'chest-upper', label: 'Obere Brust', muscle: 'Brust', bodyParts: ['chest'] },
  { id: 'chest-middle', label: 'Mittlere Brust', muscle: 'Brust', bodyParts: ['chest'] },
  { id: 'chest-lower', label: 'Untere Brust', muscle: 'Brust', bodyParts: ['chest'] },

  { id: 'lats', label: 'Lats', muscle: 'Ruecken', bodyParts: ['upper-back'] },
  { id: 'upper-back', label: 'Oberer Ruecken', muscle: 'Ruecken', bodyParts: ['upper-back'] },
  { id: 'lower-back', label: 'Unterer Ruecken', muscle: 'Ruecken', bodyParts: ['lower-back'] },
  { id: 'traps', label: 'Trapez', muscle: 'Ruecken', bodyParts: ['trapezius'] },

  { id: 'delts-front', label: 'Vordere Schulter', muscle: 'Schulter', bodyParts: ['deltoids'] },
  { id: 'delts-side', label: 'Seitliche Schulter', muscle: 'Schulter', bodyParts: ['deltoids'] },
  { id: 'delts-rear', label: 'Hintere Schulter', muscle: 'Schulter', bodyParts: ['deltoids'] },

  { id: 'biceps-long', label: 'Bizeps langer Kopf', muscle: 'Arme', bodyParts: ['biceps'] },
  { id: 'biceps-short', label: 'Bizeps kurzer Kopf', muscle: 'Arme', bodyParts: ['biceps'] },
  { id: 'brachialis', label: 'Brachialis', muscle: 'Arme', bodyParts: ['biceps', 'forearm'] },
  { id: 'forearms', label: 'Unterarme', muscle: 'Arme', bodyParts: ['forearm'] },
  { id: 'triceps-long', label: 'Trizeps langer Kopf', muscle: 'Arme', bodyParts: ['triceps'] },
  { id: 'triceps-lateral', label: 'Trizeps seitlicher Kopf', muscle: 'Arme', bodyParts: ['triceps'] },
  { id: 'triceps-medial', label: 'Trizeps medialer Kopf', muscle: 'Arme', bodyParts: ['triceps'] },

  { id: 'quadriceps', label: 'Quadrizeps', muscle: 'Beine', bodyParts: ['quadriceps'] },
  { id: 'hamstrings', label: 'Beinbeuger', muscle: 'Beine', bodyParts: ['hamstring'] },
  { id: 'glutes', label: 'Gesaess', muscle: 'Beine', bodyParts: ['gluteal'] },
  { id: 'adductors', label: 'Adduktoren', muscle: 'Beine', bodyParts: ['adductors'] },
  { id: 'calves', label: 'Waden', muscle: 'Beine', bodyParts: ['calves'] },
  { id: 'tibialis', label: 'Schienbeinmuskel', muscle: 'Beine', bodyParts: ['tibialis'] },

  { id: 'abs', label: 'Bauchmuskeln', muscle: 'Core', bodyParts: ['abs'] },
  { id: 'obliques', label: 'Seitliche Bauchmuskeln', muscle: 'Core', bodyParts: ['obliques'] },

  { id: 'neck', label: 'Nacken', muscle: 'Nacken', bodyParts: ['neck'] },
];

export const SUBMUSCLE_TO_PARENT = SUBMUSCLE_OPTIONS.reduce((acc, entry) => {
  acc[entry.id] = entry.muscle;
  return acc;
}, {});

export const SUBMUSCLE_TO_BODY_PARTS = SUBMUSCLE_OPTIONS.reduce((acc, entry) => {
  acc[entry.id] = entry.bodyParts;
  return acc;
}, {});

export const SUBMUSCLE_ID_TO_LABEL = SUBMUSCLE_OPTIONS.reduce((acc, entry) => {
  acc[entry.id] = entry.label;
  return acc;
}, {});

export const SUBMUSCLE_GROUPS = MUSCLE_ORDER.map((muscle) => ({
  muscle,
  options: SUBMUSCLE_OPTIONS.filter((entry) => entry.muscle === muscle),
}));
