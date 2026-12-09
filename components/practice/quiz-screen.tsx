'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Clock, Eraser, LogOut, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/practice/confirm-dialog'
import { QuestionNavigator } from '@/components/practice/question-navigator'
import { cn } from '@/lib/utils'
import {
  OPTION_KEYS,
  SECONDS_PER_QUESTION,
  formatDuration,
  type Answers,
  type OptionKey,
  type QuizConfig,
} from '@/lib/quiz'

interface QuizScreenProps {
  config: QuizConfig
  onSubmit: (answers: Answers, elapsedSec: number, timedOut: boolean) => void
  onExit: () => void
}

const UNIT_LABEL: Record<string, string> = { 'unit-1': 'Unit 1', 'unit-2': 'Unit 2', 'unit-3': 'Unit 3' }

export function QuizScreen({ config, onSubmit, onExit }: QuizScreenProps) {
  const { questions, timed } = config
  const total = questions.length
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answers>({})
  const [startedAt] = useState(() => Date.now())
  const [now, setNow] = useState(startedAt)
  const [dialog, setDialog] = useState<'submit' | 'exit' | null>(null)
  const submittedRef = useRef(false)
  const questionHeadingRef = useRef<HTMLHeadingElement>(null)

  const limitSec = timed ? total * SECONDS_PER_QUESTION : null
  const elapsedSec = Math.floor((now - startedAt) / 1000)
  const remainingSec = limitSec === null ? null : Math.max(0, limitSec - elapsedSec)
  const answeredCount = questions.reduce((n, q) => (answers[q.id] ? n + 1 : n), 0)
  const unansweredCount = total - answeredCount
  const current = questions[index]
  const selected = answers[current.id]
  const isLast = index === total - 1

  function submit(timedOut = false) {
    if (submittedRef.current) return
    submittedRef.current = true
    const finalElapsed = Math.floor((Date.now() - startedAt) / 1000)
    onSubmit(answers, limitSec === null ? finalElapsed : Math.min(finalElapsed, limitSec), timedOut)
  }

  function select(option: OptionKey) {
    setAnswers((prev) => ({ ...prev, [current.id]: option }))
  }

  function clear() {
    setAnswers((prev) => ({ ...prev, [current.id]: undefined }))
  }

  function goTo(next: number) {
    if (next < 0 || next >= total) return
    setIndex(next)
    questionHeadingRef.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const onTimeUp = useEffectEvent(() => submit(true))
  useEffect(() => {
    if (remainingSec === 0) onTimeUp()
  }, [remainingSec])

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (dialog || event.metaKey || event.ctrlKey || event.altKey) return
    const target = event.target as HTMLElement | null
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
    const key = event.key.toUpperCase()
    const numeric = ['1', '2', '3', '4'].indexOf(event.key)
    if (OPTION_KEYS.includes(key as OptionKey)) {
      event.preventDefault()
      select(key as OptionKey)
    } else if (numeric >= 0) {
      event.preventDefault()
      select(OPTION_KEYS[numeric])
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      goTo(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goTo(index - 1)
    }
  })
  useEffect(() => {
    const handler = (event: KeyboardEvent) => onKey(event)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const lowTime = remainingSec !== null && remainingSec <= 60
  const progressPercent = Math.round((answeredCount / total) * 100)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-semibold">{config.title}</span>
            <span className="font-mono text-xs text-muted-foreground">
              Question {index + 1} of {total}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums',
                lowTime ? 'border-destructive/40 bg-destructive/10 text-destructive' : 'bg-muted',
              )}
              role="timer"
              aria-label={remainingSec !== null ? 'Time remaining' : 'Time elapsed'}
            >
              <Clock className="size-4" aria-hidden="true" />
              {formatDuration(remainingSec ?? elapsedSec)}
            </div>
            <Button variant="ghost" size="icon-lg" aria-label="Exit quiz" onClick={() => setDialog('exit')}>
              <LogOut aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Questions answered"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="flex justify-between font-mono text-xs text-muted-foreground">
            <span>
              {answeredCount}/{total} answered
            </span>
            <span>{progressPercent}%</span>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_17rem]">
        <section className="flex flex-col gap-6 rounded-2xl border bg-card p-5 sm:p-7" aria-live="polite">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-accent px-2 py-0.5 font-mono text-xs font-medium text-accent-foreground">
              {UNIT_LABEL[current.unitId]}
            </span>
            <span className="font-mono text-xs text-muted-foreground">Q{String(index + 1).padStart(2, '0')}</span>
          </div>

          <h2
            ref={questionHeadingRef}
            tabIndex={-1}
            className="whitespace-pre-line text-pretty text-lg font-medium leading-relaxed outline-none sm:text-xl"
          >
            {current.question}
          </h2>

          <div role="radiogroup" aria-label="Answer options" className="flex flex-col gap-3">
            {OPTION_KEYS.map((key) => {
              const isSelected = selected === key
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => select(key)}
                  className={cn(
                    'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors outline-none sm:p-4',
                    'focus-visible:ring-3 focus-visible:ring-ring/50',
                    isSelected ? 'border-primary bg-accent' : 'hover:border-primary/40 hover:bg-muted',
                  )}
                >
                  <span
                    className={cn(
                      'flex size-7 shrink-0 items-center justify-center rounded-md border font-mono text-sm font-semibold',
                      isSelected ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground',
                    )}
                  >
                    {key}
                  </span>
                  <span className="whitespace-pre-line pt-0.5 leading-relaxed">{current.options[key]}</span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <Button variant="outline" size="lg" className="h-10 px-4" disabled={index === 0} onClick={() => goTo(index - 1)}>
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <div className="flex items-center gap-2">
              {selected && (
                <Button variant="ghost" size="lg" className="h-10 px-3" onClick={clear}>
                  <Eraser aria-hidden="true" />
                  <span className="hidden sm:inline">Clear</span>
                </Button>
              )}
              {isLast ? (
                <Button size="lg" className="h-10 px-5" onClick={() => setDialog('submit')}>
                  <Send aria-hidden="true" />
                  Submit
                </Button>
              ) : (
                <Button size="lg" className="h-10 px-4" onClick={() => goTo(index + 1)}>
                  Next
                  <ChevronRight aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
        </section>

        <aside className="flex flex-col gap-4 rounded-2xl border bg-card p-5 lg:self-start">
          <QuestionNavigator
            questions={questions}
            answers={answers}
            currentIndex={index}
            onSelect={goTo}
          />
          <Button variant="secondary" size="lg" className="h-10 w-full" onClick={() => setDialog('submit')}>
            <Send aria-hidden="true" />
            Submit quiz
          </Button>
          <p className="hidden text-xs leading-relaxed text-muted-foreground lg:block">
            Shortcuts: <kbd className="font-mono">A–D</kbd> or <kbd className="font-mono">1–4</kbd> to answer,{' '}
            <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd> to move.
          </p>
        </aside>
      </div>

      {dialog === 'submit' && (
        <ConfirmDialog
          title="Submit your answers?"
          description={
            unansweredCount > 0
              ? `You have ${unansweredCount} unanswered ${unansweredCount === 1 ? 'question' : 'questions'}. They will be marked as unanswered.`
              : 'You have answered every question. Ready to see your results?'
          }
          confirmLabel="Submit"
          onConfirm={() => submit()}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === 'exit' && (
        <ConfirmDialog
          title="Leave this quiz?"
          description="Your progress in this attempt will be lost."
          confirmLabel="Leave quiz"
          destructive
          onConfirm={onExit}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  )
}
