import { formatMuscleLabel } from './displayLabels';

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

const clamp01 = (value) => {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;
  return Math.max(0, Math.min(1, parsed));
};

const joinLabels = (items = []) => {
  const labels = items.filter(Boolean);
  if (labels.length <= 2) return labels.join(' und ');
  return `${labels.slice(0, -1).join(', ')} und ${labels[labels.length - 1]}`;
};

const joinMuscleLabels = (items = []) => joinLabels(items.map(formatMuscleLabel));

const getTrainingDays = (profile = {}) => {
  const parsed = Number.parseInt(profile?.trainingDaysPerWeek, 10);
  if (!Number.isFinite(parsed)) return 4;
  return Math.max(2, Math.min(6, parsed));
};

const buildProfileRecoveryContext = (profile = {}) => {
  const trainingDays = getTrainingDays(profile);
  const shortLabel = `${trainingDays}x/Woche`;
  const restDays = 7 - trainingDays;

  if (trainingDays >= 5) {
    return {
      trainingDays,
      shortLabel,
      rhythmText: `${shortLabel} ist ein hoher Trainingsrhythmus.`,
      noDataText: `Bei ${shortLabel} achtet die Regeneration besonders darauf, stark belastete Bereiche nicht direkt wieder voll zu treffen.`,
      focusText: `Bei deinem ${shortLabel}-Rhythmus lieber nicht ans obere Satzende gehen.`,
      freshText: `Bei ${shortLabel} bleibt Abwechslung wichtig, auch wenn die Auswahl frisch wirkt.`,
    };
  }

  if (trainingDays <= 3) {
    return {
      trainingDays,
      shortLabel,
      rhythmText: `${shortLabel} gibt dir mehr Pausentage.`,
      noDataText: `Bei ${shortLabel} darf der Vorschlag kompakt bleiben, solange die großen Bereiche sinnvoll abwechseln.`,
      focusText: `Mit ${restDays} Pausentagen pro Woche reicht meist normales Volumen.`,
      freshText: `Bei ${shortLabel} kann der Planer frisch wirkende Muskeln normal belasten.`,
    };
  }

  return {
    trainingDays,
    shortLabel,
    rhythmText: `${shortLabel} ist ein ausgewogener Rhythmus.`,
    noDataText: `Bei ${shortLabel} siehst du nach den ersten Einheiten, welche Bereiche wieder bereit sind.`,
    focusText: 'Bei moderatem Rhythmus bleibt normale Satzanzahl sinnvoll, solange die Vorbelastung passt.',
    freshText: `Bei ${shortLabel} kann der Vorschlag normal planen.`,
  };
};

export const getRecoveryLoadState = (intensity = 0) => {
  const value = clamp01(intensity);
  if (value > 0.72) {
    return {
      id: 'high',
      label: 'hoch belastet',
      tone: 'danger',
      sortRank: 3,
    };
  }

  if (value > 0.42) {
    return {
      id: 'moderate',
      label: 'moderat belastet',
      tone: 'warning',
      sortRank: 2,
    };
  }

  return {
    id: 'fresh',
    label: 'frisch',
    tone: 'success',
    sortRank: 1,
  };
};

const buildRecoveryEntries = (muscleIntensity = {}, availableMuscles = []) => (
  unique([...availableMuscles, ...Object.keys(muscleIntensity)])
    .map((muscle) => {
      const intensity = clamp01(muscleIntensity[muscle] || 0);
      const state = getRecoveryLoadState(intensity);
      return {
        muscle,
        intensity,
        status: state.id,
        label: state.label,
        tone: state.tone,
        sortRank: state.sortRank,
      };
    })
);

const sortByLoad = (entries = []) => (
  [...entries].sort((a, b) => {
    if (b.intensity !== a.intensity) return b.intensity - a.intensity;
    return a.muscle.localeCompare(b.muscle);
  })
);

const sortByFreshness = (entries = []) => (
  [...entries].sort((a, b) => {
    if (a.intensity !== b.intensity) return a.intensity - b.intensity;
    return a.muscle.localeCompare(b.muscle);
  })
);

export const buildRecoveryMenuInsight = ({
  muscleIntensity = {},
  profile = {},
} = {}) => {
  const entries = buildRecoveryEntries(muscleIntensity);
  const profileContext = buildProfileRecoveryContext(profile);
  const hasData = Object.values(muscleIntensity || {}).some((value) => clamp01(value) > 0.05);

  if (!hasData) {
    return {
      tone: 'neutral',
      icon: 'activity',
      eyebrow: 'Nächster Schritt',
      title: 'Erst Training abschließen',
      body: `Danach zeigt die App, welche Bereiche du heute eher meiden oder normal trainieren kannst (${profileContext.shortLabel}).`,
    };
  }

  const loadedEntries = sortByLoad(entries.filter((entry) => entry.status !== 'fresh'));
  const highEntries = loadedEntries.filter((entry) => entry.status === 'high');
  const moderateEntries = loadedEntries.filter((entry) => entry.status === 'moderate');
  const freshEntries = sortByFreshness(entries.filter((entry) => entry.status === 'fresh')).slice(0, 3);

  if (highEntries.length > 0) {
    const highLabels = joinMuscleLabels(highEntries.slice(0, 2).map((entry) => entry.muscle));
    const freshText = freshEntries.length > 0
      ? `Frischer wirken ${joinMuscleLabels(freshEntries.map((entry) => entry.muscle))}.`
      : 'Plane dort nur Technik oder unteres Volumen.';
    return {
      tone: 'danger',
      icon: 'alert-triangle',
      eyebrow: 'Nächster Schritt',
      title: 'Heute nicht voll treffen',
      body: `${highLabels} lieber nicht maximal belasten. ${freshText}`,
    };
  }

  if (moderateEntries.length > 0) {
    const moderateLabels = joinMuscleLabels(moderateEntries.slice(0, 2).map((entry) => entry.muscle));
    return {
      tone: 'warning',
      icon: 'activity',
      eyebrow: 'Nächster Schritt',
      title: 'Normal, aber nicht maximal',
      body: `${moderateLabels} kann trainiert werden, aber bleib eher im unteren Satzbereich (${profileContext.shortLabel}).`,
    };
  }

  return {
    tone: 'success',
    icon: 'check-circle',
    eyebrow: 'Nächster Schritt',
    title: 'Normal trainierbar',
    body: `Aktuell wirkt nichts stark vorbelastet. Wähle deinen Fokus, der Planer prüft danach nochmal (${profileContext.shortLabel}).`,
  };
};

export const buildRecoveryGuidance = ({
  muscleIntensity = {},
  focus = {},
  availableMuscles = [],
  profile = {},
} = {}) => {
  const entries = buildRecoveryEntries(muscleIntensity, availableMuscles);
  const profileContext = buildProfileRecoveryContext(profile);
  const hasData = Object.values(muscleIntensity || {}).some((value) => clamp01(value) > 0.05);
  const focusMuscles = unique(focus.muscles || []);
  const focusedEntries = focusMuscles
    .map((muscle) => entries.find((entry) => entry.muscle === muscle))
    .filter(Boolean);

  if (!hasData) {
    return {
      hasData: false,
      hasFocus: focusMuscles.length > 0,
      tone: 'neutral',
      icon: 'activity',
      primaryText: 'Noch kein Trainingsverlauf.',
      secondaryText: `Nach deinem ersten gespeicherten Training ordnet die App deine Auswahl hier ein. ${profileContext.noDataText}`,
      planNote: `Der Vorschlag startet neutral, merkt sich aber deinen Rhythmus: ${profileContext.shortLabel}.`,
      items: focusedEntries,
    };
  }

  if (focusedEntries.length > 0) {
    const highEntries = focusedEntries.filter((entry) => entry.status === 'high');
    const moderateEntries = focusedEntries.filter((entry) => entry.status === 'moderate');
    const freshSupport = sortByFreshness(entries.filter((entry) => (
      entry.status === 'fresh' && !focusMuscles.includes(entry.muscle)
    ))).slice(0, 3);

    if (highEntries.length > 0) {
      const highLabels = joinMuscleLabels(highEntries.map((entry) => entry.muscle));
      const supportText = freshSupport.length > 0
        ? `Frischer wirken aktuell ${joinMuscleLabels(freshSupport.map((entry) => entry.muscle))}.`
        : 'Der Vorschlag setzt dort automatisch weniger Sätze an.';

      return {
        hasData: true,
        hasFocus: true,
        tone: 'danger',
        icon: 'alert-triangle',
        primaryText: `${highLabels} ${highEntries.length === 1 ? 'ist' : 'sind'} noch hoch belastet.`,
        secondaryText: `${supportText} ${profileContext.focusText}`,
        planNote: `Satzanzahl wurde für stark vorbelastete Bereiche vorsichtiger angesetzt (${profileContext.shortLabel}).`,
        items: sortByLoad(focusedEntries),
      };
    }

    if (moderateEntries.length > 0) {
      const moderateLabels = joinMuscleLabels(moderateEntries.map((entry) => entry.muscle));
      return {
        hasData: true,
        hasFocus: true,
        tone: 'warning',
        icon: 'activity',
        primaryText: `${moderateLabels} ${moderateEntries.length === 1 ? 'ist' : 'sind'} moderat vorbelastet.`,
        secondaryText: `Der Vorschlag bleibt im normalen Bereich, legt aber keine maximale Satzanzahl drauf. ${profileContext.focusText}`,
        planNote: `Moderate Vorbelastung fließt in Reihenfolge und Satzanzahl ein (${profileContext.shortLabel}).`,
        items: sortByLoad(focusedEntries),
      };
    }

    return {
      hasData: true,
      hasFocus: true,
      tone: 'success',
      icon: 'check-circle',
      primaryText: 'Deine Auswahl wirkt aktuell frisch.',
      secondaryText: `${profileContext.freshText} Der Vorschlag muss nichts künstlich reduzieren.`,
      planNote: `Regeneration passt: normale Satzbereiche für diese Auswahl (${profileContext.shortLabel}).`,
      items: sortByLoad(focusedEntries),
    };
  }

  const loadedEntries = sortByLoad(entries.filter((entry) => entry.status !== 'fresh')).slice(0, 3);
  const freshEntries = sortByFreshness(entries.filter((entry) => entry.status === 'fresh')).slice(0, 4);

  if (loadedEntries.length > 0) {
    return {
      hasData: true,
      hasFocus: false,
      tone: loadedEntries.some((entry) => entry.status === 'high') ? 'danger' : 'warning',
      icon: 'activity',
      primaryText: `Noch belastet: ${joinMuscleLabels(loadedEntries.map((entry) => entry.muscle))}.`,
      secondaryText: freshEntries.length > 0
        ? `${profileContext.rhythmText} Frischer wirken aktuell ${joinMuscleLabels(freshEntries.map((entry) => entry.muscle))}.`
        : `${profileContext.rhythmText} Wähle den Fokus aus, dann ordnet die App ihn direkt ein.`,
      planNote: `Wähle Muskeln aus, damit die Regeneration den konkreten Vorschlag für ${profileContext.shortLabel} einordnet.`,
      items: [...loadedEntries, ...freshEntries].slice(0, 5),
    };
  }

  return {
    hasData: true,
    hasFocus: false,
    tone: 'success',
    icon: 'check-circle',
    primaryText: 'Aktuell wirkt alles erholt.',
    secondaryText: `${profileContext.rhythmText} Wähle die Muskeln, die du trainieren willst; der Planer prüft die Auswahl direkt.`,
    planNote: `Regeneration zeigt nach der Auswahl, ob Volumen für ${profileContext.shortLabel} reduziert werden sollte.`,
    items: freshEntries,
  };
};
