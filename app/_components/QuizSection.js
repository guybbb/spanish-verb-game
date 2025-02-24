"use client";
import { useState, useEffect } from "react";
import Quiz from "./Quiz/Quiz";
import StatsView from "./StatsView";
import { updateProgress, loadProgressWithSync } from "@/lib/generateQuestions";

export default function QuizSection({ title, questions, onChangeTense }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [mistakes, setMistakes] = useState([]);
  const [progress, setProgress] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchProgress() {
      const loadedProgress = await loadProgressWithSync();
      setProgress(loadedProgress);
      setIsLoading(false);
    }
    fetchProgress();
  }, []);

  const handleAnswer = async (isCorrect) => {
    const currentQuestion = questions[currentIndex];
    
    // Update UI immediately
    setScore(prev => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    if (!isCorrect) {
      setMistakes(prev => [
        ...prev,
        {
          verb: currentQuestion.verb,
          person: currentQuestion.person,
          correctAnswer: currentQuestion.correctAnswer,
        },
      ]);
    }

    // Fire and forget progress update
    updateProgress(
      currentQuestion.verb, 
      currentQuestion.tense, 
      currentQuestion.person, 
      isCorrect
    ).catch(error => console.error('Failed to update progress:', error));

    setCurrentIndex(prev => prev + 1);
  };

  if (currentIndex >= questions.length) {
    return (
      <StatsView
        stats={{
          mistakes,
          totalQuestions: questions.length,
          tense: title,
        }}
        onRestart={onChangeTense}
        onChangeTense={onChangeTense}
      />
    );
  }

  return (
    <Quiz
      question={questions[currentIndex]}
      onAnswer={handleAnswer}
      current={currentIndex + 1}
      total={questions.length}
    />
  );
}