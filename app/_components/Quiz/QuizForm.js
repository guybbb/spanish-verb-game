"use client";
import { useState, useRef, useEffect } from "react";
import styles from "./Quiz.module.css";

export function QuizForm({ onSubmit, onNext, isSubmitted, isCorrect }) {
  const [userAnswer, setUserAnswer] = useState("");

  // Handle form submission
  const handleSubmit = () => {    
    onSubmit(userAnswer);
  };

  const handleNext = () => {
    onNext();
    setUserAnswer(""); 
  };

  return (
    <section className={styles.answerSection}>
      <form
        // ref={formRef}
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
          // ref={inputRef}
          type="text"
          className={styles.input}
          value={userAnswer}
          onChange={(e) => setUserAnswer(e.target.value)}
          // onFocus={handleFocus}
          placeholder="Type your answer here"
          disabled={isSubmitted}
          autoComplete="off"      
          autoFocus
        />
        <div className={styles.buttonContainer}>
          <button
            // ref={buttonRef}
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
