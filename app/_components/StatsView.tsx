"use client";
import { useEffect, useState } from "react";
import styles from "./StatsView.module.css";
import { loadProgressWithSync, markVerbsCompleteFromQuiz } from "@/lib/generateQuestions";
import { ReactNode } from 'react';

interface Mistake {
  verb: string;
  person: string;
  correctAnswer: string;
}

interface Stats {
  mistakes: Mistake[];
  totalQuestions: number;
  tense: string;
  allVerbs?: string[]; // Optional array of all verbs in the quiz
  tenseName?: string;  // Optional tense name without verb info
}

interface StatsViewProps {
  stats: Stats;
  onRestart: () => void;
  onChangeTense: () => void;
}

interface TenseAccuracy {
  tense: string;
  accuracy: number;
}

interface MasteryLevel {
  verb: string;
  overallAccuracy: number;
  tenseAccuracies: TenseAccuracy[];
}

interface TenseData {
  attempts: Record<string, number>;
  successes: Record<string, number>;
}

interface VerbData {
  [tense: string]: TenseData;
}

interface ProgressData {
  [verb: string]: VerbData;
}

function getMasteryColor(accuracy: number): string {
  if (accuracy >= 80) return styles.masteryHigh;
  if (accuracy >= 70) return styles.masteryMedium;
  return '';
}

export default function StatsView({ stats, onRestart, onChangeTense }: StatsViewProps) {
  const { mistakes = [], totalQuestions = 0, tense = '' } = stats || {};
  const [masteryLevels, setMasteryLevels] = useState<MasteryLevel[]>([]);
  const [isLoadingMastery, setIsLoadingMastery] = useState(true);
  const [completionChecked, setCompletionChecked] = useState(false);
  const [completedVerbs, setCompletedVerbs] = useState<string[]>([]);
  const [showCompletionMessage, setShowCompletionMessage] = useState(false);

  // Check for completion based on quiz results
  useEffect(() => {
    if (completionChecked || !stats || !totalQuestions) return;
    
    const correctAnswers = totalQuestions - mistakes.length;
    const successRate = correctAnswers / totalQuestions;
    
    // Use allVerbs if available, otherwise try to extract verbs from other sources
    let uniqueVerbs: string[] = [];
    
    if (stats.allVerbs && stats.allVerbs.length > 0) {
      // Use the pre-extracted verbs if available
      uniqueVerbs = stats.allVerbs;
    } else {
      // Extract verbs from mistakes as fallback
      const verbsWithMistakes = Array.from(new Set(mistakes.map(m => m.verb)));
      uniqueVerbs = verbsWithMistakes;
      
      // If no verbs from mistakes, try to extract from title
      if (uniqueVerbs.length === 0) {
        const titleParts = tense.split(' - ');
        if (titleParts.length > 1) {
          const verbsInTitle = titleParts[1]
            .split(',')
            .map(v => v.trim().split(' ')[0]);
          uniqueVerbs.push(...verbsInTitle);
        }
      }
    }
    
    // Use tenseName if available, otherwise extract from tense
    const actualTenseName = stats.tenseName || tense.split(' - ')[0];
    
    console.log('Checking completion for verbs:', uniqueVerbs, 'in tense:', actualTenseName);
    
    // Only show completion message if success rate is 90% or higher
    if (successRate >= 0.9 && uniqueVerbs.length > 0) {
      setCompletedVerbs(uniqueVerbs);
      setShowCompletionMessage(true);
    }
    
    // Mark verbs as complete if quiz success rate is 90% or higher
    markVerbsCompleteFromQuiz({
      verbs: uniqueVerbs,
      tense: actualTenseName,
      totalQuestions,
      correctAnswers
    }).then(() => {
      setCompletionChecked(true);
      // Refresh mastery data after marking verbs as complete
      calculateMastery();
    });
  }, [stats, mistakes, totalQuestions, tense, completionChecked]);

  const calculateMastery = async () => {
    setIsLoadingMastery(true);

    try {
      const progress = await loadProgressWithSync() as ProgressData | null;
      console.log('after:',progress)
      if (!progress) {
        setMasteryLevels([]);
        return;
      }

      const levels = Object.entries(progress)
        .map(([verb, verbData]) => {
          // Calculate overall mastery across all tenses
          let totalAttempts = 0;
          let totalSuccesses = 0;
          Object.values(verbData).forEach(tenseData => {
            const tenseAttempts = Object.values(tenseData.attempts || {}).reduce((a: number, b: number) => a + b, 0);
            const tenseSuccesses = Object.values(tenseData.successes || {}).reduce((a: number, b: number) => a + b, 0);
            totalAttempts += tenseAttempts;
            totalSuccesses += tenseSuccesses;
          });
          const overallAccuracy = totalAttempts > 0 
            ? Math.round((totalSuccesses / totalAttempts) * 100) 
            : 0;

          // Calculate accuracy for each tense
          const tenseAccuracies = Object.entries(verbData).map(([tenseName, tenseData]) => {
            const attempts = Object.values(tenseData.attempts || {}).reduce((a: number, b: number) => a + b, 0);
            const successes = Object.values(tenseData.successes || {}).reduce((a: number, b: number) => a + b, 0);
            return {
              tense: tenseName,
              accuracy: attempts > 0 ? Math.round((successes / attempts) * 100) : 0
            };
          });

          return {
            verb,
            overallAccuracy,
            tenseAccuracies
          };
        })
        .filter(Boolean)
        .sort((a, b) => b.overallAccuracy - a.overallAccuracy);

      setMasteryLevels(levels);
    } catch (error) {
      console.error('Failed to calculate mastery:', error);
      setMasteryLevels([]);
    } finally {
      setIsLoadingMastery(false);
    }
  };

  useEffect(() => {
    calculateMastery();
  }, []);

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Practice Results</h2>
      
      {/* Add completion message if verbs were completed */}
      {showCompletionMessage && (
        <div className={styles.completionMessage}>
          <h3 className={styles.completionTitle}>
            <span className={styles.completionIcon}>🎉</span>
            Verbs Completed!
          </h3>
          <p>
            Congratulations! You've achieved a score of {Math.round(((totalQuestions - mistakes.length) / totalQuestions) * 100)}%
            in this quiz, which means the following verbs have been marked as completed in {stats.tenseName || tense.split(' - ')[0]} tense:
          </p>
          <ul className={styles.completedVerbsList}>
            {completedVerbs.map(verb => (
              <li key={verb} className={styles.completedVerbItem}>{verb}</li>
            ))}
          </ul>
          <p className={styles.completionNote}>
            Completed verbs will be marked with a <span className={styles.starIcon}>★</span> badge 
            and will remain marked as completed regardless of future practice results.
          </p>
        </div>
      )}
      
      <div className={styles.stats}>
        <p className={styles.score}>
          Score: {totalQuestions - mistakes.length}/{totalQuestions} (
          {Math.round(((totalQuestions - mistakes.length) / totalQuestions) * 100)}%)
        </p>
        
        {mistakes.length > 0 && (
          <div className={styles.section}>
            <h3>Mistakes to Review:</h3>
            <ul className={styles.list}>
              {mistakes.map((mistake, index) => (
                <li key={`mistake-${index}`} className={styles.mistake}>
                  <strong>{mistake.verb}</strong> ({mistake.person}): 
                  <span className={styles.correction}>{mistake.correctAnswer}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.section}>
          <h3>
            Mastery Levels
            <button 
              onClick={calculateMastery}
              className={styles.recalculateButton}
              disabled={isLoadingMastery}
            >
              {isLoadingMastery ? 'Calculating...' : '🔄 Recalculate'}
            </button>
          </h3>
          {isLoadingMastery ? (
            <div className={styles.loading}>Loading mastery data...</div>
          ) : masteryLevels.length > 0 ? (
            <ul className={styles.list}>
              {masteryLevels.map(({ verb, overallAccuracy, tenseAccuracies }) => (
                <li key={verb} className={styles.masteryItem}>
                  <strong>{verb}</strong> 
                  <span className={getMasteryColor(overallAccuracy)}>
                    ({overallAccuracy}%)
                  </span> - {' '}
                  {tenseAccuracies.map(({ tense: tenseName, accuracy }, index) => (
                    <span key={tenseName}>
                      {index > 0 && ' | '}
                      <span 
                        className={`${styles.tenseAccuracy} ${getMasteryColor(accuracy)}`}
                      >
                        {tenseName} ({accuracy}%)
                      </span>
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          ) : (
            <p>No mastery data available.</p>
          )}
        </div>
      </div>

      <div className={styles.actions}>
        <button 
          className={`${styles.button} ${styles.buttonPrimary}`}
          onClick={onRestart}
        >
          Practice Again
        </button>
        <button 
          className={`${styles.button} ${styles.buttonSecondary}`}
          onClick={onChangeTense}
        >
          Choose Different Tense
        </button>
      </div>
    </div>
  );
} 