export const getAlternatives = (exercise, db) => {
  const sameSubMuscle = db.filter(
    (entry) =>
      entry.id !== exercise.id &&
      entry.muscle === exercise.muscle &&
      exercise.subMuscleId &&
      entry.subMuscleId === exercise.subMuscleId
  );

  if (sameSubMuscle.length > 0) {
    return sameSubMuscle;
  }

  return db.filter((entry) => entry.muscle === exercise.muscle && entry.id !== exercise.id && entry.type !== exercise.type);
};

export const getLastLog = (exerciseName, history) => {
  if (!history) return { weight: '', reps: '' };
  for (let i = history.length - 1; i >= 0; i--) {
    const pastWorkout = history[i];
    if (pastWorkout.logs && pastWorkout.logs[exerciseName] && pastWorkout.logs[exerciseName].length > 0) {
      for (let j = pastWorkout.logs[exerciseName].length - 1; j >= 0; j--) {
        const set = pastWorkout.logs[exerciseName][j];
        if (set.weight || set.reps) return { weight: set.weight || '', reps: set.reps || '' };
      }
    }
  }
  return { weight: '', reps: '' };
};
