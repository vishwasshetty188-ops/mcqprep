'use client'

import { useState } from 'react'
import { BookOpenCheck, ClipboardCheck, Clock, Layers, Play, Shuffle, Timer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BankStatus } from '@/components/practice/bank-status'
import { cn } from '@/lib/utils'
import {
  QUESTION_COUNTS,
  SECONDS_PER_QUESTION,
  formatDuration,
  pickRandom,
  type Question,
  type QuestionBank,
  type QuestionCount,
  type QuizMode,
  type Scope,
} from '@/lib/quiz'

interface DashboardProps {
  bank: QuestionBank
  onStart: (title: string, questions: Question[], timed: boolean, mode: QuizMode) => void
  onOpenAnswerKey: () => void
}

export function Dashboard({ bank, onStart, onOpenAnswerKey }: DashboardProps) {
  const [scope, setScope] = useState<Scope>('all')
  const [count, setCount] = useState<QuestionCount>(20)
  const [timed, setTimed] = useState(true)
  const [mode, setMode] = useState<QuizMode>('practice')

  const pool = scope === 'all' ? bank.questions : bank.questions.filter((q) => q.unitId === scope)
  const quizLength = count === 'all' ? pool.length : Math.min(count, pool.length)
  const scopeLabel = scope === 'all' ? 'All units' : bank.units.find((u) => u.id === scope)?.name ?? ''
  const verifiedInPool = pool.filter((q) => q.answer !== null).length

  const scopeOptions: { id: Scope; name: string; caption: string; count: number; numeral: string }[] = [
    ...bank.units.map((unit, index) => ({
      id: unit.id,
      name: unit.name,
      caption: 'Single unit',
      count: unit.questionCount,
      numeral: String(index + 1).padStart(2, '0'),
    })),
    { id: 'all', name: 'All units', caption: 'Units 1 + 2 + 3', count: bank.questions.length, numeral: '∑' },
  ]

  function handleStart() {
    if (quizLength === 0) return
    onStart(
      `${scopeLabel} · ${quizLength} questions · ${mode === 'practice' ? 'Practice' : 'Exam'}`,
      pickRandom(pool, count),
      timed,
      mode,
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-2">
        <p className="font-mono text-xs uppercase tracking-widest text-primary">Practice dashboard</p>
        <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
          Build exam confidence, one question at a time.
        </h1>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Pick a unit or combine all three, choose how many questions you want, and get a randomized,
          timed practice set with a full answer review at the end.
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section aria-labelledby="setup-heading" className="flex flex-col gap-6 rounded-2xl border bg-card p-5 sm:p-6">
          <h2 id="setup-heading" className="sr-only">
            Quiz setup
          </h2>

          <fieldset className="flex flex-col">
            <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <BookOpenCheck className="size-4 text-primary" aria-hidden="true" />
              Choose a mode
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { id: 'practice', name: 'Practice mode', caption: 'Instant green/red feedback after every answer.', Icon: BookOpenCheck },
                  { id: 'exam', name: 'Exam mode', caption: 'No feedback while answering. Results after you submit.', Icon: ClipboardCheck },
                ] as const
              ).map(({ id, name, caption, Icon }) => {
                const selected = mode === id
                return (
                  <label
                    key={id}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors',
                      'has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                      selected ? 'border-primary bg-accent' : 'bg-card hover:bg-muted',
                    )}
                  >
                    <input
                      type="radio"
                      name="mode"
                      value={id}
                      checked={selected}
                      onChange={() => setMode(id)}
                      className="sr-only"
                    />
                    <Icon className={cn('mt-0.5 size-5 shrink-0', selected ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
                    <span className="flex flex-col gap-0.5">
                      <span className="font-semibold">{name}</span>
                      <span className="text-xs leading-relaxed text-muted-foreground">{caption}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Layers className="size-4 text-primary" aria-hidden="true" />
              Choose a collection
            </legend>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {scopeOptions.map((option) => {
                const selected = scope === option.id
                return (
                  <label
                    key={option.id}
                    className={cn(
                      'group relative flex cursor-pointer flex-col gap-4 rounded-xl border p-4 transition-colors',
                      'has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                      selected ? 'border-primary bg-accent' : 'bg-card hover:bg-muted',
                    )}
                  >
                    <input
                      type="radio"
                      name="scope"
                      value={option.id}
                      checked={selected}
                      onChange={() => setScope(option.id)}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        'font-mono text-3xl font-medium leading-none',
                        selected ? 'text-primary' : 'text-muted-foreground/60',
                      )}
                      aria-hidden="true"
                    >
                      {option.numeral}
                    </span>
                    <span className="flex flex-col gap-0.5">
                      <span className="font-semibold">{option.name}</span>
                      <span className="text-xs text-muted-foreground">{option.caption}</span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {option.count} {option.count === 1 ? 'question' : 'questions'}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <fieldset className="flex flex-col">
            <legend className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Shuffle className="size-4 text-primary" aria-hidden="true" />
              Number of questions
            </legend>
            <div className="grid grid-cols-5 gap-1 rounded-xl bg-muted p-1">
              {QUESTION_COUNTS.map((value) => {
                const selected = count === value
                const tooMany = value !== 'all' && pool.length > 0 && value > pool.length
                return (
                  <label
                    key={value}
                    className={cn(
                      'flex h-10 cursor-pointer items-center justify-center rounded-lg font-mono text-sm transition-colors',
                      'has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                      selected
                        ? 'bg-card font-semibold text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                      tooMany && !selected && 'opacity-50',
                    )}
                  >
                    <input
                      type="radio"
                      name="count"
                      value={value}
                      checked={selected}
                      onChange={() => setCount(value)}
                      className="sr-only"
                    />
                    {value === 'all' ? 'All' : value}
                  </label>
                )
              })}
            </div>
            {count !== 'all' && pool.length > 0 && count > pool.length && (
              <p className="mt-2 text-xs text-muted-foreground">
                Only {pool.length} questions available in {scopeLabel} — all of them will be used.
              </p>
            )}
          </fieldset>

          <div className="flex items-center justify-between gap-4 rounded-xl border p-4">
            <div className="flex items-start gap-3">
              <Timer className="mt-0.5 size-4 text-primary" aria-hidden="true" />
              <div className="flex flex-col gap-0.5">
                <span id="timer-label" className="text-sm font-semibold">
                  Countdown timer
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {timed
                    ? `${SECONDS_PER_QUESTION}s per question, auto-submits when time runs out.`
                    : 'Untimed — a stopwatch tracks how long you take.'}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={timed}
              aria-labelledby="timer-label"
              onClick={() => setTimed((t) => !t)}
              className={cn(
                'relative h-6 w-11 shrink-0 rounded-full transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                timed ? 'bg-primary' : 'bg-input',
              )}
            >
              <span
                className={cn(
                  'absolute top-0.5 left-0.5 size-5 rounded-full bg-card shadow-sm transition-transform',
                  timed && 'translate-x-5',
                )}
              />
            </button>
          </div>

          <div className="flex flex-col gap-4 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
            <dl className="flex gap-6 text-sm">
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Questions</dt>
                <dd className="font-mono font-semibold">{quizLength}</dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Time limit</dt>
                <dd className="flex items-center gap-1 font-mono font-semibold">
                  <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {timed ? formatDuration(quizLength * SECONDS_PER_QUESTION) : 'None'}
                </dd>
              </div>
              <div className="flex flex-col">
                <dt className="text-xs text-muted-foreground">Order</dt>
                <dd className="font-semibold">Random</dd>
              </div>
            </dl>
            <Button size="lg" className="h-11 px-6 text-sm" disabled={quizLength === 0} onClick={handleStart}>
              <Play className="size-4" aria-hidden="true" />
              {mode === 'practice' ? 'Start practice' : 'Start exam'}
            </Button>
          </div>
          {pool.length > 0 && verifiedInPool < pool.length && (
            <p className="-mt-2 text-pretty text-sm leading-relaxed text-muted-foreground" role="status">
              {verifiedInPool} of {pool.length} questions in {scopeLabel} have an answer key. The rest show “Answer key unavailable”
              and are not scored.{' '}
              <button
                type="button"
                onClick={onOpenAnswerKey}
                className="rounded font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Enter answers
              </button>
            </p>
          )}
          {pool.length === 0 && (
            <p className="-mt-2 text-sm text-muted-foreground" role="status">
              No questions imported for {scopeLabel} yet. Add them to the question bank to start practising.
            </p>
          )}
        </section>

        <BankStatus bank={bank} onOpenAnswerKey={onOpenAnswerKey} />
      </div>
    </div>
  )
}
