import { ExampleSection } from './ExampleSection';
import { QuizForm } from './QuizForm';
import { useState } from 'react';
import styles from './Quiz.module.css'

export default function Quiz({ question, onAnswer, current, total }) {
  const { verb, person, tense, translation, exampleData } = question;
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  
  const handleSubmit = (userAnswer) => {
    const correct = userAnswer.trim().toLowerCase() === question.correctAnswer.toLowerCase();
    setIsCorrect(correct);
    setIsSubmitted(true);
  };

  const handleNext = () => {
    setIsSubmitted(false);
    onAnswer(isCorrect);
  };
  
  return (
    <div className={styles.quizContainer}>
      <div className={styles.progressBar}>
        <div className={styles.progressTrack}>
          <div
            className={styles.progressFill}
            style={{ width: `${(current / total) * 100}%` }}
          />
        </div>
        <span className={styles.progressText}>
          Question {current}/{total}
        </span>
      </div>

      <main className={styles.mainContent}>
        <div className={styles.instructions}>
          <p className={styles.translation}>{translation}</p>
          <p className={styles.conjugationPrompt}>
            Conjugate <strong>{verb.toUpperCase()}</strong> in {tense} for <strong>{person}</strong>
          </p>
        </div>

        <ExampleSection 
          exampleData={exampleData} 
          question={{...question, isCorrect}}
          isSubmitted={isSubmitted}
        />

        <QuizForm 
          question={question}
          onSubmit={handleSubmit}
          onNext={handleNext}
          isSubmitted={isSubmitted}
          isCorrect={isCorrect}
        />
        
        
      </main>
    </div>
  );
}