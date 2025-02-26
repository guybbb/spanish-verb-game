"use client";
import { useState, useEffect } from 'react';
import styles from './Quiz.module.css'
import { useKeyboard } from './KeyboardContext';

export function ExampleSection({ exampleData, question, isSubmitted, translation }) {
  const [isCompact, setIsCompact] = useState(false);
  const { isKeyboardVisible, inputFocused } = useKeyboard();
  
  useEffect(() => {
    if (inputFocused) {
      setIsCompact(true);
    }
  }, [inputFocused]);
  
  useEffect(() => {
    if (!isKeyboardVisible) {
      setIsCompact(false);
    }
  }, [isKeyboardVisible]);

  if (!exampleData) {
    return null;
  }

  const { sentence, wordTranslations } = exampleData;
  const { verb, person, tense, correctAnswer, isCorrect } = question;

  // Split the sentence at the placeholder
  const [before, after] = sentence.split('____');

  return (
    <div className={`${styles.exampleCard} ${isCompact ? styles.compactCard : ''}`}>
      <h2 className={styles.questionTitle}>
        Conjugate <strong>{verb}</strong> for <strong>{person}</strong> in <strong>{tense}</strong> tense
      </h2>
      <div className={styles.exampleSection}>
        <p className={styles.cardSentence}>
          {before}
          {isSubmitted ? (
            <span className={isCorrect ? styles.correctVerb : styles.wrongVerb}>
              {correctAnswer}
            </span>
          ) : (
            <span className={styles.verbPlaceholder}>
              ({verb})
            </span>
          )}
          {after}
        </p>
        <div className={`${styles.wordTranslations} ${isCompact ? styles.compactTranslations : ''}`}>
          {Object.entries(wordTranslations).map(([word, translation]) => (
            <span key={word} className={styles.translationPair}>
              {word} = {translation}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}