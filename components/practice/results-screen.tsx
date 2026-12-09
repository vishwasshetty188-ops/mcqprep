import { CheckCircle2, CircleDashed, Clock, HelpCircle, Home, ListChecks, RotateCcw, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { UNIT_IDS, formatDuration, type QuizResult } from '@/lib/quiz'

interface ResultsScreenProps {
  result: QuizResult
  onReview: () => void
  onRetry: (includeUnanswered: boolean) => void
  onRetake: () => void
  onHome: () => void
}

const UNIT_LABEL: Record<string, string> = { 'unit-1': 'Unit 1', 'unit-2': 'Unit 2', 'unit-3': 'Unit 3' }

function verdict(percent: number) {
  if (percent >= 85) return 'Excellent work — you are exam ready.'
  if (percent >= 70) return 'Strong attempt. Review the misses to lock it in.'
  if (percent >= 50) return 'Good foundation. Retry the incorrect ones to improve.'
  return 'Keep going — focused retries will move this quickly.'
}

export function ResultsScreen({ result, onReview, onRetry, onRetake, onHome }: ResultsScreenProps) {
  const { counts, items, elapsedSec, timedOut } = result
  const total = items.length
  const scored = total - counts.unscored
  const percent = scored === 0 ? 0 : Math.round((counts.correct / scored) * 100)
  const answered = counts.correct + counts.incorrect
  const accuracy = answered === 0 ? 0 : Math.round((counts.correct / answered) * 100)

  const stats = [
    { label: 'Correct', value: counts.correct, icon: CheckCircle2, tone: 'text-success', bar: 'bg-success' },
    { label: 'Incorrect', value: counts.incorrect, icon: XCircle, tone: 'text-destructive', bar: 'bg-destructive' },
    { label: 'Unanswered', value: counts.unanswered, icon: CircleDashed, tone: 'text-muted-foreground', bar: 'bg-muted-foreground/40' },
  ]
  const barStats = [
    ...stats,
    { label: 'Not scored', value: counts.unscored, icon: HelpCircle, tone: 'text-muted-foreground', bar: 'bg-border' },
  ]

  const byUnit = UNIT_IDS.map((unitId) => {
    const unitItems = items.filter((item) => item.question.unitId === unitId && item.status !== 'unscored')
    return {
      unitId,
      total: unitItems.length,
      correct: unitItems.filter((item) => item.status === 'correct').length,
    }
  }).filter((unit) => unit.total > 0)

  return (
    <div className="flex flex-col gap-6">
      <section className="grid gap-6 rounded-2xl border bg-card p-5 sm:p-7 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-xs uppercase tracking-widest text-primary">Your score</p>
          <p className="flex items-baseline gap-2">
            <span className="font-mono text-6xl font-semibold tracking-tight">{scored === 0 ? '—' : `${percent}%`}</span>
          </p>
          <p className="font-mono text-sm text-muted-foreground">
            {counts.correct} of {scored} scored correct
          </p>
        </div>
        <div className="flex flex-col gap-4">
          <h1 className="text-balance text-2xl font-semibold tracking-tight">
            {scored === 0 ? 'Quiz complete — none of these questions have an answer key (Answer key unavailable).' : verdict(percent)}
          </h1>
          <p className="text-sm text-muted-foreground">{result.config.title}</p>
          {counts.unscored > 0 && (
            <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-sm leading-relaxed text-secondary-foreground">
              <HelpCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {counts.unscored} {counts.unscored === 1 ? 'question has' : 'questions have'} no answer key (“Answer key unavailable”), so{' '}
              {counts.unscored === 1 ? 'it was' : 'they were'} left out of your score.
            </p>
          )}
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {barStats.map((stat) =>
              stat.value > 0 ? (
                <div key={stat.label} className={stat.bar} style={{ width: `${(stat.value / total) * 100}%` }} />
              ) : null,
            )}
          </div>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <div className="flex items-center gap-1.5">
              <Clock className="size-4 text-muted-foreground" aria-hidden="true" />
              <dt className="text-muted-foreground">Time</dt>
              <dd className="font-mono font-semibold">{formatDuration(elapsedSec)}</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt className="text-muted-foreground">Accuracy on attempted</dt>
              <dd className="font-mono font-semibold">{accuracy}%</dd>
            </div>
            {timedOut && (
              <div className="flex items-center gap-1.5 text-destructive">
                <dt className="sr-only">Status</dt>
                <dd className="font-medium">Time ran out — auto-submitted</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section aria-label="Result breakdown" className="grid gap-3 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex items-center justify-between rounded-2xl border bg-card p-5">
            <div className="flex flex-col gap-1">
              <span className="text-sm text-muted-foreground">{stat.label}</span>
              <span className="font-mono text-3xl font-semibold">{stat.value}</span>
            </div>
            <stat.icon className={cn('size-7', stat.tone)} aria-hidden="true" />
          </div>
        ))}
      </section>

      {byUnit.length > 1 && scored > 0 && (
        <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:p-6">
          <h2 className="text-sm font-semibold">By unit</h2>
          <ul className="flex flex-col gap-3">
            {byUnit.map((unit) => {
              const pct = Math.round((unit.correct / unit.total) * 100)
              return (
                <li key={unit.unitId} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 text-sm">
                  <span className="font-medium">{UNIT_LABEL[unit.unitId]}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">
                    {unit.correct}/{unit.total} · {pct}%
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button size="lg" className="h-11 px-5" onClick={onReview}>
          <ListChecks aria-hidden="true" />
          Review answers
        </Button>
        <Button variant="secondary" size="lg" className="h-11 px-5" disabled={counts.incorrect === 0} onClick={() => onRetry(false)}>
          <RotateCcw aria-hidden="true" />
          Retry incorrect ({counts.incorrect})
        </Button>
        {counts.unanswered > 0 && (
          <Button variant="secondary" size="lg" className="h-11 px-5" onClick={() => onRetry(true)}>
            <RotateCcw aria-hidden="true" />
            Retry incorrect + unanswered ({counts.incorrect + counts.unanswered})
          </Button>
        )}
        <Button variant="outline" size="lg" className="h-11 px-5" onClick={onRetake}>
          Retake full set
        </Button>
        <Button variant="ghost" size="lg" className="h-11 px-5 sm:ml-auto" onClick={onHome}>
          <Home aria-hidden="true" />
          Dashboard
        </Button>
      </section>
    </div>
  )
}
