"use client";
import { useEffect, useState } from "react";
import styles from "./StatsView.module.css";
import { loadProgressWithSync } from "@/lib/generateQuestions";

function getMasteryColor(accuracy) {
  if (accuracy >= 80) return styles.masteryHigh;
  if (accuracy >= 70) return styles.masteryMedium;
  return '';
}

export default function StatsView({ stats, onRestart, onChangeTense }) {
  const { mistakes = [], totalQuestions = 0, tense = '' } = stats || {};
  const [masteryLevels, setMasteryLevels] = useState([]);
  const [isLoadingMastery, setIsLoadingMastery] = useState(true);

  const calculateMastery = async () => {
    setIsLoadingMastery(true);

    try {
      const progress = await loadProgressWithSync();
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
            const tenseAttempts = Object.values(tenseData.attempts || {}).reduce((a, b) => a + b, 0);
            const tenseSuccesses = Object.values(tenseData.successes || {}).reduce((a, b) => a + b, 0);
            totalAttempts += tenseAttempts;
            totalSuccesses += tenseSuccesses;
          });
          const overallAccuracy = totalAttempts > 0 
            ? Math.round((totalSuccesses / totalAttempts) * 100) 
            : 0;

          // Calculate accuracy for each tense
          const tenseAccuracies = Object.entries(verbData).map(([tenseName, tenseData]) => {
            const attempts = Object.values(tenseData.attempts || {}).reduce((a, b) => a + b, 0);
            const successes = Object.values(tenseData.successes || {}).reduce((a, b) => a + b, 0);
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
                <li key={index} className={styles.mistake}>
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
                  {tenseAccuracies.map(({ tense: tenseName, accuracy }) => (
                    <span 
                      key={tenseName} 
                      className={`${styles.tenseAccuracy} ${getMasteryColor(accuracy)}`}
                    >
                      {tenseName} ({accuracy}%)
                    </span>
                  )).reduce((prev, curr) => [prev, ' | ', curr])}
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