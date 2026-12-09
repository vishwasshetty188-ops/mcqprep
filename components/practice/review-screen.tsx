'use client'

import { useState } from 'react'
import { ArrowLeft, Check, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { OPTION_KEYS, displayOrder, type ItemStatus, type QuizResult } from '@/lib/quiz'

interface ReviewScreenProps {
  result: QuizResult
  onBack: () => void
  onRetry: (includeUnanswered: boolean) => void
}

type Filter = 'all' | ItemStatus

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'incorrect', label: 'Incorrect' },
  { id: 'unanswered', label: 'Unanswered' },
  { id: 'correct', label: 'Correct' },
  { id: 'unscored', label: 'Not scored' },
]

const UNIT_LABEL: Record<string, string> = { 'unit-1': 'Unit 1', 'unit-2': 'Unit 2', 'unit-3': 'Unit 3' }

const STATUS_STYLE: Record<ItemStatus, { label: string; className: string }> = {
  correct: { label: 'Correct', className: 'bg-success/10 text-success' },
  incorrect: { label: 'Incorrect', className: 'bg-destructive/10 text-destructive' },
  unanswered: { label: 'Unanswered', className: 'bg-muted text-muted-foreground' },
  unscored: { label: 'Answer key unavailable', className: 'border border-dashed text-muted-foreground' },
}

export function ReviewScreen({ result, onBack, onRetry }: ReviewScreenProps) {
  const [filter, setFilter] = useState<Filter>(result.counts.incorrect > 0 ? 'incorrect' : 'all')
  const filters = FILTERS.filter((f) => f.id !== 'unscored' || result.counts.unscored > 0)
  const numbered = result.items.map((item, i) => ({ ...item, number: i + 1 }))
  const visible = filter === 'all' ? numbered : numbered.filter((item) => item.status === filter)
  const countFor = (id: Filter) => (id === 'all' ? result.items.length : result.counts[id])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit" onClick={onBack}>
            <ArrowLeft aria-hidden="true" />
            Back to results
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight">Question review</h1>
          <p className="text-sm text-muted-foreground">{result.config.title}</p>
        </div>
        {result.counts.incorrect > 0 && (
          <Button variant="secondary" size="lg" className="h-10 px-4" onClick={() => onRetry(false)}>
            <RotateCcw aria-hidden="true" />
            Retry incorrect ({result.counts.incorrect})
          </Button>
        )}
      </div>

      <div role="tablist" aria-label="Filter questions" className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {filters.map((f) => {
          const active = filter === f.id
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={cn(
                'flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm transition-colors outline-none',
                'focus-visible:ring-3 focus-visible:ring-ring/50',
                active ? 'bg-card font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {f.label}
              <span className="font-mono text-xs text-muted-foreground">{countFor(f.id)}</span>
            </button>
          )
        })}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          No questions in this category.
        </p>
      ) : (
        <ol className="flex flex-col gap-4">
          {visible.map(({ question, selected, status, number }) => (
            <li key={question.id} className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">Q{String(number).padStart(2, '0')}</span>
                <span className="rounded-md bg-accent px-2 py-0.5 font-mono text-xs text-accent-foreground">
                  {UNIT_LABEL[question.unitId]}
                </span>
                <span className={cn('ml-auto rounded-md px-2 py-0.5 text-xs font-medium', STATUS_STYLE[status].className)}>
                  {STATUS_STYLE[status].label}
                </span>
              </div>
              <h2 className="whitespace-pre-line text-pretty font-medium leading-relaxed">{question.question}</h2>
              <ul className="flex flex-col gap-2">
                {displayOrder(question).map((key, position) => {
                  const isAnswer = key === question.answer
                  const isWrongPick = key === selected && !isAnswer && question.answer !== null
                  const isUnscoredPick = key === selected && question.answer === null
                  return (
                    <li
                      key={key}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border p-3 text-sm',
                        isAnswer && 'border-success/50 bg-success/10',
                        isWrongPick && 'border-destructive/50 bg-destructive/10',
                        isUnscoredPick && 'border-primary/50 bg-accent',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold',
                          isAnswer && 'border-success bg-success text-success-foreground',
                          isWrongPick && 'border-destructive bg-destructive text-destructive-foreground',
                        )}
                      >
                        {OPTION_KEYS[position]}
                      </span>
                      <span className="flex-1 whitespace-pre-line pt-0.5 leading-relaxed">{question.options[key]}</span>
                      {isAnswer && (
                        <span className="flex shrink-0 items-center gap-1 pt-0.5 text-xs font-medium text-success">
                          <Check className="size-3.5" aria-hidden="true" />
                          {key === selected ? 'Your answer' : 'Correct answer'}
                        </span>
                      )}
                      {isUnscoredPick && (
                        <span className="shrink-0 pt-0.5 text-xs font-medium text-primary">Your answer</span>
                      )}
                      {isWrongPick && (
                        <span className="flex shrink-0 items-center gap-1 pt-0.5 text-xs font-medium text-destructive">
                          <X className="size-3.5" aria-hidden="true" />
                          Your answer
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
              {question.explanation && (
                <p className="rounded-xl bg-muted p-3 text-sm leading-relaxed text-secondary-foreground">
                  <span className="font-semibold">Explanation: </span>
                  {question.explanation}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
