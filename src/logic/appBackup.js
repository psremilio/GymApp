export const APP_BACKUP_SCHEMA = 'gym-app-backup';
export const APP_FEEDBACK_EXPORT_SCHEMA = 'gym-app-feedback-export';
export const APP_BACKUP_VERSION = 1;

const BACKUP_FIELD_TYPES = {
  user: 'object',
  foodLog: 'array',
  foodDB: 'array',
  history: 'array',
  prs: 'object',
  muscleIntensity: 'object',
  lastWorkoutReport: 'nullable-object',
  activeWorkout: 'nullable-object',
  cardioSessions: 'array',
  workoutPresets: 'array',
  trainingPlans: 'array',
  customExercises: 'array',
  appFeedback: 'array',
};

const BACKUP_FIELDS = Object.keys(BACKUP_FIELD_TYPES);
const preparedImports = new WeakSet();

export class AppBackupValidationError extends Error {
  constructor(code, details = {}) {
    super(code);
    this.name = 'AppBackupValidationError';
    this.code = code;
    this.details = details;
  }
}

const asArray = (value) => (Array.isArray(value) ? value : []);

const asObject = (value) => (
  value && typeof value === 'object' && !Array.isArray(value) ? value : {}
);

const isPlainObject = (value) => (
  value !== null && typeof value === 'object' && !Array.isArray(value)
);

const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

const matchesFieldType = (value, type) => {
  if (type === 'array') return Array.isArray(value);
  if (type === 'object') return isPlainObject(value);
  if (type === 'nullable-object') return value === null || isPlainObject(value);
  return false;
};

const validateBackupFields = (data, { requireComplete = false } = {}) => {
  const recognizedFields = BACKUP_FIELDS.filter((field) => hasOwn(data, field));

  if (recognizedFields.length === 0) {
    throw new AppBackupValidationError('empty-backup');
  }

  if (requireComplete) {
    const missingFields = BACKUP_FIELDS.filter((field) => !hasOwn(data, field));
    if (missingFields.length > 0) {
      throw new AppBackupValidationError('incomplete-backup', { missingFields });
    }
  }

  recognizedFields.forEach((field) => {
    if (!matchesFieldType(data[field], BACKUP_FIELD_TYPES[field])) {
      throw new AppBackupValidationError('invalid-field-type', {
        field,
        expectedType: BACKUP_FIELD_TYPES[field],
      });
    }
  });
};

export const buildAppBackup = (state = {}) => ({
  schema: APP_BACKUP_SCHEMA,
  version: APP_BACKUP_VERSION,
  exportedAt: new Date().toISOString(),
  data: {
    user: asObject(state.user),
    foodLog: asArray(state.foodLog),
    foodDB: asArray(state.foodDB),
    history: asArray(state.history),
    prs: asObject(state.prs),
    muscleIntensity: asObject(state.muscleIntensity),
    lastWorkoutReport: state.lastWorkoutReport || null,
    activeWorkout: state.activeWorkout || null,
    cardioSessions: asArray(state.cardioSessions),
    workoutPresets: asArray(state.workoutPresets),
    trainingPlans: asArray(state.trainingPlans),
    customExercises: asArray(state.customExercises),
    appFeedback: asArray(state.appFeedback),
  },
});

export const stringifyAppBackup = (state = {}) => JSON.stringify(buildAppBackup(state), null, 2);

export const buildAppFeedbackExport = (state = {}) => {
  const appFeedback = asArray(state.appFeedback);

  return {
    schema: APP_FEEDBACK_EXPORT_SCHEMA,
    version: APP_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      appFeedback,
    },
    summary: {
      feedbackCount: appFeedback.length,
    },
  };
};

export const stringifyAppFeedbackExport = (state = {}) => JSON.stringify(buildAppFeedbackExport(state), null, 2);

export const parseAppBackupText = (text = '') => {
  let parsed;

  try {
    parsed = JSON.parse(String(text || '').trim());
  } catch (error) {
    throw new AppBackupValidationError('malformed-json', { cause: error });
  }

  if (!isPlainObject(parsed)) {
    throw new AppBackupValidationError('invalid-backup-root');
  }

  const hasSchema = hasOwn(parsed, 'schema');
  if (hasSchema && parsed.schema !== APP_BACKUP_SCHEMA) {
    throw new AppBackupValidationError('foreign-schema', { schema: parsed.schema });
  }

  const isCurrentSchemaBackup = parsed.schema === APP_BACKUP_SCHEMA;
  if (isCurrentSchemaBackup) {
    if (!Number.isInteger(parsed.version) || parsed.version < 1) {
      throw new AppBackupValidationError('invalid-version', { version: parsed.version });
    }
    if (parsed.version > APP_BACKUP_VERSION) {
      throw new AppBackupValidationError('unsupported-version', {
        version: parsed.version,
        supportedVersion: APP_BACKUP_VERSION,
      });
    }
    if (!isPlainObject(parsed.data)) {
      throw new AppBackupValidationError('invalid-backup-data');
    }
  }

  const data = isCurrentSchemaBackup ? parsed.data : parsed;
  validateBackupFields(data, { requireComplete: isCurrentSchemaBackup });

  return {
    user: asObject(data.user),
    foodLog: asArray(data.foodLog),
    foodDB: asArray(data.foodDB),
    history: asArray(data.history),
    prs: asObject(data.prs),
    muscleIntensity: asObject(data.muscleIntensity),
    lastWorkoutReport: data.lastWorkoutReport || null,
    activeWorkout: data.activeWorkout || null,
    cardioSessions: asArray(data.cardioSessions),
    workoutPresets: asArray(data.workoutPresets),
    trainingPlans: asArray(data.trainingPlans),
    customExercises: asArray(data.customExercises),
    appFeedback: asArray(data.appFeedback),
  };
};

const isLocalImageReference = (value) => (
  typeof value === 'string' && /^(?:file:|content:|ph:|asset-library:|\/|[a-z]:[\\/])/i.test(value.trim())
);

const buildAppBackupImportPreview = (data) => ({
  profiles: Object.keys(data.user).length > 0 ? 1 : 0,
  nutritionLogs: data.foodLog.length,
  savedFoods: data.foodDB.length,
  workouts: data.history.length,
  personalRecords: Object.keys(data.prs).length,
  cardioSessions: data.cardioSessions.length,
  workoutPresets: data.workoutPresets.length,
  trainingPlans: data.trainingPlans.length,
  customExercises: data.customExercises.length,
  feedbackNotes: data.appFeedback.length,
  activeWorkouts: data.activeWorkout ? 1 : 0,
  localImageReferences: data.customExercises.filter((exercise) => (
    isLocalImageReference(exercise?.customImageUrl)
  )).length,
});

export const prepareAppBackupImport = (text = '') => {
  const data = parseAppBackupText(text);
  const preparedImport = {
    data,
    preview: Object.freeze(buildAppBackupImportPreview(data)),
  };
  preparedImports.add(preparedImport);
  return preparedImport;
};

export const confirmPreparedAppBackupImport = (preparedImport, commit) => {
  if (!preparedImport || !preparedImports.has(preparedImport)) {
    throw new AppBackupValidationError('unprepared-import');
  }
  if (typeof commit !== 'function') {
    throw new AppBackupValidationError('invalid-import-commit');
  }

  preparedImports.delete(preparedImport);
  return commit(preparedImport.data);
};
