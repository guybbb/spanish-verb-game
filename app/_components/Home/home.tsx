"use client";
import { useState, useEffect, useRef } from "react";
import {
  generateQuestionsForTense,
  getAvailableVerbs,
  toggleVerbMastery,
  getVerbInfo,
  StdQuestion,
  CongratulationsMsg,
  getAllMasteredVerbs
} from "@/lib/generateQuestions";
import { fetchExample } from "@/lib/generateExample";
import QuizSection from "../QuizSection";
import { ConjugationModal } from "../ConjugationModal";
import styles from "./Home.module.css";
import { ExampleData } from "../Quiz/ExampleSection";

// Import the Indicativo and Forms types from the verbos package
import type { Indicativo, Forms } from "verbos";

// Define the valid tense types based on the Indicativo type
type TenseName = keyof Indicativo<Forms>;

const tenses: TenseName[] = ["presente", "preterito", "imperfecto", "futuro"] as TenseName[];

interface Verb {
  id: string;
  infinitive: string;
  isMastered: boolean;
  isCompleted?: boolean;
  tenses?: TenseName[];
}

// Define stronger types for question objects
interface Question {
  verb: string;
  ver_inf: string;
  person: string;
  tense: string;
  correctAnswer: string;
  exampleData: ExampleData;
  translation?: string;
  questionText?: string;
}

interface ApiQuestion {
  verb: string;
  ver_inf: string;
  person: string;
  tense: TenseName;
  correctAnswer: string;
  translation?: string;
  questionText?: string;
}

// Type guard to check if an object is a StdQuestion (copied from generateQuestions.ts)
function isStdQuestion(obj: any): obj is StdQuestion {
  return obj && 
         typeof obj.verb === 'string' && 
         typeof obj.person === 'string' && 
         typeof obj.tense === 'string' && 
         typeof obj.correctAnswer === 'string' && 
         typeof obj.questionText === 'string' &&
         typeof obj.translation === 'string';
}

export default function Home() {
  const [selectedTense, setSelectedTense] = useState<TenseName | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [availableVerbs, setAvailableVerbs] = useState<Verb[]>([]);
  const [selectedVerbs, setSelectedVerbs] = useState<string[]>([]);
  const [showVerbSelector, setShowVerbSelector] = useState(false);
  const [maxSelectableVerbs, setMaxSelectableVerbs] = useState(2);
  const [conjugationVerb, setConjugationVerb] = useState<string | null>(null);
  const [showQuiz, setShowQuiz] = useState(false);
  const [activeVerbs, setActiveVerbs] = useState<string[]>([]);
  const [showMasteredVerbs, setShowMasteredVerbs] = useState(false);
  const [masteredVerbsList, setMasteredVerbsList] = useState<Verb[]>([]);
  const mainRef = useRef<HTMLElement | null>(null);
  
  // Calculate counts
  const unmasteredVerbs = availableVerbs.filter(v => !v.isMastered);
  const masteredVerbs = availableVerbs.filter(v => v.isMastered);
  
  // Adjust max selectable verbs based on unmastered count
  useEffect(() => {
    // If few unmastered verbs available, lower the required selection count
    const unmasteredCount = unmasteredVerbs.length;
    setMaxSelectableVerbs(unmasteredCount >= 2 ? 2 : Math.max(1, unmasteredCount));
  }, [unmasteredVerbs.length]);

  useEffect(() => {
    if (!showQuiz) {
      return;
    }

    if (typeof window === "undefined") {
      return;
    }

    const mainElement = mainRef.current;
    if (!mainElement) {
      return;
    }

    const userAgent = window.navigator.userAgent || window.navigator.vendor || "";
    const isIOS = /iPad|iPhone|iPod/.test(userAgent);
    const isSafari = /Safari/.test(userAgent) && !/CriOS|FxiOS|Chrome/.test(userAgent);

    if (!(isIOS && isSafari)) {
      return;
    }

    const handleFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.matches('[data-quiz-input]')) {
        return;
      }

      requestAnimationFrame(() => {
        if (mainRef.current) {
          mainRef.current.scrollIntoView({ block: "start", behavior: "smooth" });
        }
      });
    };

    document.addEventListener("focusin", handleFocus);

    return () => {
      document.removeEventListener("focusin", handleFocus);
    };
  }, [showQuiz]);

  const handlePickTense = (tense: TenseName) => {
    setSelectedTense(tense);
    setIsLoading(true);
    
    getAvailableVerbs(tense)
      .then(verbs => {
        setAvailableVerbs(verbs);
        
        // Select first N unmastered verbs by default (up to max)
        const unmasteredVerbs = verbs.filter((v) => !v.isMastered);
        const defaultCount = Math.min(unmasteredVerbs.length, maxSelectableVerbs);
        const defaultSelected = unmasteredVerbs
          .slice(0, defaultCount)
          .map((v) => v.id);
    
        setSelectedVerbs(defaultSelected);
      })
      .catch(error => {
        console.error("Failed to fetch verbs:", error);
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const handleStartLesson = async () => {
    if (!selectedTense || selectedVerbs.length === 0) {
      return;
    }
    
    setIsLoading(true);
    
    try {
      // Refresh available verbs to ensure we have the latest data
      const currentAvailableVerbs = await getAvailableVerbs(selectedTense);
      
      // Convert selected IDs to infinitives for the API call
      const selectedInfinitives = selectedVerbs
        .map(id => currentAvailableVerbs.find(v => v.id === id)?.infinitive)
        .filter((infinitive): infinitive is string => infinitive !== undefined);
      
      if (selectedInfinitives.length === 0) {
        console.error('No valid infinitives found for selected verbs. This may happen if verbs were removed from the selection after mastery status changes.');
        alert('Some selected verbs are no longer available. Please reselect your verbs.');
        setIsLoading(false);
        
        // Refresh the available verbs and reset selection
        setAvailableVerbs(currentAvailableVerbs);
        setSelectedVerbs([]);
        return;
      }
      
      // Generate questions for the selected verbs
      const apiQuestions = await generateQuestionsForTense(selectedTense, selectedInfinitives);
      
      // Filter out any congratulations messages, we only want questions
      const stdQuestions = apiQuestions.filter(isStdQuestion);
      
      // Transform API questions into the Question type with examples
      const questionsWithExamples = await Promise.all(
        stdQuestions.map(async (q) => {
          try {
            // Fetch example for this verb and tense
            const exampleData = await fetchExample({
              verb: q.verb,
              person: q.person,
              tense: q.tense
            });
            
            // Return the question with the example data
            return {
              verb: q.verb,
              ver_inf: q.ver_inf,
              person: q.person,
              tense: q.tense,
              correctAnswer: q.correctAnswer,
              translation: q.translation,
              questionText: q.questionText,
              exampleData
            };
          } catch (error) {
            console.error("Error fetching example:", error);
            
            // If we can't get an example, return a question with empty example
            return {
              verb: q.verb,
              ver_inf: q.ver_inf,
              person: q.person,
              tense: q.tense,
              correctAnswer: q.correctAnswer,
              translation: q.translation,
              questionText: q.questionText,
              exampleData: { sentence: "", wordTranslations: {} }
            };
          }
        })
      );
      
      setQuestions(questionsWithExamples);
      
      // Store selected verb infinitives for stats tracking
      setActiveVerbs(selectedInfinitives);
      
      // Show the quiz
      setShowQuiz(true);
    } catch (error) {
      console.error("Error generating lesson:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAutoSelect = async () => {
    setIsLoading(true);
    try {
      const qs = await generateQuestionsForTense(selectedTense);
      
      // Type guard for empty or invalid results
      if (qs.length === 0 || 'questionText' in qs[0] && !('verb' in qs[0])) {
        setQuestions([]);
        setIsLoading(false);
        return;
      }

      // We can now safely treat qs as ApiQuestion[]
      const apiQuestions = qs as ApiQuestion[];
      
      const questionsWithExamples = await Promise.all(
        apiQuestions.map(async (question) => {
          const exampleData = await fetchExample({
            verb: question.verb,
            person: question.person,
            tense: question.tense,
          });
          return { 
            verb: question.verb,
            ver_inf: question.ver_inf,
            person: question.person,
            tense: question.tense,
            correctAnswer: question.correctAnswer,
            translation: question.translation,
            questionText: question.questionText,
            exampleData 
          } as Question;
        })
      );
      
      setQuestions(questionsWithExamples);
      
      // Extract verb infinitives from the generated questions for tracking
      const verbInfinitives = Array.from(new Set(apiQuestions.map(q => 
        availableVerbs.find(v => v.id === q.verb)?.infinitive || q.verb
      )));
      setActiveVerbs(verbInfinitives);
      
      // Show the quiz
      setShowQuiz(true);
    } catch (error) {
      console.error("Failed to generate lesson:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVerbSelection = (id: string, isMastered: boolean) => {
    // Allow selecting any verb, including mastered ones
    setSelectedVerbs((prev) => {
      if (prev.includes(id)) {
        return prev.filter((v) => v !== id);
      }
      if (prev.length >= maxSelectableVerbs) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const toggleMasteryStatus = async (verb: string, isMastered: boolean) => {
    if (!selectedTense) return;
    
    setIsLoading(true);
    try {
      // Get the infinitive form for the verb ID
      const verbInfo = availableVerbs.find(v => v.id === verb);
      if (!verbInfo) {
        throw new Error("Verb not found");
      }
      
      // Toggle the mastery status
      await toggleVerbMastery(
        verbInfo.infinitive,
        selectedTense, 
        !isMastered
      );
      
      // Refresh the verbs list to reflect the updated status
      const updatedVerbs = await getAvailableVerbs(selectedTense);
      setAvailableVerbs(updatedVerbs);
      
      // Adjust selected verbs to avoid deselecting verbs when toggling mastery
      const stillAvailableSelected = selectedVerbs.filter(id => 
        updatedVerbs.some(v => v.id === id)
      );
      setSelectedVerbs(stillAvailableSelected);
    } catch (error) {
      console.error("Failed to toggle mastery status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Close conjugation modal handler
  const handleCloseConjugationModal = () => {
    setConjugationVerb(null);
  };

  // Show conjugation modal handler
  const handleShowConjugation = (verbInfinitive: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConjugationVerb(verbInfinitive);
  };

  // Function to handle closing the quiz and refreshing the verb list
  const handleCloseQuiz = async () => {
    setShowQuiz(false);
    setActiveVerbs([]);
    setSelectedTense(null);
    setSelectedVerbs([]);
    setShowVerbSelector(false);
  };

  // New function to fetch all mastered verbs
  const fetchAllMasteredVerbs = async () => {
    setIsLoading(true);
    try {
      // Get all mastered verbs directly from progress data
      const masteredVerbsData = await getAllMasteredVerbs();
      
      if (masteredVerbsData.length === 0) {
        setMasteredVerbsList([]);
        return;
      }
      
      // Get verb details directly from verbos library (not limited to first 50)
      const { verbos } = await import("verbos");
      const allVerbosData = verbos();
      
      // Create a map for quick lookup of verb details
      const verbDetailsMap = new Map<string, any>();
      allVerbosData.forEach(verb => {
        verbDetailsMap.set(verb.infinitivo, verb);
      });
      
      // Convert mastered verbs data to Verb objects
      const result: Verb[] = [];
      
      for (const masteredVerb of masteredVerbsData) {
        // Collect tenses where the verb is mastered or completed
        const relevantTenses: TenseName[] = [];
        
        for (const tense of tenses) {
          if (masteredVerb.mastered[tense] || masteredVerb.completed[tense]) {
            relevantTenses.push(tense);
          }
        }
        
        // Get the verb details from verbos library
        const verbData = verbDetailsMap.get(masteredVerb.verb);
        
        if (verbData) {
          // Create a Verb object with the correct structure
          result.push({
            id: verbData.id,
            infinitive: verbData.infinitivo,
            isMastered: Object.values(masteredVerb.mastered).some(v => v),
            isCompleted: Object.values(masteredVerb.completed).some(v => v),
            tenses: relevantTenses
          });
        } else {
          // If not found in verbos (rare case), create a minimal entry
          result.push({
            id: masteredVerb.verb,
            infinitive: masteredVerb.verb,
            isMastered: Object.values(masteredVerb.mastered).some(v => v),
            isCompleted: Object.values(masteredVerb.completed).some(v => v),
            tenses: relevantTenses
          });
        }
      }
      
      setMasteredVerbsList(result);
    } catch (error) {
      console.error("Failed to fetch mastered verbs:", error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Function to view mastered verbs
  const handleViewMasteredVerbs = () => {
    fetchAllMasteredVerbs();
    setShowMasteredVerbs(true);
  };
  
  // Function to return to main screen
  const handleBackFromMastered = () => {
    setShowMasteredVerbs(false);
  };

  if (isLoading) {
    return (
      <main ref={mainRef} data-home-main className={styles.container}>
        <h2>Loading...</h2>
      </main>
    );
  }

  if (questions.length > 0) {
    // Get verb info for each verb
    const verbsInfo = questions.map(q => ({
      verb: q.verb,
      info: getVerbInfo(q.verb)
    }));
    
    // Create a unique list of verbs
    const uniqueVerbs = Array.from(new Set(verbsInfo.map(v => v.verb)));
    
    // Create the title info
    const verbTypes = uniqueVerbs.map(verb => {
      const info = verbsInfo.find(v => v.verb === verb)?.info;
      return `${verb} (${info?.isRegular ? 'regular' : 'irregular'} ${info?.type}-verb)`;
    });
    
    if (showQuiz) {
      return (
        <>
          <main
            ref={mainRef}
            data-home-main
            className={styles.quizActive}
          >
            <QuizSection
              title={`${selectedTense} - ${verbTypes.join(', ')}`}
              questions={questions}
              onChangeTense={handleCloseQuiz}
            />
          </main>
          {conjugationVerb && (
            <ConjugationModal 
              verb={conjugationVerb} 
              onClose={handleCloseConjugationModal} 
            />
          )}
        </>
      );
    }

    return (
      <>
        <main ref={mainRef} data-home-main className={styles.container}>
          <h2 className={styles.title}>Choose Your Practice Mode</h2>
          <div className={styles.modeSelection}>
            <button
              className={`${styles.modeButton} ${styles.autoButton}`}
              onClick={handleAutoSelect}
            >
              Start with {maxSelectableVerbs} recommended verb{maxSelectableVerbs !== 1 ? 's' : ''}
            </button>
            <div className={styles.divider}>
              <span>or</span>
            </div>
            <button
              className={`${styles.modeButton} ${styles.customButton}`}
              onClick={() => setShowVerbSelector(true)}
            >
              Select specific verbs
            </button>
          </div>
          {showVerbSelector && (
            <>            
              <div className={styles.verbGrid}>
                {availableVerbs.map(({ id, infinitive, isMastered, isCompleted }) => (
                  <div 
                    key={id}
                    className={styles.verbContainer}
                  >
                    <button
                      className={`${styles.verbButton} 
                        ${selectedVerbs.includes(id) ? styles.selected : ""} 
                        ${isMastered ? styles.mastered : ""}
                        ${isCompleted ? styles.completed : ""}`}
                      onClick={() => toggleVerbSelection(id, isMastered)}
                      disabled={
                        (!selectedVerbs.includes(id) &&
                          selectedVerbs.length >= maxSelectableVerbs)
                      }
                    >
                      <span className={styles.verbName}>{infinitive}</span>
                      <span className={styles.verbTypeIndicator}>
                        {getVerbInfo(infinitive).isRegular ? 'R' : 'I'}
                      </span>
                      {isMastered && (
                        <span className={styles.masteredBadge}>✓</span>
                      )}
                      {isCompleted && (
                        <span className={styles.completedBadge}>★</span>
                      )}
                    </button>
                    <div className={styles.verbButtonActions}>
                      <button 
                        className={styles.masteryToggle}
                        onClick={() => toggleMasteryStatus(id, isMastered)}
                        title={isMastered ? "Mark as not mastered" : "Mark as mastered"}
                        aria-label={isMastered ? "Mark as not mastered" : "Mark as mastered"}
                      >
                        {isMastered ? "🔄" : "✓"}
                      </button>
                      <button 
                        className={styles.conjugationLink}
                        onClick={(e) => handleShowConjugation(infinitive, e)}
                        title="View all conjugations"
                        aria-label={`View all conjugations for ${infinitive}`}
                      >
                        👁️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.actions}>
                <button
                  className={styles.startButton}
                  onClick={handleStartLesson}
                  disabled={selectedVerbs.length === 0}
                >
                  Start Practice ({selectedVerbs.length}/{maxSelectableVerbs} verb{maxSelectableVerbs !== 1 ? 's' : ''})
                </button>
              </div>
            </>
          )}
          <button
            className={styles.backButton}
            onClick={() => {
              setSelectedTense(null);
              setSelectedVerbs([]);
              setShowVerbSelector(false);
            }}
          >
            Back to Tense Selection
          </button>
        </main>
        {conjugationVerb && (
          <ConjugationModal 
            verb={conjugationVerb} 
            onClose={handleCloseConjugationModal} 
          />
        )}
      </>
    );
  }

  if (selectedTense && availableVerbs.length > 0) {
    // Special case: all verbs are mastered
    if (unmasteredVerbs.length === 0) {
      return (
        <>
          <main ref={mainRef} data-home-main className={styles.container}>
            <h2 className={styles.title}>Choose Your Practice Mode</h2>
            <div className={styles.allMasteredMessage}>
              <p>Congratulations! You have mastered all available verbs in this tense.</p>
              <p>You can still review the mastered verbs or try another tense.</p>
            </div>
            <div className={styles.verbGrid}>
              {masteredVerbs.map(({ id, infinitive, isMastered, isCompleted }) => (
                <div 
                  key={id}
                  className={styles.verbContainer}
                >
                  <button
                    className={`${styles.verbButton} ${styles.mastered} ${selectedVerbs.includes(id) ? styles.selected : ""} ${isCompleted ? styles.completed : ""}`}
                    onClick={() => toggleVerbSelection(id, isMastered)}
                  >
                    <span className={styles.verbName}>{infinitive}</span>
                    <span className={styles.verbTypeIndicator}>
                      {getVerbInfo(infinitive).isRegular ? 'R' : 'I'}
                    </span>
                    <span className={styles.masteredBadge}>✓</span>
                    {isCompleted && (
                      <span className={styles.completedBadge}>★</span>
                    )}
                  </button>
                  <div className={styles.verbButtonActions}>
                    <button 
                      className={styles.masteryToggle}
                      onClick={() => toggleMasteryStatus(id, isMastered)}
                      title="Mark as not mastered"
                      aria-label="Mark as not mastered"
                    >
                      🔄
                    </button>
                    <button 
                      className={styles.conjugationLink}
                      onClick={(e) => handleShowConjugation(infinitive, e)}
                      title="View all conjugations"
                      aria-label={`View all conjugations for ${infinitive}`}
                    >
                      👁️
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.actions}>
              <button
                className={styles.startButton}
                onClick={handleStartLesson}
                disabled={selectedVerbs.length === 0}
              >
                Start Practice ({selectedVerbs.length}/{maxSelectableVerbs} verb{maxSelectableVerbs !== 1 ? 's' : ''})
              </button>
            </div>
            <button
              className={styles.backButton}
              onClick={() => {
                setSelectedTense(null);
                setSelectedVerbs([]);
                setShowVerbSelector(false);
              }}
            >
              Back to Tense Selection
            </button>
          </main>
          {conjugationVerb && (
            <ConjugationModal 
              verb={conjugationVerb} 
              onClose={handleCloseConjugationModal} 
            />
          )}
        </>
      );
    }

    return (
      <>
        <main ref={mainRef} data-home-main className={styles.container}>
          <h2 className={styles.title}>Choose Your Practice Mode</h2>
          <div className={styles.modeSelection}>
            <button
              className={`${styles.modeButton} ${styles.autoButton}`}
              onClick={handleAutoSelect}
            >
              Start with {maxSelectableVerbs} recommended verb{maxSelectableVerbs !== 1 ? 's' : ''}
            </button>
            <div className={styles.divider}>
              <span>or</span>
            </div>
            <button
              className={`${styles.modeButton} ${styles.customButton}`}
              onClick={() => setShowVerbSelector(true)}
            >
              Select specific verbs
            </button>
          </div>
          {showVerbSelector && (
            <>            
              <div className={styles.verbGrid}>
                {availableVerbs.map(({ id, infinitive, isMastered, isCompleted }) => (
                  <div 
                    key={id}
                    className={styles.verbContainer}
                  >
                    <button
                      className={`${styles.verbButton} 
                        ${selectedVerbs.includes(id) ? styles.selected : ""} 
                        ${isMastered ? styles.mastered : ""}
                        ${isCompleted ? styles.completed : ""}`}
                      onClick={() => toggleVerbSelection(id, isMastered)}
                      disabled={
                        (!selectedVerbs.includes(id) &&
                          selectedVerbs.length >= maxSelectableVerbs)
                      }
                    >
                      <span className={styles.verbName}>{infinitive}</span>
                      <span className={styles.verbTypeIndicator}>
                        {getVerbInfo(infinitive).isRegular ? 'R' : 'I'}
                      </span>
                      {isMastered && (
                        <span className={styles.masteredBadge}>✓</span>
                      )}
                      {isCompleted && (
                        <span className={styles.completedBadge}>★</span>
                      )}
                    </button>
                    <div className={styles.verbButtonActions}>
                      <button 
                        className={styles.masteryToggle}
                        onClick={() => toggleMasteryStatus(id, isMastered)}
                        title={isMastered ? "Mark as not mastered" : "Mark as mastered"}
                        aria-label={isMastered ? "Mark as not mastered" : "Mark as mastered"}
                      >
                        {isMastered ? "🔄" : "✓"}
                      </button>
                      <button 
                        className={styles.conjugationLink}
                        onClick={(e) => handleShowConjugation(infinitive, e)}
                        title="View all conjugations"
                        aria-label={`View all conjugations for ${infinitive}`}
                      >
                        👁️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.actions}>
                <button
                  className={styles.startButton}
                  onClick={handleStartLesson}
                  disabled={selectedVerbs.length === 0}
                >
                  Start Practice ({selectedVerbs.length}/{maxSelectableVerbs} verb{maxSelectableVerbs !== 1 ? 's' : ''})
                </button>
              </div>
            </>
          )}
          <button
            className={styles.backButton}
            onClick={() => {
              setSelectedTense(null);
              setSelectedVerbs([]);
              setShowVerbSelector(false);
            }}
          >
            Back to Tense Selection
          </button>
        </main>
        {conjugationVerb && (
          <ConjugationModal 
            verb={conjugationVerb} 
            onClose={handleCloseConjugationModal} 
          />
        )}
      </>
    );
  }

  if (!selectedTense && !showMasteredVerbs) {
    return (
      <main ref={mainRef} data-home-main className={styles.container}>
        <h2 className={styles.title}>Choose a Tense to Practice</h2>
        <div className={styles.tenseGrid}>
          {tenses.map((tense) => (
            <button
              key={tense}
              className={`${styles.tenseButton} ${styles[tense]}`}
              onClick={() => handlePickTense(tense)}
            >
              {tense}
            </button>
          ))}
        </div>
        <div className={styles.masteredVerbsSection}>
          <button
            className={styles.masteredVerbsButton}
            onClick={handleViewMasteredVerbs}
          >
            View Mastered Verbs
          </button>
        </div>
      </main>
    );
  }

  if (showMasteredVerbs) {
    // Create a flat list of verb-tense combinations
    const verbTenseCombinations: Array<{
      verb: Verb;
      tense: TenseName;
      key: string;
    }> = [];
    
    masteredVerbsList.forEach(verb => {
      verb.tenses?.forEach(tense => {
        verbTenseCombinations.push({
          verb,
          tense,
          key: `${verb.id}-${tense}`
        });
      });
    });
    
    // Sort by verb name for consistent ordering
    verbTenseCombinations.sort((a, b) => a.verb.infinitive.localeCompare(b.verb.infinitive));
    
    const hasMasteredVerbs = verbTenseCombinations.length > 0;
    
    return (
      <main ref={mainRef} data-home-main className={styles.container}>
        <h2 className={styles.title}>Mastered Verbs</h2>
        
        {!hasMasteredVerbs ? (
          <div className={styles.emptyState}>
            <p>You haven't mastered any verbs yet. Start practicing to master verbs!</p>
          </div>
        ) : (
          <>
            <div className={styles.masteredVerbsInfo}>
              <p>Here are all the verbs you've mastered or completed across different tenses.</p>
              <p>Click on a verb to practice it again or use the controls to manage its status.</p>
            </div>
            
            <div className={styles.masteredList}>
              {verbTenseCombinations.map(({ verb, tense, key }) => (
                <div key={key} className={styles.masteredListItem}>
                  <div className={styles.verbInfo}>
                    <span className={styles.verbName}>
                      {verb.infinitive}
                      <span className={styles.tenseTag}>{tense}</span>
                    </span>
                    <div className={styles.verbMeta}>
                      <span className={styles.verbType}>
                        {getVerbInfo(verb.infinitive).isRegular ? 'Regular' : 'Irregular'}
                      </span>
                      {verb.isMastered && <span className={styles.masteredBadge}>✓</span>}
                      {verb.isCompleted && <span className={styles.completedBadge}>★</span>}
                    </div>
                  </div>
                  
                  <div className={styles.verbActions}>
                    <button 
                      className={styles.practiceButton}
                      onClick={() => {
                        // Set up to generate a quiz for this verb in this tense
                        setSelectedTense(tense);
                        setShowMasteredVerbs(false);
                        
                        // Start practice with just this verb
                        setIsLoading(true);
                        const startPractice = async () => {
                          try {
                            // Generate questions for just this verb
                            const apiQuestions = await generateQuestionsForTense(tense, [verb.infinitive]);
                            
                            // Filter out any congratulations messages
                            const stdQuestions = apiQuestions.filter(isStdQuestion);
                            
                            // Get examples
                            const questionsWithExamples = await Promise.all(
                              stdQuestions.map(async (q) => {
                                try {
                                  const exampleData = await fetchExample({
                                    verb: q.verb,
                                    person: q.person,
                                    tense: q.tense
                                  });
                                  
                                  return {
                                    verb: q.verb,
                                    ver_inf: q.ver_inf,
                                    person: q.person,
                                    tense: q.tense,
                                    correctAnswer: q.correctAnswer,
                                    translation: q.translation,
                                    questionText: q.questionText,
                                    exampleData
                                  };
                                } catch (error) {
                                  console.error("Error fetching example:", error);
                                  return {
                                    verb: q.verb,
                                    ver_inf: q.ver_inf,
                                    person: q.person,
                                    tense: q.tense,
                                    correctAnswer: q.correctAnswer,
                                    translation: q.translation,
                                    questionText: q.questionText,
                                    exampleData: { sentence: "", wordTranslations: {} }
                                  };
                                }
                              })
                            );
                            
                            setQuestions(questionsWithExamples);
                            setActiveVerbs([verb.infinitive]);
                            setShowQuiz(true);
                          } catch (error) {
                            console.error("Error starting practice:", error);
                          } finally {
                            setIsLoading(false);
                          }
                        };
                        
                        startPractice();
                      }}
                      title={`Practice ${verb.infinitive} in ${tense} tense`}
                      aria-label={`Practice ${verb.infinitive} in ${tense} tense`}
                    >
                      Practice
                    </button>
                    
                    <button 
                      className={styles.masteryToggle}
                      onClick={() => {
                        // Remove mastery for this specific verb in this tense
                        toggleVerbMastery(verb.infinitive, tense, false)
                          .then(() => {
                            // Refresh the mastered verbs list
                            fetchAllMasteredVerbs();
                          });
                      }}
                      title={`Remove mastered status for ${verb.infinitive} in ${tense}`}
                      aria-label={`Remove mastered status for ${verb.infinitive} in ${tense}`}
                    >
                      🔄
                    </button>
                    
                    <button 
                      className={styles.conjugationLink}
                      onClick={(e) => handleShowConjugation(verb.infinitive, e)}
                      title={`View all conjugations for ${verb.infinitive}`}
                      aria-label={`View all conjugations for ${verb.infinitive}`}
                    >
                      👁️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
        
        <div className={styles.actions}>
          <button
            className={styles.backButton}
            onClick={handleBackFromMastered}
          >
            Back to Main Screen
          </button>
        </div>
        
        {conjugationVerb && (
          <ConjugationModal 
            verb={conjugationVerb} 
            onClose={handleCloseConjugationModal} 
          />
        )}
      </main>
    );
  }

  return (
    <main ref={mainRef} data-home-main className={styles.container}>
      <h2 className={styles.title}>Choose a Tense to Practice</h2>
      <div className={styles.tenseGrid}>
        {tenses.map((tense) => (
          <button
            key={tense}
            className={`${styles.tenseButton} ${styles[tense]}`}
            onClick={() => handlePickTense(tense)}
          >
            {tense}
          </button>
        ))}
      </div>
    </main>
  );
} 
