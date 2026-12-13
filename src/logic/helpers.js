import { buildExerciseSwapOptions } from './exerciseLibrary';

export { calculateBMR, calculateTDEE } from './userProfile';

export const getAlternatives = (exercise, db) => {
  return buildExerciseSwapOptions(exercise, db, { limit: 8 });
};

export const getLastLog = (exerciseName, history) => {
  if (!history) return { weight: '', reps: '', rir: '' };
  for (let i = history.length - 1; i >= 0; i--) {
    const pastWorkout = history[i];
    if (pastWorkout.logs && pastWorkout.logs[exerciseName] && pastWorkout.logs[exerciseName].length > 0) {
      for (let j = pastWorkout.logs[exerciseName].length - 1; j >= 0; j--) {
        const set = pastWorkout.logs[exerciseName][j];
        if (set.weight || set.reps) return { weight: set.weight || '', reps: set.reps || '', rir: set.rir || '' };
      }
    }
  }
  return { weight: '', reps: '', rir: '' };
};
