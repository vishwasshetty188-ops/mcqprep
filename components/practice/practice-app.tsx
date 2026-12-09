'use client'

import { useState } from 'react'
import { SiteHeader } from '@/components/practice/site-header'
import { Dashboard } from '@/components/practice/dashboard'
import { QuizScreen } from '@/components/practice/quiz-screen'
import { ResultsScreen } from '@/components/practice/results-screen'
import { ReviewScreen } from '@/components/practice/review-screen'
import { AnswerKeyScreen } from '@/components/practice/answer-key-screen'
import {
  gradeQuiz,
  shuffle,
  withShuffledOptionsAll,
  type Answers,
  type Question,
  type QuestionBank,
  type QuizConfig,
  type QuizMode,
  type QuizResult,
} from '@/lib/quiz'

type View =
  | { screen: 'dashboard' }
  | { screen: 'quiz'; config: QuizConfig }
  | { screen: 'results'; result: QuizResult }
  | { screen: 'review'; result: QuizResult }
  | { screen: 'answer-key' }

let quizKey = 0

export function PracticeApp({ bank, canEditAnswers }: { bank: QuestionBank; canEditAnswers: boolean }) {
  const [view, setView] = useState<View>({ screen: 'dashboard' })

  function go(next: View) {
    setView(next)
    window.scrollTo({ top: 0 })
  }

  function startQuiz(title: string, questions: Question[], timed: boolean, mode: QuizMode) {
    go({ screen: 'quiz', config: { key: ++quizKey, mode, title, questions: withShuffledOptionsAll(questions), timed } })
  }

  function finishQuiz(config: QuizConfig, answers: Answers, elapsedSec: number, timedOut: boolean) {
    go({ screen: 'results', result: gradeQuiz(config, answers, elapsedSec, timedOut) })
  }

  function retry(result: QuizResult, includeUnanswered: boolean) {
    const pool = result.items
      .filter((item) => item.status === 'incorrect' || (includeUnanswered && item.status === 'unanswered'))
      .map((item) => item.question)
    if (pool.length === 0) return
    startQuiz(
      includeUnanswered ? 'Retry · Incorrect & skipped' : 'Retry · Incorrect answers',
      shuffle(pool),
      result.config.timed,
      result.config.mode,
    )
  }

  return (
    <div className="min-h-dvh">
      <SiteHeader
        onHome={view.screen === 'quiz' ? undefined : () => go({ screen: 'dashboard' })}
        onAnswerKey={
          view.screen === 'quiz' || view.screen === 'answer-key' ? undefined : () => go({ screen: 'answer-key' })
        }
        totalQuestions={bank.questions.length}
      />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:pt-10">
        {view.screen === 'dashboard' && (
          <Dashboard bank={bank} onStart={startQuiz} onOpenAnswerKey={() => go({ screen: 'answer-key' })} />
        )}
        {view.screen === 'answer-key' && (
          <AnswerKeyScreen bank={bank} canEdit={canEditAnswers} onBack={() => go({ screen: 'dashboard' })} />
        )}
        {view.screen === 'quiz' && (
          <QuizScreen
            key={view.config.key}
            config={view.config}
            onSubmit={(answers, elapsed, timedOut) => finishQuiz(view.config, answers, elapsed, timedOut)}
            onExit={() => go({ screen: 'dashboard' })}
          />
        )}
        {view.screen === 'results' && (
          <ResultsScreen
            result={view.result}
            onReview={() => go({ screen: 'review', result: view.result })}
            onRetry={(includeUnanswered) => retry(view.result, includeUnanswered)}
            onRetake={() =>
              startQuiz(view.result.config.title, shuffle(view.result.config.questions), view.result.config.timed, view.result.config.mode)
            }
            onHome={() => go({ screen: 'dashboard' })}
          />
        )}
        {view.screen === 'review' && (
          <ReviewScreen
            result={view.result}
            onBack={() => go({ screen: 'results', result: view.result })}
            onRetry={(includeUnanswered) => retry(view.result, includeUnanswered)}
          />
        )}
      </main>
    </div>
  )
}
