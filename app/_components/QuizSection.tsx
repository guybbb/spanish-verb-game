"use client";
import { useState, useEffect } from "react";
import Quiz from "./Quiz/Quiz";
import StatsView from "./StatsView";
import { updateProgress, loadProgressWithSync } from "@/lib/generateQuestions";
import styles from "./quizSection.module.css";
import { ExampleData } from "./Quiz/ExampleSection";

interface Question {
  verb: string;
  ver_inf: string;
  person: string;
  tense: string;
  correctAnswer: string;
  translation?: string;
  exampleData: ExampleData; // Changed from optional to required to match Quiz.Question
}

interface QuizSectionProps {
  title: string;
  questions: Question[];
  onChangeTense: () => void;
}

interface Mistake {
  verb: string;
  person: string;
  correctAnswer: string;
}

// Fisher-Yates shuffle algorithm
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export default function QuizSection({ title, questions, onChangeTense }: QuizSectionProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState({ correct: 0, total: 0 });
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [progress, setProgress] = useState<Record<string, any>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [shuffledQuestions, setShuffledQuestions] = useState<Question[]>([]);
  const [allVerbs, setAllVerbs] = useState<string[]>([]);
  const [tenseName, setTenseName] = useState<string>("");

  useEffect(() => {
    // Shuffle questions when they are first received
    setShuffledQuestions(shuffleArray(questions));
    
    // Extract all unique verb infinitives from the questions
    const uniqueVerbs = Array.from(new Set(questions.map(q => q.ver_inf)));
    setAllVerbs(uniqueVerbs);
    
    // Extract just the tense name from the title
    const titleParts = title.split(' - ');
    setTenseName(titleParts[0]);
    
    // Load progress data
    async function fetchProgress() {
      const loadedProgress = await loadProgressWithSync();
      setProgress(loadedProgress || {});
      setIsLoading(false);
      console.log('progress before:', loadedProgress);
    }
    fetchProgress();
  }, [questions, title]);

  const handleAnswer = async (isCorrect: boolean) => {
    const currentQuestion = shuffledQuestions[currentIndex];
    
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

  // Handler for restarting the current quiz with the same questions but reshuffled
  const handleRestartQuiz = () => {
    setCurrentIndex(0);
    setScore({ correct: 0, total: 0 });
    setMistakes([]);
    setShuffledQuestions(shuffleArray(questions)); // Reshuffle questions
  };

  if (currentIndex >= shuffledQuestions.length) {
    return (
      <StatsView
        stats={{
          mistakes,
          totalQuestions: shuffledQuestions.length,
          tense: title,
          allVerbs,
          tenseName
        }}
        onRestart={handleRestartQuiz}
        onChangeTense={onChangeTense}
      />
    );
  }

  return (
    <Quiz
      question={shuffledQuestions[currentIndex]}
      onAnswer={handleAnswer}
      current={currentIndex + 1}
      total={shuffledQuestions.length}
    />
  );
} 