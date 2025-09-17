"use client";
import { useState, useEffect } from "react";
import styles from "./Quiz.module.css";
import { QuizQuestion } from "./ExampleSection";

interface QuizFormProps {
  question: QuizQuestion;
  onSubmit: (userAnswer: string) => void;
  onNext: () => void;
  isSubmitted: boolean;
  isCorrect: boolean;
}

export function QuizForm({ question, onSubmit, onNext, isSubmitted, isCorrect }: QuizFormProps) {
  const [userAnswer, setUserAnswer] = useState("");

  // Handle form submission
  const handleSubmit = () => {    
    onSubmit(userAnswer);
  };

  const handleNext = () => {
    onNext();
    setUserAnswer(""); 
  };

  // Global Enter key listener ONLY for CONTINUE state (when input is disabled)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && isSubmitted) {
        e.preventDefault();
        handleNext();
      }
    };

    if (isSubmitted) {
      document.addEventListener('keydown', handleGlobalKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isSubmitted, handleNext]);

  return (
    <section className={styles.answerSection}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!isSubmitted && userAnswer.trim()) {
            handleSubmit();
          } else if (isSubmitted) {
            handleNext();
          }
        }}
      >
        <input
          type="text"
          className={styles.input}
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value)}
          placeholder="Type your answer here"
          disabled={isSubmitted}
          autoComplete="off"      
          autoFocus
          data-quiz-input="true"
        />
        <div className={styles.buttonContainer}>
          <button
            className={`${styles.button} ${
              !isSubmitted
                ? styles.buttonNeutral
                : isCorrect
                ? styles.buttonCorrect
                : styles.buttonWrong
            }`}
            disabled={!isSubmitted && !userAnswer.trim()}
            type="submit"
          >
            {!isSubmitted ? "CHECK" : "CONTINUE"}
          </button>
        </div>
      </form>
    </section>
  );
} 
