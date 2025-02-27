"use client";
import { useState, useEffect } from "react";
import {
  generateQuestionsForTense,
  getAvailableVerbs,
} from "@/lib/generateQuestions";
import { fetchExample } from "@/lib/generateExample";
import QuizSection from "../QuizSection";
import styles from "./Home.module.css";

const tenses = ["presente", "preterito", "imperfecto", "futuro"];

export default function Home() {
  const [selectedTense, setSelectedTense] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [availableVerbs, setAvailableVerbs] = useState([]);
  const [selectedVerbs, setSelectedVerbs] = useState([]);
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

  const handlePickTense = (tense) => {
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
          .map((v) => v.infinitive);
    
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
      const qs = await generateQuestionsForTense(selectedTense, selectedVerbs);

      const questionsWithExamples = await Promise.all(
        qs.map(async (question) => {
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
      const questionsWithExamples = await Promise.all(
        qs.map(async (question) => {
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

  const toggleVerbSelection = (verb, isMastered) => {
    // Allow selecting any verb, including mastered ones
    setSelectedVerbs((prev) => {
      if (prev.includes(verb)) {
        return prev.filter((v) => v !== verb);
      }
      if (prev.length >= maxSelectableVerbs) {
        return prev;
      }
      return [...prev, verb];
    });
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
        title={selectedTense}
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
            <p>Congratulations! You've mastered all available verbs in this tense.</p>
            <p>You can still review the mastered verbs or try another tense.</p>
          </div>
          <div className={styles.verbGrid}>
            {masteredVerbs.map(({ id, infinitive, isMastered }) => (
              <button
                key={id}
                className={`${styles.verbButton} ${styles.mastered} ${selectedVerbs.includes(infinitive) ? styles.selected : ""}`}
                onClick={() => toggleVerbSelection(infinitive, isMastered)}
              >
                {infinitive}
                <span className={styles.masteredBadge}>✓</span>
              </button>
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
                <button
                  key={id}
                  className={`${styles.verbButton} 
                    ${selectedVerbs.includes(infinitive) ? styles.selected : ""} 
                    ${isMastered ? styles.mastered : ""}`}
                  onClick={() => toggleVerbSelection(infinitive, isMastered)}
                  disabled={
                    // Remove the isMastered condition to allow selecting mastered verbs
                    (!selectedVerbs.includes(infinitive) &&
                      selectedVerbs.length >= maxSelectableVerbs)
                  }
                >
                  {infinitive}
                  {isMastered && (
                    <span className={styles.masteredBadge}>✓</span>
                  )}
                </button>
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
      <h1 className={styles.title}>Spanish Verb Conjugation</h1>
      <div className={styles.grid}>
        {tenses.map((tense) => (
          <button
            key={tense}
            className={styles.tenseButton}
            onClick={() => handlePickTense(tense)}
          >
            {tense.charAt(0).toUpperCase() + tense.slice(1)}
          </button>
        ))}
      </div>
    </main>
  );
}
