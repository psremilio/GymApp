// Fortschritt je Uebung aus dem Trainingsverlauf: bester Satz pro Einheit, Entwicklung und naechster Schritt.
// Koerpergewichts-/Zeituebungen werden ueber Wiederholungen bzw. Sekunden bewertet statt "0 kg".

const toNumber = (value) => {
  const parsed = Number.parseFloat(String(value ?? '').replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : 0;
};

const sessionTime = (session) => session?.endTime || session?.finishedAt || session?.startTime || 0;

const formatShortDate = (time) => {
  const date = new Date(time);
  return `${String(date.getDate()).padStart(2, '0')}.${String(date.getMonth() + 1).padStart(2, '0')}.`;
};

const formatNumber = (value) => (Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ','));

// Geschaetztes Maximalgewicht (Epley), nur als Vergleichswert zwischen Einheiten.
const estimateOneRepMax = (weight, reps) => (weight > 0 && reps > 0 ? weight * (1 + Math.min(reps, 15) / 30) : 0);

export const buildExerciseProgress = (exerciseName, history = []) => {
  const points = history
    .filter((session) => Array.isArray(session?.logs?.[exerciseName]) && sessionTime(session))
    .sort((a, b) => sessionTime(a) - sessionTime(b))
    .map((session) => {
      const sets = session.logs[exerciseName]
        .map((set) => ({ weight: toNumber(set.weight), reps: toNumber(set.reps), seconds: toNumber(set.seconds || set.duration) }))
        .filter((set) => set.reps > 0 || set.seconds > 0);
      if (!sets.length) return null;
      const best = sets.reduce((top, set) => {
        const score = estimateOneRepMax(set.weight, set.reps) || set.reps || set.seconds;
        return score > top.score ? { ...set, score } : top;
      }, { score: -1 });
      return {
        time: sessionTime(session),
        dateLabel: formatShortDate(sessionTime(session)),
        bestWeight: Math.max(...sets.map((set) => set.weight)),
        bestReps: Math.max(...sets.map((set) => set.reps)),
        bestSeconds: Math.max(...sets.map((set) => set.seconds)),
        bestSet: best,
        estimatedMax: estimateOneRepMax(best.weight, best.reps),
        volume: sets.reduce((sum, set) => sum + set.weight * set.reps, 0),
        setCount: sets.length,
      };
    })
    .filter(Boolean);

  if (!points.length) {
    return { exerciseName, points: [], metric: null, hasData: false };
  }

  const usesWeight = points.some((point) => point.bestWeight > 0);
  const usesSeconds = !usesWeight && points.every((point) => point.bestReps === 0);
  const metric = usesWeight ? 'weight' : usesSeconds ? 'seconds' : 'reps';
  const unit = metric === 'weight' ? 'kg' : metric === 'seconds' ? 'Sek.' : 'Wdh.';
  const valueOf = (point) => (metric === 'weight' ? point.bestWeight : metric === 'seconds' ? point.bestSeconds : point.bestReps);
  const series = points.map((point) => ({ ...point, value: valueOf(point) }));
  const first = series[0];
  const last = series[series.length - 1];
  const best = series.reduce((top, point) => (point.value > top.value ? point : top), series[0]);
  const change = last.value - first.value;

  let trend = 'steady';
  if (series.length >= 2 && change > 0) trend = 'up';
  if (series.length >= 2 && change < 0) trend = 'down';

  const changeText = series.length < 2
    ? 'Erste Einheit gespeichert – ab der zweiten siehst du hier deine Entwicklung.'
    : change > 0
      ? `+${formatNumber(change)} ${unit} seit ${first.dateLabel}`
      : change < 0
        ? `${formatNumber(change)} ${unit} seit ${first.dateLabel}`
        : `Gleiches Niveau wie am ${first.dateLabel}`;

  // Einfache, verstaendliche Progression fuer die naechste Einheit.
  const lastBest = last.bestSet;
  let nextStep;
  if (metric === 'weight') {
    nextStep = lastBest.reps >= 12
      ? `Nächstes Mal: Gewicht leicht erhöhen (z. B. ${formatNumber(lastBest.weight + 2.5)} kg) und wieder ~8 Wdh. schaffen.`
      : `Nächstes Mal: ${formatNumber(lastBest.weight)} kg und 1 Wiederholung mehr versuchen (${lastBest.reps + 1} Wdh.).`;
  } else if (metric === 'seconds') {
    nextStep = `Nächstes Mal: ${Math.round(lastBest.seconds + 5)} Sek. halten.`;
  } else {
    nextStep = `Nächstes Mal: ${lastBest.reps + 1} Wiederholungen im besten Satz versuchen.`;
  }

  // Bereit fuer mehr: oberes Ende des Wiederholungsbereichs erreicht (Gewicht) bzw. viele Wdh./lange Haltezeit.
  const readyToIncrease = metric === 'weight'
    ? lastBest.reps >= 12
    : metric === 'seconds' ? lastBest.seconds >= 60 : lastBest.reps >= 15;

  return {
    exerciseName,
    hasData: true,
    readyToIncrease,
    metric,
    unit,
    points: series,
    first,
    last,
    best,
    change,
    trend,
    changeText,
    bestText: `Bestwert: ${formatNumber(best.value)} ${unit} (${best.dateLabel})`,
    nextStep,
    sessionCount: series.length,
  };
};

// Uebungen mit den meisten Einheiten zuerst (fuer die Datenansicht).
export const listTrackedExercises = (history = [], limit = 8) => {
  const counts = new Map();
  history.forEach((session) => {
    Object.entries(session?.logs || {}).forEach(([name, sets]) => {
      if (!Array.isArray(sets) || !sets.some((set) => toNumber(set.reps) > 0 || toNumber(set.seconds || set.duration) > 0)) return;
      const entry = counts.get(name) || { name, count: 0, lastTime: 0 };
      entry.count += 1;
      entry.lastTime = Math.max(entry.lastTime, sessionTime(session));
      counts.set(name, entry);
    });
  });
  return Array.from(counts.values())
    .sort((a, b) => b.count - a.count || b.lastTime - a.lastTime)
    .slice(0, limit);
};

// Uebungen, bei denen laut letzter Einheit eine kleine Steigerung ansteht (fuer die Datenansicht).
export const listReadyToIncrease = (progressList = []) => progressList.filter((progress) => progress?.hasData && progress.readyToIncrease);
