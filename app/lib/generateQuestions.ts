import { verbos, Indicativo, Forms } from "verbos";

const personLabels: Record<Person, string> = {
  yo: "yo",
  tu: "tú",
  ud: "usted",
  nosotros: "nosotros",
  vosotros: "vosotros",
  uds: "ustedes",
};

type Person = keyof Forms;
type PersonCounts = Record<Person, number>;

interface TenseProgress {
  attempts: PersonCounts;
  successes: PersonCounts;
}

interface VerbProgress {
  [tense: string]: TenseProgress;
}

type Progress = Record<string, VerbProgress>;

/**
 * Checks if a verb is mastered for the given tense.
 */
function isVerbMastered(progress: Progress, verb: string, tense: keyof Indicativo<Forms>) {
  if (!progress[verb] || !progress[verb][tense]) return false;

  const attempts = progress[verb][tense].attempts;
  const successes = progress[verb][tense].successes;

  // Sum only the values that exist in the attempts object
  const totalAttempts =
    Object.values(attempts).reduce(
      (sum: number, count: number) => sum + count,
      0
    ) || 0;
  const totalSuccesses =
    Object.values(successes).reduce(
      (sum: number, count: number) => sum + count,
      0
    ) || 0;

    console.log(verb, tense, totalAttempts, totalSuccesses / totalAttempts)

  return totalAttempts >= 10 && totalSuccesses / totalAttempts >= 0.8;
}

export async function getAvailableVerbs(selectedTense: keyof Indicativo<Forms>) {
  const progress = await loadProgressWithSync();
  const allVerbs = verbos().slice(0, 24); // Get a larger pool to work with
  
  // Separate verbs into mastered and unmastered
  const masteredVerbs = [];
  const unmasteredVerbs = [];
  
  for (const verbData of allVerbs) {
    if (isVerbMastered(progress, verbData.infinitivo, selectedTense)) {
      masteredVerbs.push({
        id: verbData.id,
        infinitive: verbData.infinitivo,
        isMastered: true
      });
    } else {
      unmasteredVerbs.push({
        id: verbData.id,
        infinitive: verbData.infinitivo,
        isMastered: false
      });
    }
  }
  
  // Take up to 9 unmastered verbs and up to 3 mastered verbs (most recent)
  const selectedUnmastered = unmasteredVerbs.slice(0, 9);
  const selectedMastered = masteredVerbs.slice(0, 3);
  
  // Combine and return up to 12 verbs total
  return [...selectedUnmastered, ...selectedMastered];
}

/**
 * Returns exactly 2 verbs that are NOT mastered in the selected tense.
 */
async function getTopVerbs(selectedTense: keyof Indicativo<Forms>) {
  const progress = await loadProgressWithSync();

  // Get verbs in order of importance and filter out mastered ones
  const remainingVerbs = verbos()
    .filter(
      (verbData) =>{
        const isMasterd = !isVerbMastered(progress, verbData.infinitivo, selectedTense)        
        return isMasterd
      }
    ) // ⬅️ Ignore mastered verbs
    .slice(0, 2); // ⬅️ Pick exactly 2 verbs

  return remainingVerbs;
}

/**
 * Generate quiz questions, excluding mastered verbs.
 */
export async function generateQuestionsForTense(
  selectedTense: keyof Indicativo<Forms> | null, 
  selectedVerbs: string[] | null = null
) {
  const verbs = selectedVerbs 
    ? verbos()
        .filter(verbData => selectedVerbs.includes(verbData.infinitivo))
        .slice(0, 2)
    : selectedTense === null 
      ? Promise.resolve([])
      : await getTopVerbs(selectedTense);

  const resolvedVerbs = await verbs;
  if (resolvedVerbs?.length === 0) {
    return [
      {
        questionText:
          "¡Felicidades! Has dominado todos los verbos en este tiempo.",
      },
    ];
  }

  const questions = resolvedVerbs
    .map((verbData) => {      
      if (!verbData.indicativo || !selectedTense || !verbData.indicativo[selectedTense]) {
        return null;
      }

      const tenseData = verbData.indicativo[selectedTense];
      const persons = Object.keys(tenseData);

      return persons
      .filter(person => {
        return tenseData[person]
      })
      .map((person) => {
        const correctAnswer = tenseData[person];
        const questionText = `¿Cuál es la forma de "${
          personLabels[person] || person
        }" del verbo "${verbData.infinitivo}" en el tiempo "${selectedTense}"?`;
        const translation = `Conjugate "${verbData.infinitivo}" for "${
          personLabels[person] || person
        }" in the "${selectedTense}" tense.`;

        return {
          verb: verbData.infinitivo,
          tense: selectedTense,
          person: personLabels[person],
          questionText,
          translation,
          correctAnswer,
        };
      });
    })
    .flat()
    .filter((q) => q !== null);

  return questions;
}

export async function updateProgress(verb, tense, person, isCorrect) {
  const userId = "user123"; // Replace with real user ID logic
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";

  try {
    const res = await fetch(`${baseUrl}/api/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, verb, tense, person, isCorrect }),
    });

    if (!res.ok) {
      throw new Error("Failed to update progress");
    }

    // Optionally, you can return the updated progress from the API
    return await res.json();
  } catch (error) {
    console.error("Failed to store progress remotely:", error);
    throw error;
  }
}

/**
 * Loads progress from the remote API.
 */
export async function loadProgressWithSync(userId = "user123") {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || window.location.origin;

  try {
    const response = await fetch(`${baseUrl}/api/progress`);
    if (response.ok) {
      return await response.json();
    } else {
      throw new Error("Failed to load progress");
    }
  } catch (error) {
    console.error("Failed to load remote progress:", error);
  }
  
  return {};
}
