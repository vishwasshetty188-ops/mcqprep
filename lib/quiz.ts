export const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const
export type OptionKey = (typeof OPTION_KEYS)[number]

export const UNIT_IDS = ['unit-1', 'unit-2', 'unit-3'] as const
export type UnitId = (typeof UNIT_IDS)[number]

export type Scope = UnitId | 'all'
export type QuestionCount = 10 | 20 | 30 | 50 | 'all'
export const QUESTION_COUNTS: QuestionCount[] = [10, 20, 30, 50, 'all']

/** Seconds allowed per question when the quiz is timed. */
export const SECONDS_PER_QUESTION = 60

export interface Question {
  id: string
  unitId: UnitId
  number: number | null
  topic: string | null
  question: string
  options: Record<OptionKey, string>
  /** null until the correct answer has been verified and entered in the answer key. */
  answer: OptionKey | null
  explanation?: string
  /**
   * Display order of the ORIGINAL option keys for one quiz attempt, e.g. ['C','A','D','B']
   * means the first displayed option (label A) is the original option C.
   * Answers and the answer key always use the original keys, never displayed positions.
   */
  optionOrder?: readonly OptionKey[]
}

export function isOptionKey(value: unknown): value is OptionKey {
  return typeof value === 'string' && (OPTION_KEYS as readonly string[]).includes(value)
}

export const UNIT_LABEL: Record<UnitId, string> = { 'unit-1': 'Unit 1', 'unit-2': 'Unit 2', 'unit-3': 'Unit 3' }

export interface UnitSummary {
  id: UnitId
  name: string
  file: string
  questionCount: number
  verifiedCount: number
  issues: string[]
}

export interface QuestionBank {
  units: UnitSummary[]
  questions: Question[]
  expectedTotal: number
}

export type Answers = Record<string, OptionKey | undefined>

export type QuizMode = 'practice' | 'exam'

export interface QuizConfig {
  key: number
  mode: QuizMode
  title: string
  questions: Question[]
  timed: boolean
}

/** 'unscored' = the question has no verified answer yet, so it never counts toward the score. */
export type ItemStatus = 'correct' | 'incorrect' | 'unanswered' | 'unscored'

export interface GradedItem {
  question: Question
  selected?: OptionKey
  status: ItemStatus
}

export interface QuizResult {
  config: QuizConfig
  items: GradedItem[]
  elapsedSec: number
  timedOut: boolean
  counts: Record<ItemStatus, number>
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function pickRandom<T>(items: readonly T[], count: QuestionCount): T[] {
  const shuffled = shuffle(items)
  return count === 'all' ? shuffled : shuffled.slice(0, count)
}

/** Returns a copy of the question with a fresh random option order (original keys untouched). */
export function withShuffledOptions(question: Question): Question {
  return { ...question, optionOrder: shuffle(OPTION_KEYS) }
}

export function withShuffledOptionsAll(questions: readonly Question[]): Question[] {
  return questions.map(withShuffledOptions)
}

/** Original option keys in the order they are displayed (defaults to A, B, C, D). */
export function displayOrder(question: Question): readonly OptionKey[] {
  return question.optionOrder ?? OPTION_KEYS
}

/** The label (A–D) shown for an original option key in this question's display order. */
export function labelFor(question: Question, originalKey: OptionKey): OptionKey {
  return OPTION_KEYS[displayOrder(question).indexOf(originalKey)]
}

export function gradeQuiz(
  config: QuizConfig,
  answers: Answers,
  elapsedSec: number,
  timedOut: boolean,
): QuizResult {
  const counts: Record<ItemStatus, number> = { correct: 0, incorrect: 0, unanswered: 0, unscored: 0 }
  const items = config.questions.map<GradedItem>((question) => {
    const selected = answers[question.id]
    const status: ItemStatus =
      question.answer === null
        ? 'unscored'
        : !selected
          ? 'unanswered'
          : selected === question.answer
            ? 'correct'
            : 'incorrect'
    counts[status]++
    return { question, selected, status }
  })
  return { config, items, elapsedSec, timedOut, counts }
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}
