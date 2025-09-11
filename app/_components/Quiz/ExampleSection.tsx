"use client";
import { useState, useEffect } from 'react';
import styles from './Quiz.module.css';

// Export these interfaces so they can be shared
export interface WordTranslations {
  [word: string]: string;
}

export interface ExampleData {
  sentence: string;
  wordTranslations: WordTranslations;
}

export interface QuizQuestion {
  verb: string;
  ver_inf: string;
  person: string;
  tense: string;
  correctAnswer: string;
  translation?: string;
  exampleData: ExampleData;
}

interface ExampleQuestionProps extends QuizQuestion {
  isCorrect: boolean;
}

interface ExampleSectionProps {
  exampleData: ExampleData;
  question: ExampleQuestionProps;
  isSubmitted: boolean;
  translation?: string;
}

export function ExampleSection({ exampleData, question, isSubmitted, translation }: ExampleSectionProps) {
  const { sentence, wordTranslations } = exampleData;
  const { verb, person, tense, correctAnswer, isCorrect } = question;

  // Split the sentence at the placeholder
  const [before, after] = sentence.split('____');
  const verbSection = isSubmitted ? (
    <span className={isCorrect ? styles.correctVerb : styles.wrongVerb}>
      {correctAnswer}
    </span>
  ) : ( <span>(
          <span className={styles.questionEmphasis}>{verb}</span>
          /<span>{person}</span>            
          )
        </span>
  )
  return (
    <div className={styles.exampleCard}>                
      <div className={styles.exampleSection}>
        <p className={styles.cardSentence}>
          {before}
          {verbSection}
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