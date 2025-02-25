"use client";
import { useState, useEffect } from "react";
import styles from "./Quiz.module.css";

export function QuizForm({ onSubmit, onNext, isSubmitted, isCorrect }) {
  const [userAnswer, setUserAnswer] = useState("");
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Handle keyboard visibility
  useEffect(() => {
    const handleResize = () => {
      // Detect if keyboard is likely visible (window height significantly reduced)
      const isKeyboardOpen = window.innerHeight < window.outerHeight * 0.75;
      setIsKeyboardVisible(isKeyboardOpen);
      
      // Scroll to input when keyboard opens
      if (isKeyboardOpen) {
        setTimeout(() => {
          const inputElement = document.querySelector(`.${styles.input}`);
          if (inputElement) {
            inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleSubmit = () => {    
    onSubmit(userAnswer);
  };

  const handleNext = () => {
    onNext();
    setUserAnswer(""); 
  };

  return (
    <section className={`${styles.answerSection} ${isKeyboardVisible ? styles.keyboardVisible : ''}`}>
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
          autoFocus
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
          >
            {!isSubmitted ? "Submit" : "Continue"}
          </button>
        </div>
      </form>
    </section>
  );
}
