import { BookOpenCheck } from 'lucide-react'

interface SiteHeaderProps {
  onHome?: () => void
  totalQuestions: number
}

export function SiteHeader({ onHome, totalQuestions }: SiteHeaderProps) {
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
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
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
        <span className="rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
          {totalQuestions} in bank
        </span>
      </div>
    </header>
  )
}
