"use client";
import { useState, useEffect } from 'react';
import styles from './Quiz.module.css'

export function ExampleSection({ exampleData, question, isSubmitted, translation }) {
  const { sentence, wordTranslations } = exampleData;
  const { verb, person, tense, correctAnswer, isCorrect } = question;

  // Split the sentence at the placeholder
  const [before, after] = sentence.split('____');

  return (
    <div className={styles.exampleCard}>
      <h2 className={styles.questionTitle}>
        <span className={styles.questionInstruction}>What is</span>
        <span className={styles.questionEmphasis}>{verb}</span>
        <span className={styles.questionInstruction}>for</span>
        <span className={styles.questionEmphasis}>{person}</span>
        <span className={styles.questionInstruction}>in {tense}?</span>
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
              _____
            </span>
          )}
          {after}
        </p>
        <div className={styles.wordTranslations}>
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