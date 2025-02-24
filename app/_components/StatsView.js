"use client";
import { useEffect, useState } from "react";
import styles from "./StatsView.module.css";
import { loadProgressWithSync } from "@/lib/generateQuestions";

export default function StatsView({ stats, onRestart, onChangeTense }) {
  const { mistakes, totalQuestions, tense } = stats;
  const [masteryLevels, setMasteryLevels] = useState([]);
  const [isLoadingMastery, setIsLoadingMastery] = useState(true);

  useEffect(() => {
    loadProgressWithSync()
      .then(progress => {
        const levels = Object.keys(progress)
          .filter((verb) => progress[verb]?.[tense])
          .map((verb) => {
            const attempts = Object.values(progress[verb][tense].attempts || {}).reduce((a, b) => a + b, 0);
            const successes = Object.values(progress[verb][tense].successes || {}).reduce((a, b) => a + b, 0);
            const accuracy = attempts > 0 ? Math.round((successes / attempts) * 100) : 0;
            return { verb, attempts, successes, accuracy };
          })
          .sort((a, b) => b.accuracy - a.accuracy);
        setMasteryLevels(levels);
      })
      .catch(error => console.error('Failed to load progress:', error))
      .finally(() => setIsLoadingMastery(false));
  }, [tense]);

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Practice Results</h2>
      <div className={styles.stats}>
        <p className={styles.score}>
          Score: {totalQuestions - mistakes.length}/{totalQuestions} ({Math.round(((totalQuestions - mistakes.length) / totalQuestions) * 100)}%)
        </p>
        
        {mistakes.length > 0 && (
          <div className={styles.section}>
            <h3>Mistakes to Review:</h3>
            <ul className={styles.list}>
              {mistakes.map((mistake, index) => (
                <li key={index}>
                  {mistake.verb} ({mistake.person}) = {mistake.correctAnswer}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={styles.section}>
          <h3>Mastery Levels:</h3>
          {isLoadingMastery ? (
            <div className={styles.loading}>Loading mastery data...</div>
          ) : masteryLevels.length > 0 ? (
            <ul className={styles.list}>
              {masteryLevels.map(({ verb, accuracy }) => (
                <li key={verb}>
                  {verb}: {accuracy}% mastery
                </li>
              ))}
            </ul>
          ) : (
            <p>No mastery data available for this tense yet.</p>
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