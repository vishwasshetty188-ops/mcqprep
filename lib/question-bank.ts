import unit1 from '@/data/question-bank/unit-1.json'
import unit2 from '@/data/question-bank/unit-2.json'
import unit3 from '@/data/question-bank/unit-3.json'
import {
  OPTION_KEYS,
  type OptionKey,
  type Question,
  type QuestionBank,
  type UnitId,
  type UnitSummary,
} from '@/lib/quiz'

export const EXPECTED_TOTAL_QUESTIONS = 290

const UNIT_SOURCES: { id: UnitId; name: string; file: string; data: unknown }[] = [
  { id: 'unit-1', name: 'Unit 1', file: 'data/question-bank/unit-1.json', data: unit1 },
  { id: 'unit-2', name: 'Unit 2', file: 'data/question-bank/unit-2.json', data: unit2 },
  { id: 'unit-3', name: 'Unit 3', file: 'data/question-bank/unit-3.json', data: unit3 },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(value: unknown): string | null {
  if (typeof value === 'number') return String(value)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Accepts options either as an object keyed A–D or as an array of exactly four strings.
 */
function readOptions(raw: unknown): Record<OptionKey, string> | string {
  const values: unknown[] = Array.isArray(raw)
    ? raw
    : isRecord(raw)
      ? OPTION_KEYS.map((key) => raw[key] ?? raw[key.toLowerCase()])
      : []
  if (values.length !== 4) return 'needs exactly four options (A, B, C, D)'
  const options = {} as Record<OptionKey, string>
  for (const [index, key] of OPTION_KEYS.entries()) {
    const text = readText(values[index])
    if (!text) return `option ${key} is missing or empty`
    options[key] = text
  }
  return options
}

function parseUnit(source: (typeof UNIT_SOURCES)[number], seenIds: Set<string>) {
  const issues: string[] = []
  const questions: Question[] = []

  if (!Array.isArray(source.data)) {
    issues.push('File must contain a JSON array of questions.')
    return { questions, issues }
  }

  source.data.forEach((entry, index) => {
    const label = `Question #${index + 1}`
    if (!isRecord(entry)) {
      issues.push(`${label}: must be an object.`)
      return
    }

    const text = readText(entry.question)
    if (!text) {
      issues.push(`${label}: "question" text is missing.`)
      return
    }

    const options = readOptions(entry.options)
    if (typeof options === 'string') {
      issues.push(`${label}: ${options}.`)
      return
    }

    const answer = readText(entry.answer)?.toUpperCase()
    if (!answer || !OPTION_KEYS.includes(answer as OptionKey)) {
      issues.push(`${label}: "answer" must be one of A, B, C or D.`)
      return
    }

    const id = readText(entry.id) ?? `${source.id}-${index + 1}`
    if (seenIds.has(id)) {
      issues.push(`${label}: duplicate id "${id}".`)
      return
    }
    seenIds.add(id)

    questions.push({
      id,
      unitId: source.id,
      question: text,
      options,
      answer: answer as OptionKey,
      explanation: readText(entry.explanation) ?? undefined,
    })
  })

  return { questions, issues }
}

export function loadQuestionBank(): QuestionBank {
  const seenIds = new Set<string>()
  const units: UnitSummary[] = []
  const questions: Question[] = []

  for (const source of UNIT_SOURCES) {
    const parsed = parseUnit(source, seenIds)
    questions.push(...parsed.questions)
    units.push({
      id: source.id,
      name: source.name,
      file: source.file,
      questionCount: parsed.questions.length,
      issues: parsed.issues,
    })
  }

  return { units, questions, expectedTotal: EXPECTED_TOTAL_QUESTIONS }
}
