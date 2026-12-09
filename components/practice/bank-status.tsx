import { AlertTriangle, CheckCircle2, FileJson } from 'lucide-react'
import type { QuestionBank } from '@/lib/quiz'

const SAMPLE_FORMAT = `[
  {
    "id": "U1-001",
    "question": "Question text…",
    "options": {
      "A": "…", "B": "…",
      "C": "…", "D": "…"
    },
    "answer": "B",
    "explanation": "Optional"
  }
]`

export function BankStatus({ bank }: { bank: QuestionBank }) {
  const imported = bank.questions.length
  const percent = Math.min(100, Math.round((imported / bank.expectedTotal) * 100))
  const totalIssues = bank.units.reduce((sum, unit) => sum + unit.issues.length, 0)
  const complete = imported >= bank.expectedTotal && totalIssues === 0

  return (
    <aside aria-labelledby="bank-heading" className="flex flex-col gap-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-3">
        <h2 id="bank-heading" className="text-sm font-semibold">
          Question bank
        </h2>
        <p className="flex items-baseline gap-1.5">
          <span className="font-mono text-3xl font-semibold tracking-tight">{imported}</span>
          <span className="font-mono text-sm text-muted-foreground">/ {bank.expectedTotal} imported</span>
        </p>
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Question bank import progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <ul className="flex flex-col divide-y rounded-xl border">
        {bank.units.map((unit) => (
          <li key={unit.id} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{unit.name}</span>
              <span className="font-mono text-sm">{unit.questionCount}</span>
            </div>
            {unit.issues.length > 0 && (
              <details className="text-xs text-destructive">
                <summary className="flex cursor-pointer items-center gap-1">
                  <AlertTriangle className="size-3" aria-hidden="true" />
                  {unit.issues.length} skipped {unit.issues.length === 1 ? 'entry' : 'entries'}
                </summary>
                <ul className="mt-2 flex flex-col gap-1 leading-relaxed">
                  {unit.issues.slice(0, 20).map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                  {unit.issues.length > 20 && <li>…and {unit.issues.length - 20} more</li>}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>

      {complete ? (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          All questions imported and valid.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <FileJson className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Add questions to <code className="font-mono text-xs text-foreground">data/question-bank/unit-1.json</code>,{' '}
              <code className="font-mono text-xs text-foreground">unit-2.json</code> and{' '}
              <code className="font-mono text-xs text-foreground">unit-3.json</code> using this format:
            </span>
          </p>
          <pre className="overflow-x-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed text-secondary-foreground">
            {SAMPLE_FORMAT}
          </pre>
        </div>
      )}
    </aside>
  )
}
