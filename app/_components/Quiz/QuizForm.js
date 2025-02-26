"use client";
import { useState, useRef, useEffect } from "react";
import styles from "./Quiz.module.css";
import { useKeyboard } from './KeyboardContext';

export function QuizForm({ onSubmit, onNext, isSubmitted, isCorrect }) {
  const [userAnswer, setUserAnswer] = useState("");
  const inputRef = useRef(null);
  const formRef = useRef(null);
  const { isKeyboardVisible, notifyInputFocused } = useKeyboard();

  // Handle input focus
  const handleFocus = () => {
    // Add a small delay to ensure the keyboard has time to appear
    setTimeout(() => {
      // Scroll to position the input in view
      if (inputRef.current) {
        inputRef.current.scrollIntoView({ 
          behavior: 'smooth', 
          block: 'center'
        });
      }
      
      // Notify other components that input is focused
      notifyInputFocused();
    }, 300);
  };

  // Handle input blur (unfocus)
  const handleBlur = () => {
    // Scroll back to show the full question when keyboard is dismissed
    setTimeout(() => {
      // Only scroll if keyboard is no longer visible
      if (!isKeyboardVisible && formRef.current) {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }
    }, 300);
  };

  // Listen for keyboard visibility changes
  useEffect(() => {
    if (!isKeyboardVisible) {
      // When keyboard is dismissed, scroll to show the full question
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  }, [isKeyboardVisible]);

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
        ref={formRef}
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
          ref={inputRef}
          type="text"
          className={styles.input}
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value)}
          onFocus={handleFocus}
          onBlur={handleBlur}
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
