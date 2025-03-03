import { verbos, Indicativo, Forms } from "verbos";

// Properly define all types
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

const personLabels: Record<Person, string> = {
  yo: "yo",
  tu: "tú",
  ud: "usted",
  nosotros: "nosotros",
  vosotros: "vosotros",
  uds: "ustedes",
};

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

// Define an interface for verb objects returned by getAvailableVerbs
interface VerbItem {
  id: string;
  infinitive: string;
  isMastered: boolean;
}

export async function getAvailableVerbs(selectedTense: keyof Indicativo<Forms>): Promise<VerbItem[]> {
  const progress = await loadProgressWithSync();
  const allVerbs = verbos().slice(0, 24); // Get a larger pool to work with
  
  // Separate verbs into mastered and unmastered
  const masteredVerbs: VerbItem[] = [];
  const unmasteredVerbs: VerbItem[] = [];
  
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
      (verbData) => {
        const isMastered = !isVerbMastered(progress, verbData.infinitivo, selectedTense)        
        return isMastered
      }
    ) // ⬅️ Ignore mastered verbs
    .slice(0, 2); // ⬅️ Pick exactly 2 verbs

  return remainingVerbs;
}

// Define standard Question interface
export interface StdQuestion {
  verb: string;
  ver_inf: string;
  person: string;
  tense: keyof Indicativo<Forms>;
  correctAnswer: string;
  questionText: string;
  translation: string;
}

// Define the interface for the congratulations message
export interface CongratulationsMsg {
  questionText: string;
}

// Type guard to check if an object is a StdQuestion
function isStdQuestion(obj: any): obj is StdQuestion {
  return obj && 
         typeof obj.verb === 'string' && 
         typeof obj.person === 'string' && 
         typeof obj.tense === 'string' && 
         typeof obj.correctAnswer === 'string' && 
         typeof obj.questionText === 'string' &&
         typeof obj.translation === 'string';
}

/**
 * Generate quiz questions, excluding mastered verbs.
 */
export async function generateQuestionsForTense(
  selectedTense: keyof Indicativo<Forms> | null, 
  selectedVerbs: string[] | null = null
): Promise<(StdQuestion | CongratulationsMsg)[]> {
  const verbs = selectedVerbs 
    ? verbos()
        .filter(verbData => selectedVerbs.includes(verbData.infinitivo))
        .slice(0, 2)
    : selectedTense === null 
      ? []
      : await getTopVerbs(selectedTense);

  if (!verbs || verbs.length === 0) {
    return [
      {
        questionText: "¡Felicidades! Has dominado todos los verbos en este tiempo."
      }
    ];
  }

  const questionsArray: (StdQuestion | null)[] = [];

  for (const verbData of verbs) {
    if (!verbData.indicativo || !selectedTense || !verbData.indicativo[selectedTense]) {
      continue;
    }

    const tenseData = verbData.indicativo[selectedTense];
    // Using a properly typed approach without `as`
    const persons: Person[] = [];
    
    // Safely cast Object.keys to Person[] with a check
    // Define a type-safe array of valid person keys
    const validPersons: Person[] = ['yo', 'tu', 'ud', 'nosotros', 'vosotros', 'uds'];
    
    // Filter keys that are valid persons
    persons.push(...Object.keys(tenseData)
      .filter((key): key is Person => validPersons.includes(key as Person)));

    for (const person of persons) {
      if (tenseData[person]) {
        const correctAnswer = tenseData[person];
        const questionText = `¿Cuál es la forma de "${
          personLabels[person] || person
        }" del verbo "${verbData.infinitivo}" en el tiempo "${selectedTense}"?`;
        const translation = `Conjugate "${verbData.infinitivo}" for "${
          personLabels[person] || person
        }" in the "${selectedTense}" tense.`;

        questionsArray.push({
          verb: verbData.id,
          ver_inf: verbData.infinitivo,
          tense: selectedTense,
          person: personLabels[person],
          questionText,
          translation,
          correctAnswer,
        });
      }
    }
  }

  // Filter out nulls and type the final result properly
  return questionsArray.filter((q): q is StdQuestion => q !== null);
}

// Type for the update progress parameters
export async function updateProgress(
  verb: string, 
  tense: string, 
  person: string, 
  isCorrect: boolean
): Promise<any> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";

  try {
    const res = await fetch(`${baseUrl}/api/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verb, tense, person, isCorrect }),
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
 * Toggles the mastery status of a verb for a specific tense.
 */
export async function toggleVerbMastery(
  verb: string,
  tense: string,
  setAsMastered: boolean
): Promise<any> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";

  try {
    const res = await fetch(`${baseUrl}/api/setMastery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verb, tense, setAsMastered }),
    });

    if (!res.ok) {
      throw new Error("Failed to update mastery status");
    }

    return await res.json();
  } catch (error) {
    console.error("Failed to update mastery status:", error);
    throw error;
  }
}

/**
 * Loads progress from the remote API.
 */
export async function loadProgressWithSync(userId: string = "user123"): Promise<Progress> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : '');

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
