import { BookOpenCheck, KeyRound } from 'lucide-react'

interface SiteHeaderProps {
  onHome?: () => void
  onAnswerKey?: () => void
  totalQuestions: number
}

export function SiteHeader({ onHome, onAnswerKey, totalQuestions }: SiteHeaderProps) {
  const brand = (
    <span className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <BookOpenCheck className="size-4" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold tracking-tight">MCQ Practice</span>
        <span className="text-xs text-muted-foreground">Engineering exam prep</span>
      </span>
    </span>
  )

  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {onHome ? (
          <button
            type="button"
            onClick={onHome}
            className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="MCQ Practice — back to dashboard"
          >
            {brand}
          </button>
        ) : (
          brand
        )}
        <div className="flex items-center gap-2">
          {onAnswerKey && (
            <button
              type="button"
              onClick={onAnswerKey}
              className="flex h-8 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <KeyRound className="size-3.5 text-primary" aria-hidden="true" />
              Answer key
            </button>
          )}
          <span className="hidden rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground sm:inline">
            {totalQuestions} in bank
          </span>
        </div>
      </div>
    </header>
  )
}
