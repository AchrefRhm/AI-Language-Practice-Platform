import { useState, useEffect } from 'react';
import { Check, X, RefreshCw, Target, Zap } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase, DailyExercise } from '../lib/supabase';

interface Question {
  question: string;
  options: string[];
  correct: number;
}

export default function DailyExercises() {
  const { user, profile } = useAuth();
  const [todayExercise, setTodayExercise] = useState<DailyExercise | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTodayExercise();
  }, []);

  async function loadTodayExercise() {
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('daily_exercises')
      .select('*')
      .eq('user_id', user.id)
      .eq('exercise_date', today)
      .maybeSingle();

    if (!error && data) {
      setTodayExercise(data);
      if (data.completed) {
        setScore(data.score);
        setShowResult(true);
      }
    } else {
      await generateNewExercise();
    }
  }

  function generateQuestions(): Question[] {
    const exerciseTypes = [
      {
        question: "What is the correct translation of 'Good morning'?",
        options: ['Buenos días', 'Buenas noches', 'Buenas tardes', 'Hola'],
        correct: 0,
      },
      {
        question: "Choose the correct verb conjugation: 'Yo ___ (to be) estudiante'",
        options: ['es', 'soy', 'eres', 'son'],
        correct: 1,
      },
      {
        question: "Which word means 'thank you'?",
        options: ['Por favor', 'Perdón', 'Gracias', 'De nada'],
        correct: 2,
      },
      {
        question: "Complete: 'Me ___ María' (My name is María)",
        options: ['llamo', 'llamar', 'llamas', 'llaman'],
        correct: 0,
      },
      {
        question: "What does 'biblioteca' mean?",
        options: ['Book', 'Library', 'Store', 'School'],
        correct: 1,
      },
    ];

    return exerciseTypes.sort(() => Math.random() - 0.5).slice(0, 5);
  }

  async function generateNewExercise() {
    if (!user) return;

    const questions = generateQuestions();
    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('daily_exercises')
      .insert({
        user_id: user.id,
        exercise_date: today,
        exercise_type: 'multiple_choice',
        content: { questions },
      })
      .select()
      .single();

    if (!error && data) {
      setTodayExercise(data);
    }
  }

  async function handleAnswer(optionIndex: number) {
    if (selectedAnswer !== null) return;

    setSelectedAnswer(optionIndex);
    const questions = todayExercise?.content.questions as Question[];
    const isCorrect = questions[currentQuestion].correct === optionIndex;

    if (isCorrect) {
      setScore(score + 1);
    }

    setTimeout(() => {
      if (currentQuestion < questions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
        setSelectedAnswer(null);
      } else {
        completeExercise(score + (isCorrect ? 1 : 0));
      }
    }, 1500);
  }

  async function completeExercise(finalScore: number) {
    if (!user || !todayExercise) return;

    const { error } = await supabase
      .from('daily_exercises')
      .update({
        completed: true,
        score: finalScore,
      })
      .eq('id', todayExercise.id);

    if (!error) {
      await supabase
        .from('progress_logs')
        .insert({
          user_id: user.id,
          activity_type: 'exercise',
          points_earned: finalScore * 10,
          metadata: { score: finalScore, total: 5 }
        });

      setShowResult(true);
    }
  }

  async function resetExercise() {
    setLoading(true);
    await generateNewExercise();
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setScore(0);
    setShowResult(false);
    setLoading(false);
  }

  if (!todayExercise) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const questions = todayExercise.content.questions as Question[];

  if (showResult) {
    const percentage = (score / questions.length) * 100;

    return (
      <div className="bg-white rounded-xl shadow-lg p-8">
        <div className="text-center space-y-6">
          <div className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center ${
            percentage >= 80 ? 'bg-green-100' : percentage >= 60 ? 'bg-orange-100' : 'bg-red-100'
          }`}>
            <Target className={`w-12 h-12 ${
              percentage >= 80 ? 'text-green-600' : percentage >= 60 ? 'text-orange-600' : 'text-red-600'
            }`} />
          </div>

          <div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">Exercise Complete!</h2>
            <p className="text-gray-600">Great job completing today's practice</p>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-6">
            <p className="text-sm text-gray-600 mb-2">Your Score</p>
            <p className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
              {score}/{questions.length}
            </p>
            <p className="text-2xl text-gray-600 mt-2">{percentage.toFixed(0)}%</p>
          </div>

          <div className="flex items-center justify-center space-x-2 text-gray-600">
            <Zap className="w-5 h-5 text-yellow-500" />
            <span>+{score * 10} points earned</span>
          </div>

          <button
            onClick={resetExercise}
            disabled={loading}
            className="flex items-center space-x-2 mx-auto bg-gradient-to-r from-blue-600 to-green-600 text-white px-6 py-3 rounded-lg hover:from-blue-700 hover:to-green-700 transition-all transform hover:scale-105 disabled:opacity-50"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Practice More</span>
          </button>
        </div>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-gray-800">Daily Exercise</h2>
          <span className="text-sm text-gray-600">
            Question {currentQuestion + 1} of {questions.length}
          </span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-blue-600 to-green-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div className="mb-8">
        <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-6 mb-6">
          <p className="text-xl text-gray-800 font-medium">{question.question}</p>
        </div>

        <div className="space-y-3">
          {question.options.map((option, index) => {
            let buttonClass = 'bg-white border-2 border-gray-300 text-gray-800 hover:border-blue-500';

            if (selectedAnswer !== null) {
              if (index === question.correct) {
                buttonClass = 'bg-green-500 border-green-500 text-white';
              } else if (index === selectedAnswer) {
                buttonClass = 'bg-red-500 border-red-500 text-white';
              } else {
                buttonClass = 'bg-gray-100 border-gray-300 text-gray-400';
              }
            }

            return (
              <button
                key={index}
                onClick={() => handleAnswer(index)}
                disabled={selectedAnswer !== null}
                className={`w-full p-4 rounded-lg text-left transition-all transform hover:scale-[1.02] ${buttonClass} flex items-center justify-between`}
              >
                <span className="font-medium">{option}</span>
                {selectedAnswer !== null && index === question.correct && (
                  <Check className="w-6 h-6" />
                )}
                {selectedAnswer === index && index !== question.correct && (
                  <X className="w-6 h-6" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-gray-600">
        <div className="flex items-center space-x-2">
          <Zap className="w-4 h-4 text-yellow-500" />
          <span>Score: {score}/{currentQuestion + (selectedAnswer !== null ? 1 : 0)}</span>
        </div>
      </div>
    </div>
  );
}
