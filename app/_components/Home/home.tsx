"use client";
import { useState, useEffect } from "react";
import {
  generateQuestionsForTense,
  getAvailableVerbs,
  toggleVerbMastery
} from "@/lib/generateQuestions";
import { fetchExample } from "@/lib/generateExample";
import QuizSection from "../QuizSection";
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
}

// Define stronger types for question objects
interface Question {
  verb: string;
  person: string;
  tense: string;
  correctAnswer: string;
  exampleData: ExampleData;
  translation?: string;
  questionText?: string;
}

interface ApiQuestion {
  verb: string;
  person: string;
  tense: TenseName;
  correctAnswer: string;
  translation?: string;
  questionText?: string;
}

export default function Home() {
  const [selectedTense, setSelectedTense] = useState<TenseName | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [availableVerbs, setAvailableVerbs] = useState<Verb[]>([]);
  const [selectedVerbs, setSelectedVerbs] = useState<string[]>([]);
  const [showVerbSelector, setShowVerbSelector] = useState(false);
  const [maxSelectableVerbs, setMaxSelectableVerbs] = useState(2);

  // Calculate counts
  const unmasteredVerbs = availableVerbs.filter(v => !v.isMastered);
  const masteredVerbs = availableVerbs.filter(v => v.isMastered);
  
  // Adjust max selectable verbs based on unmastered count
  useEffect(() => {
    // If few unmastered verbs available, lower the required selection count
    const unmasteredCount = unmasteredVerbs.length;
    setMaxSelectableVerbs(unmasteredCount >= 2 ? 2 : Math.max(1, unmasteredCount));
  }, [unmasteredVerbs.length]);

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
    if (selectedVerbs.length === 0) {
      alert("Please select at least one verb");
      return;
    }

    setIsLoading(true);
    try {
      // Convert selected IDs to infinitives for the API call
      const selectedInfinitives = selectedVerbs.map(id => 
        availableVerbs.find(v => v.id === id)?.infinitive || ''
      ).filter(inf => inf !== '');
      
      const qs = await generateQuestionsForTense(selectedTense, selectedInfinitives);
      
      // Check if we got a congratulations message or regular questions
      if (qs.length === 1 && 'questionText' in qs[0] && !('verb' in qs[0])) {
        // Handle congratulation case
        alert(qs[0].questionText);
        setQuestions([]);
        return;
      }
      
      // We have regular questions - now fetch examples
      const questionsWithExamples = await Promise.all(
        qs.map(async (q) => {
          // We know these are StdQuestions from our check above
          const question = q as Question;
          const exampleData = await fetchExample({
            verb: question.verb,
            person: question.person,
            tense: question.tense,
          });
          return { ...question, exampleData };
        })
      );
      
      setQuestions(questionsWithExamples);
    } catch (error) {
      console.error("Failed to generate lesson:", error);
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
          return { ...question, exampleData } as Question;
        })
      );
      
      setQuestions(questionsWithExamples);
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

  if (isLoading) {
    return (
      <main className={styles.container}>
        <h2>Loading...</h2>
      </main>
    );
  }

  if (questions.length > 0) {
    return (
      <QuizSection
        title={selectedTense!}
        questions={questions}
        onChangeTense={() => {
          setSelectedTense(null);
          setQuestions([]);
          setSelectedVerbs([]);
        }}
      />
    );
  }

  if (selectedTense && availableVerbs.length > 0) {
    // Special case: all verbs are mastered
    if (unmasteredVerbs.length === 0) {
      return (
        <main className={styles.container}>
          <h2 className={styles.title}>Choose Your Practice Mode</h2>
          <div className={styles.allMasteredMessage}>
            <p>Congratulations! You have mastered all available verbs in this tense.</p>
            <p>You can still review the mastered verbs or try another tense.</p>
          </div>
          <div className={styles.verbGrid}>
            {masteredVerbs.map(({ id, infinitive, isMastered }) => (
              <div 
                key={id}
                className={styles.verbContainer}
              >
                <button
                  className={`${styles.verbButton} ${styles.mastered} ${selectedVerbs.includes(id) ? styles.selected : ""}`}
                  onClick={() => toggleVerbSelection(id, isMastered)}
                >
                  {infinitive}
                  <span className={styles.masteredBadge}>✓</span>
                </button>
                <button 
                  className={styles.masteryToggle}
                  onClick={() => toggleMasteryStatus(id, isMastered)}
                  title="Mark as not mastered"
                  aria-label="Mark as not mastered"
                >
                  🔄
                </button>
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
      );
    }

    return (
      <main className={styles.container}>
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
              {availableVerbs.map(({ id, infinitive, isMastered }) => (
                <div 
                  key={id}
                  className={styles.verbContainer}
                >
                  <button
                    className={`${styles.verbButton} 
                      ${selectedVerbs.includes(id) ? styles.selected : ""} 
                      ${isMastered ? styles.mastered : ""}`}
                    onClick={() => toggleVerbSelection(id, isMastered)}
                    disabled={
                      (!selectedVerbs.includes(id) &&
                        selectedVerbs.length >= maxSelectableVerbs)
                    }
                  >
                    {infinitive}
                    {isMastered && (
                      <span className={styles.masteredBadge}>✓</span>
                    )}
                  </button>
                  <button 
                    className={styles.masteryToggle}
                    onClick={() => toggleMasteryStatus(id, isMastered)}
                    title={isMastered ? "Mark as not mastered" : "Mark as mastered"}
                    aria-label={isMastered ? "Mark as not mastered" : "Mark as mastered"}
                  >
                    {isMastered ? "🔄" : "✓"}
                  </button>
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
    );
  }

  return (
    <main className={styles.container}>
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