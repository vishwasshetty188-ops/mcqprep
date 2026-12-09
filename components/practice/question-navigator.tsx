import { cn } from '@/lib/utils'
import type { Answers, Question } from '@/lib/quiz'

interface QuestionNavigatorProps {
  questions: Question[]
  answers: Answers
  currentIndex: number
  onSelect: (index: number) => void
}

export function QuestionNavigator({ questions, answers, currentIndex, onSelect }: QuestionNavigatorProps) {
  return (
    <nav aria-label="Question navigator" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Questions</h3>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-sm bg-primary" aria-hidden="true" />
            Answered
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2.5 rounded-sm border bg-muted" aria-hidden="true" />
            Open
          </span>
        </div>
      </div>
      <ol className="grid max-h-64 grid-cols-8 gap-1.5 overflow-y-auto p-0.5 sm:grid-cols-10 lg:grid-cols-6">
        {questions.map((question, i) => {
          const answered = Boolean(answers[question.id])
          const current = i === currentIndex
          return (
            <li key={question.id}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-current={current ? 'step' : undefined}
                aria-label={`Question ${i + 1}${answered ? ', answered' : ', not answered'}`}
                className={cn(
                  'flex aspect-square w-full items-center justify-center rounded-md font-mono text-xs transition-colors outline-none',
                  'focus-visible:ring-3 focus-visible:ring-ring/50',
                  answered ? 'bg-primary text-primary-foreground' : 'border bg-muted text-muted-foreground hover:bg-accent',
                  current && 'ring-2 ring-foreground ring-offset-2 ring-offset-card',
                )}
              >
                {i + 1}
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
