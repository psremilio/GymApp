// Hilfen fuer gespeicherte Trainingsvorlagen (Start-Schnellzugriff, gleiche Logik wie im Planer).

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

export const getRecentPresets = (presets = [], limit = 3) => (
  (Array.isArray(presets) ? presets : [])
    .filter((preset) => preset && Array.isArray(preset.exerciseIds) && preset.exerciseIds.length > 0)
    .slice()
    .sort((a, b) => (
      Math.max(b.lastStartedAt || 0, b.updatedAt || 0) - Math.max(a.lastStartedAt || 0, a.updatedAt || 0)
    ))
    .slice(0, limit)
);

export const buildPresetWorkout = (preset, exercises = []) => {
  if (!preset) return null;
  const byId = new Map(exercises.map((exercise) => [exercise.id, exercise]));
  const presetExercises = (preset.exerciseIds || []).map((id) => byId.get(id)).filter(Boolean);
  if (!presetExercises.length) return null;
  const savedEquipment = unique(Array.isArray(preset.equipmentFilter) ? preset.equipmentFilter : []);
  return {
    name: preset.name,
    presetId: preset.id,
    exercises: presetExercises,
    focus: preset.focus || {
      muscles: unique(presetExercises.map((exercise) => exercise.muscle)),
      subMuscles: unique(presetExercises.map((exercise) => exercise.subMuscleId)),
    },
    equipmentFilter: savedEquipment.length ? savedEquipment : unique(presetExercises.map((exercise) => exercise.equipment)),
  };
};
