import { verbos, Indicativo, Forms } from "verbos";

// Properly define all types
type Person = keyof Forms;
type PersonCounts = Record<Person, number>;

interface TenseProgress {
  attempts: PersonCounts;
  successes: PersonCounts;
  completed?: boolean;
  completedAt?: string;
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
 * Utility function to get verb information
 */
export function getVerbInfo(verb: string) {
  const allVerbs = verbos();
  const verbData = allVerbs.find(v => v.infinitivo === verb);
  
  if (!verbData) return { type: 'unknown', isRegular: false };
  
  // Determine verb type (ar/er/ir) based on ending
  let type = 'unknown';
  if (verb.endsWith('ar')) type = 'ar';
  else if (verb.endsWith('er')) type = 'er';
  else if (verb.endsWith('ir')) type = 'ir';
  
  // Determine if the verb is regular based on the "regular" property
  const isRegular = verbData.regular || false;
  
  return { type, isRegular };
}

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

/**
 * Checks if a verb should be marked as completed for the given tense.
 * We consider a verb completed when it has at least 10 attempts with a 90% or higher success rate.
 */
function shouldMarkVerbCompleted(progress: Progress, verb: string, tense: keyof Indicativo<Forms>) {
  if (!progress[verb] || !progress[verb][tense]) return false;
  
  // If it's already marked as completed, no need to check again
  if (progress[verb][tense].completed) return false;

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

  // Require at least 10 attempts and 90% success rate for completion
  return totalAttempts >= 10 && totalSuccesses / totalAttempts >= 0.9;
}

// Define an interface for verb objects returned by getAvailableVerbs
interface VerbItem {
  id: string;
  infinitive: string;
  isMastered: boolean;
  isCompleted?: boolean; // Add completion status
}

export async function getAvailableVerbs(selectedTense: keyof Indicativo<Forms>): Promise<VerbItem[]> {
  // Force a fresh load of progress from the server to get the latest data
  const progress = await loadProgressWithSync("user123", true);
  const allVerbs = verbos().slice(0, 50); // Get a larger pool to work with
  
  // Categorize verbs into different groups
  const incompleteUnmasteredVerbs: VerbItem[] = [];
  const incompleteMasteredVerbs: VerbItem[] = [];
  const completedVerbs: VerbItem[] = [];
  
  for (const verbData of allVerbs) {
    const verbInfinitive = verbData.infinitivo;
    const isMastered = isVerbMastered(progress, verbInfinitive, selectedTense);
    const isCompleted = progress[verbInfinitive]?.[selectedTense]?.completed || false;
    
    const verbItem = {
      id: verbData.id,
      infinitive: verbInfinitive,
      isMastered,
      isCompleted
    };
    
    if (isCompleted) {
      // Store completed verbs separately
      completedVerbs.push(verbItem);
    } else if (isMastered) {
      // Store mastered but not completed verbs
      incompleteMasteredVerbs.push(verbItem);
    } else {
      // Store unmastered and incomplete verbs (highest priority)
      incompleteUnmasteredVerbs.push(verbItem);
    }
  }
  
  console.log(`Verb availability for ${selectedTense}:`, {
    incompleteUnmastered: incompleteUnmasteredVerbs.length,
    incompleteMastered: incompleteMasteredVerbs.length,
    completed: completedVerbs.length
  });
  
  let result: VerbItem[] = [];
  
  // First, add up to 9 incomplete and unmastered verbs (highest priority)
  result = result.concat(incompleteUnmasteredVerbs.slice(0, 9));
  
  // If we need more verbs, add some mastered but incomplete verbs
  if (result.length < 9) {
    result = result.concat(incompleteMasteredVerbs.slice(0, 9 - result.length));
  }
  
  // If we still don't have enough, only then add some completed verbs
  if (result.length < 9 && completedVerbs.length > 0) {
    result = result.concat(completedVerbs.slice(0, 9 - result.length));
  }
  
  // Ensure we have at least 3 verbs for a meaningful quiz
  // If we don't have enough incomplete verbs, use completed ones
  if (result.length < 3 && completedVerbs.length > 0) {
    result = result.concat(completedVerbs.slice(0, 3 - result.length));
  }
  
  return result;
}

/**
 * Returns exactly 2 verbs that are NOT mastered in the selected tense.
 */
async function getTopVerbs(selectedTense: keyof Indicativo<Forms>) {
  const progress = await loadProgressWithSync();

  // Get verbs in order of importance and filter out mastered ones and completed ones
  const remainingVerbs = verbos()
    .filter(
      (verbData) => {
        // First check: verb should not be mastered
        const isMastered = !isVerbMastered(progress, verbData.infinitivo, selectedTense);
        
        // Second check: verb should not be completed
        const isCompleted = progress[verbData.infinitivo]?.[selectedTense]?.completed || false;
        
        // Only include verbs that are not mastered AND not completed
        return isMastered && !isCompleted;
      }
    )
    .slice(0, 2); // ⬅️ Pick exactly 2 verbs
  
  // If we don't have enough incomplete/unmastered verbs, fall back to just unmastered
  if (remainingVerbs.length < 2) {
    const unmasteredVerbs = verbos()
      .filter(verbData => !isVerbMastered(progress, verbData.infinitivo, selectedTense))
      .slice(0, 2 - remainingVerbs.length);
    
    remainingVerbs.push(...unmasteredVerbs);
  }
  
  // If we still don't have enough, include any verbs as a last resort
  if (remainingVerbs.length < 2) {
    const anyVerbs = verbos()
      .slice(0, 2 - remainingVerbs.length);
    
    remainingVerbs.push(...anyVerbs);
  }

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
 * @param userId - The user ID to load progress for, defaults to "user123"
 * @param forceRefresh - Whether to bypass any caching and force a fresh load, defaults to false
 */
export async function loadProgressWithSync(userId: string = "user123", forceRefresh: boolean = false): Promise<Progress> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : '');

  try {
    // Add a cache-busting query parameter if forceRefresh is true
    const cacheParam = forceRefresh ? `?t=${Date.now()}` : '';
    const response = await fetch(`${baseUrl}/api/progress${cacheParam}`);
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

/**
 * Marks verbs as completed based on quiz results.
 * If a user achieves 90% or higher success rate in a single quiz session,
 * the verb is marked as completed regardless of total attempts.
 */
export async function markVerbsCompleteFromQuiz(
  quizResults: { 
    verbs: string[]; 
    tense: string; 
    totalQuestions: number; 
    correctAnswers: number;
  }
): Promise<void> {
  const { verbs, tense, totalQuestions, correctAnswers } = quizResults;
  
  // Calculate success rate for this quiz
  const successRate = correctAnswers / totalQuestions;
  
  // Only proceed if success rate is at least 90%
  if (successRate < 0.9) {
    return;
  }
  
  // Load current progress
  const progress = await loadProgressWithSync();
  let progressUpdated = false;
  
  // Mark each verb as completed without resetting progress
  for (const verb of verbs) {
    // If the verb entry exists, update the completion status and ensure mastery criteria are met
    if (progress[verb] && progress[verb][tense]) {
      // Only update if not already completed
      if (!progress[verb][tense].completed) {
        progress[verb][tense].completed = true;
        progress[verb][tense].completedAt = new Date().toISOString();
        
        // Check if the verb meets mastery criteria (10+ attempts, 80%+ success)
        const attempts = progress[verb][tense].attempts;
        const successes = progress[verb][tense].successes;
        const totalAttempts = Object.values(attempts).reduce((sum, count) => sum + count, 0);
        const totalSuccesses = Object.values(successes).reduce((sum, count) => sum + count, 0);
        
        // If it doesn't meet mastery criteria, supplement with synthetic data
        if (totalAttempts < 10 || (totalAttempts > 0 && totalSuccesses / totalAttempts < 0.8)) {
          // Add synthetic attempts to reach 10 total with 90% success rate
          const neededAttempts = Math.max(0, 10 - totalAttempts);
          const neededSuccesses = Math.max(0, Math.ceil(10 * 0.9) - totalSuccesses);
          
          if (neededAttempts > 0) {
            // Distribute the needed attempts across persons
            const persons: (keyof PersonCounts)[] = ['yo', 'tu', 'ud', 'nosotros', 'vosotros', 'uds'];
            let remainingAttempts = neededAttempts;
            let remainingSuccesses = neededSuccesses;
            
            for (const person of persons) {
              if (remainingAttempts <= 0) break;
              
              const addAttempts = Math.min(remainingAttempts, Math.ceil(remainingAttempts / (persons.length - persons.indexOf(person))));
              const addSuccesses = Math.min(remainingSuccesses, addAttempts);
              
              progress[verb][tense].attempts[person] = (attempts[person] || 0) + addAttempts;
              progress[verb][tense].successes[person] = (successes[person] || 0) + addSuccesses;
              
              remainingAttempts -= addAttempts;
              remainingSuccesses -= addSuccesses;
            }
          }
        }
        
        progressUpdated = true;
      }
    } 
    // If the verb or tense doesn't exist, create minimal entry with completed status
    else {
      if (!progress[verb]) {
        progress[verb] = {};
      }
      
      if (!progress[verb][tense]) {
        // Initialize with synthetic data that meets mastery criteria (10+ attempts, 90%+ success)
        const syntheticPersonCounts: PersonCounts = {
          yo: 2,
          tu: 2,
          ud: 2,
          nosotros: 2,
          vosotros: 1,
          uds: 1
        }; // Total: 10 attempts
        
        const syntheticSuccesses: PersonCounts = {
          yo: 2,
          tu: 2,
          ud: 2,
          nosotros: 2,
          vosotros: 1,
          uds: 0
        }; // Total: 9 successes (90% success rate)
        
        progress[verb][tense] = {
          attempts: { ...syntheticPersonCounts },
          successes: { ...syntheticSuccesses },
          completed: true,
          completedAt: new Date().toISOString()
        };
        
        progressUpdated = true;
      }
    }
  }
  
  // Save progress if any changes were made
  if (progressUpdated) {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "";
    try {
      const res = await fetch(`${baseUrl}/api/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress }),
      });
      
      if (!res.ok) {
        throw new Error("Failed to update completion status");
      }
    } catch (error) {
      console.error("Failed to update completion status:", error);
    }
  }
}

/**
 * Gets all mastered verbs directly from the progress data.
 * This function searches through all verbs in the progress data
 * and checks which ones are mastered or completed in any tense.
 */
export async function getAllMasteredVerbs(): Promise<{
  verb: string;
  mastered: Record<keyof Indicativo<Forms>, boolean>;
  completed: Record<keyof Indicativo<Forms>, boolean>;
}[]> {
  // Load progress data
  const progress = await loadProgressWithSync("user123", true);
  const result: {
    verb: string;
    mastered: Record<keyof Indicativo<Forms>, boolean>;
    completed: Record<keyof Indicativo<Forms>, boolean>;
  }[] = [];
  
  // Get all verbs from the progress data
  const progressVerbs = Object.keys(progress);
  
  for (const verb of progressVerbs) {
    const verbProgress = progress[verb];
    if (!verbProgress) continue;
    
    const mastered: Record<keyof Indicativo<Forms>, boolean> = {} as Record<keyof Indicativo<Forms>, boolean>;
    const completed: Record<keyof Indicativo<Forms>, boolean> = {} as Record<keyof Indicativo<Forms>, boolean>;
    let isMasteredInAnyTense = false;
    let isCompletedInAnyTense = false;
    
    // Check each tense for this verb
    for (const tense of Object.keys(verbProgress) as Array<keyof Indicativo<Forms>>) {
      const tenseProgress = verbProgress[tense];
      if (!tenseProgress) continue;
      
      // Check if mastered (10+ attempts with 80%+ success rate)
      const attempts = tenseProgress.attempts;
      const successes = tenseProgress.successes;
      
      const totalAttempts = Object.values(attempts).reduce((sum, count) => sum + count, 0) || 0;
      const totalSuccesses = Object.values(successes).reduce((sum, count) => sum + count, 0) || 0;
      
      const isMastered = totalAttempts >= 10 && totalSuccesses / totalAttempts >= 0.8;
      const isCompleted = tenseProgress.completed || false;
      
      mastered[tense] = isMastered;
      completed[tense] = isCompleted;
      
      if (isMastered) isMasteredInAnyTense = true;
      if (isCompleted) isCompletedInAnyTense = true;
    }
    
    // Only add verbs that are mastered or completed in at least one tense
    if (isMasteredInAnyTense || isCompletedInAnyTense) {
      result.push({
        verb,
        mastered,
        completed
      });
    }
  }
  
  return result;
}
