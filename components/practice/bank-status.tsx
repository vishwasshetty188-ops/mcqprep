import { AlertTriangle, CheckCircle2, KeyRound } from 'lucide-react'
import type { QuestionBank } from '@/lib/quiz'

interface BankStatusProps {
  bank: QuestionBank
  onOpenAnswerKey: () => void
}

export function BankStatus({ bank, onOpenAnswerKey }: BankStatusProps) {
  const imported = bank.questions.length
  const verified = bank.units.reduce((sum, unit) => sum + unit.verifiedCount, 0)
  const verifiedPercent = imported === 0 ? 0 : Math.round((verified / imported) * 100)
  const totalIssues = bank.units.reduce((sum, unit) => sum + unit.issues.length, 0)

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
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-muted-foreground">Verified answers</span>
            <span className="font-mono">
              {verified} / {imported}
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Verified answers"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={verifiedPercent}
          >
            <div className="h-full rounded-full bg-success transition-all" style={{ width: `${verifiedPercent}%` }} />
          </div>
        </div>
      </div>

      <ul className="flex flex-col divide-y rounded-xl border">
        {bank.units.map((unit) => (
          <li key={unit.id} className="flex flex-col gap-1 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{unit.name}</span>
              <span className="flex items-baseline gap-2">
                <span className="font-mono text-sm">{unit.questionCount}</span>
                <span className="font-mono text-xs text-muted-foreground">{unit.verifiedCount} verified</span>
              </span>
            </div>
            {unit.issues.length > 0 && (
              <details className="text-xs text-destructive">
                <summary className="flex cursor-pointer items-center gap-1">
                  <AlertTriangle className="size-3" aria-hidden="true" />
                  {unit.issues.length} {unit.issues.length === 1 ? 'issue' : 'issues'}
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

      {imported >= bank.expectedTotal && totalIssues === 0 && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          All {imported} questions imported.
        </p>
      )}

      <button
        type="button"
        onClick={onOpenAnswerKey}
        className="flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <KeyRound className="size-4 text-primary" aria-hidden="true" />
        {verified < imported ? 'Enter correct answers' : 'Edit answer key'}
      </button>
    </aside>
  )
}
