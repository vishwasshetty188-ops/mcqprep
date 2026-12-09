'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, ArrowLeft, Check, Eraser, Loader2, Lock, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { OPTION_KEYS, UNIT_IDS, UNIT_LABEL, type OptionKey, type QuestionBank, type UnitId } from '@/lib/quiz'

interface AnswerKeyScreenProps {
  bank: QuestionBank
  canEdit: boolean
  onBack: () => void
}

type Filter = 'missing' | 'verified' | 'all'
type SaveState = { status: 'saving' } | { status: 'saved' } | { status: 'error'; message: string }

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'missing', label: 'Needs answer' },
  { id: 'verified', label: 'Verified' },
  { id: 'all', label: 'All' },
]

export function AnswerKeyScreen({ bank, canEdit, onBack }: AnswerKeyScreenProps) {
  const router = useRouter()
  const [unit, setUnit] = useState<UnitId>('unit-1')
  const [filter, setFilter] = useState<Filter>('missing')
  const [query, setQuery] = useState('')
  const [overrides, setOverrides] = useState<Record<string, OptionKey | null>>({})
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({})

  const answerOf = (id: string, fallback: OptionKey | null) => (id in overrides ? overrides[id] : fallback)

  const verifiedByUnit = useMemo(() => {
    const counts = Object.fromEntries(UNIT_IDS.map((id) => [id, 0])) as Record<UnitId, number>
    for (const q of bank.questions) if (answerOf(q.id, q.answer)) counts[q.unitId]++
    return counts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank.questions, overrides])

  const totalVerified = Object.values(verifiedByUnit).reduce((a, b) => a + b, 0)
  const unitQuestions = bank.questions.filter((q) => q.unitId === unit)
  const needle = query.trim().toLowerCase()
  const visible = unitQuestions.filter((q) => {
    const answer = answerOf(q.id, q.answer)
    if (filter === 'missing' && answer) return false
    if (filter === 'verified' && !answer) return false
    if (!needle) return true
    return (
      q.question.toLowerCase().includes(needle) ||
      String(q.number) === needle ||
      OPTION_KEYS.some((key) => q.options[key].toLowerCase().includes(needle))
    )
  })

  async function save(id: string, answer: OptionKey | null) {
    if (!canEdit) return
    const previous = overrides[id]
    const hadPrevious = id in overrides
    setOverrides((current) => ({ ...current, [id]: answer }))
    setSaveStates((current) => ({ ...current, [id]: { status: 'saving' } }))
    try {
      const response = await fetch('/api/answer-key', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, answer }),
      })
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(data?.error ?? 'Could not save.')
      }
      setSaveStates((current) => ({ ...current, [id]: { status: 'saved' } }))
      router.refresh()
    } catch (error) {
      setOverrides((current) => {
        const next = { ...current }
        if (hadPrevious) next[id] = previous
        else delete next[id]
        return next
      })
      setSaveStates((current) => ({
        ...current,
        [id]: { status: 'error', message: error instanceof Error ? error.message : 'Could not save.' },
      }))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Button variant="ghost" size="sm" className="-ml-2 w-fit" onClick={onBack}>
          <ArrowLeft aria-hidden="true" />
          Back to dashboard
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Answer key</h1>
        <p className="max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
          Tap the correct option for each question. Answers save automatically. Only questions with a verified
          answer count toward quiz scores.
        </p>
      </div>

      {!canEdit && (
        <p className="flex items-start gap-2 rounded-xl border bg-card p-4 text-sm leading-relaxed text-muted-foreground">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          This published site is read-only. Enter answers in the v0 preview, then publish again to update the live
          site.
        </p>
      )}

      <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold">Verified answers</span>
          <span className="font-mono text-sm">
            {totalVerified} / {bank.questions.length}
          </span>
        </div>
        <div
          className="h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Verified answers"
          aria-valuemin={0}
          aria-valuemax={bank.questions.length}
          aria-valuenow={totalVerified}
        >
          <div
            className="h-full rounded-full bg-success transition-all"
            style={{ width: `${bank.questions.length ? (totalVerified / bank.questions.length) * 100 : 0}%` }}
          />
        </div>
      </section>

      <div className="flex flex-col gap-3">
        <div role="tablist" aria-label="Unit" className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {bank.units.map((u) => {
            const active = unit === u.id
            return (
              <button
                key={u.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setUnit(u.id)}
                className={cn(
                  'flex h-11 flex-col items-center justify-center rounded-lg text-sm outline-none transition-colors',
                  'focus-visible:ring-3 focus-visible:ring-ring/50',
                  active ? 'bg-card font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span>{u.name}</span>
                <span className="font-mono text-[11px] font-normal text-muted-foreground">
                  {verifiedByUnit[u.id]}/{u.questionCount}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="flex gap-1 rounded-xl bg-muted p-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  'h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm outline-none transition-colors',
                  'focus-visible:ring-3 focus-visible:ring-ring/50',
                  filter === f.id ? 'bg-card font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <label className="relative flex-1">
            <span className="sr-only">Search questions</span>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search text or question number"
              className="h-11 w-full rounded-xl border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          {filter === 'missing' && !needle
            ? `Every ${UNIT_LABEL[unit]} question has a verified answer.`
            : 'No questions match.'}
        </p>
      ) : (
        <ol className="flex flex-col gap-4">
          {visible.map((q) => {
            const answer = answerOf(q.id, q.answer)
            const state = saveStates[q.id]
            return (
              <li key={q.id} className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold">Q{q.number ?? '?'}</span>
                  {q.topic && (
                    <span className="line-clamp-1 min-w-0 flex-1 text-xs text-muted-foreground" title={q.topic}>
                      {q.topic}
                    </span>
                  )}
                  <span className="ml-auto flex items-center gap-1 text-xs" aria-live="polite">
                    {state?.status === 'saving' && (
                      <>
                        <Loader2 className="size-3.5 animate-spin text-muted-foreground" aria-hidden="true" />
                        <span className="text-muted-foreground">Saving</span>
                      </>
                    )}
                    {state?.status === 'saved' && (
                      <>
                        <Check className="size-3.5 text-success" aria-hidden="true" />
                        <span className="text-success">Saved</span>
                      </>
                    )}
                    {state?.status === 'error' && (
                      <>
                        <AlertTriangle className="size-3.5 text-destructive" aria-hidden="true" />
                        <span className="text-destructive">{state.message}</span>
                      </>
                    )}
                  </span>
                </div>
                <h2 className="whitespace-pre-line text-pretty font-medium leading-relaxed">{q.question}</h2>
                <div role="radiogroup" aria-label={`Correct answer for question ${q.number}`} className="flex flex-col gap-2">
                  {OPTION_KEYS.map((key) => {
                    const chosen = answer === key
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={chosen}
                        disabled={!canEdit}
                        onClick={() => save(q.id, key)}
                        className={cn(
                          'flex items-start gap-3 rounded-xl border p-3 text-left text-sm outline-none transition-colors',
                          'focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed',
                          chosen ? 'border-success/60 bg-success/10' : 'enabled:hover:bg-muted',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold',
                            chosen && 'border-success bg-success text-success-foreground',
                          )}
                        >
                          {key}
                        </span>
                        <span className="flex-1 whitespace-pre-line pt-0.5 leading-relaxed">{q.options[key]}</span>
                        {chosen && (
                          <span className="flex shrink-0 items-center gap-1 pt-0.5 text-xs font-medium text-success">
                            <Check className="size-3.5" aria-hidden="true" />
                            Correct
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                {answer && canEdit && (
                  <Button variant="ghost" size="sm" className="w-fit" onClick={() => save(q.id, null)}>
                    <Eraser aria-hidden="true" />
                    Clear answer
                  </Button>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
