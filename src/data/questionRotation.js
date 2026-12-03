export const QUESTION_BATCH_SIZE = 10;

const STORAGE_KEY = "manolab-question-progress-v1";

function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1,
      seenIds: progress.seenIds,
      currentIds: progress.questions.map(({ id }) => id),
    }));
    return "";
  } catch (error) {
    console.error("No se pudo guardar el progreso del banco de preguntas.", error);
    return "No se pudo guardar el avance del banco en este dispositivo.";
  }
}

function makeRound(questions, previousSeenIds) {
  const allIds = new Set(questions.map(({ id }) => id));
  const seenIds = [...new Set(previousSeenIds.filter((id) => allIds.has(id)))];
  const seenSet = new Set(seenIds);
  const unseen = shuffle(questions.filter(({ id }) => !seenSet.has(id)));
  const firstBatch = unseen.slice(0, QUESTION_BATCH_SIZE);
  let nextSeenIds = [...seenIds, ...firstBatch.map(({ id }) => id)];
  let selected = firstBatch;
  let cycleRestarted = false;

  if (selected.length < QUESTION_BATCH_SIZE) {
    const selectedIds = new Set(selected.map(({ id }) => id));
    const nextCycle = shuffle(questions.filter(({ id }) => !selectedIds.has(id)));
    const nextCycleQuestions = nextCycle.slice(0, QUESTION_BATCH_SIZE - selected.length);
    selected = [...selected, ...nextCycleQuestions];
    nextSeenIds = selected.map(({ id }) => id);
    cycleRestarted = true;
  }

  return {
    questions: shuffle(selected),
    seenIds: nextSeenIds,
    cycleRestarted,
    storageError: "",
  };
}

function validIds(ids, knownIds) {
  return Array.isArray(ids)
    && ids.every((id) => Number.isInteger(id) && knownIds.has(id))
    && new Set(ids).size === ids.length;
}

export function initializeQuestionRound(questions) {
  const knownIds = new Set(questions.map(({ id }) => id));
  let savedProgress = null;
  let storageError = "";
  try {
    const savedValue = window.localStorage.getItem(STORAGE_KEY);
    savedProgress = savedValue ? JSON.parse(savedValue) : null;
    if (savedProgress && (
      savedProgress.version !== 1
      || !validIds(savedProgress.seenIds, knownIds)
      || !validIds(savedProgress.currentIds, knownIds)
      || savedProgress.currentIds.length !== QUESTION_BATCH_SIZE
      || !savedProgress.currentIds.every((id) => savedProgress.seenIds.includes(id))
    )) {
      savedProgress = null;
    }
  } catch (error) {
    console.error("No se pudo leer el progreso del banco de preguntas.", error);
    storageError = "No se pudo recuperar el avance guardado del banco.";
  }

  if (savedProgress) {
    return {
      questions: savedProgress.currentIds.map((id) => questions.find((item) => item.id === id)),
      seenIds: savedProgress.seenIds,
      cycleRestarted: false,
      storageError,
    };
  }

  const round = makeRound(questions, []);
  round.storageError = saveProgress(round) || storageError;
  return round;
}

export function createNextQuestionRound(questions, seenIds) {
  const round = makeRound(questions, seenIds);
  round.storageError = saveProgress(round);
  return round;
}
