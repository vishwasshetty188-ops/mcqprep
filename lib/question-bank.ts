import { readFile } from 'node:fs/promises'
import path from 'node:path'
import {
  OPTION_KEYS,
  UNIT_IDS,
  UNIT_LABEL,
  type OptionKey,
  type Question,
  type QuestionBank,
  type UnitId,
  type UnitSummary,
} from '@/lib/quiz'

export const EXPECTED_TOTAL_QUESTIONS = 290

export function unitFilePath(unitId: UnitId) {
  return path.join(process.cwd(), 'data', 'question-bank', `${unitId}.json`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readText(value: unknown): string | null {
  if (typeof value === 'number') return String(value)
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/** Accepts options keyed A–D (or a–d) or as an array of exactly four strings. */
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

/** null/missing means "not verified yet" — the question is kept but not scored. */
function readAnswer(raw: unknown): OptionKey | null | 'invalid' {
  if (raw === null || raw === undefined || raw === '') return null
  const letter = readText(raw)?.toUpperCase()
  return letter && (OPTION_KEYS as readonly string[]).includes(letter) ? (letter as OptionKey) : 'invalid'
}

async function readUnitFile(unitId: UnitId): Promise<unknown> {
  try {
    return JSON.parse(await readFile(unitFilePath(unitId), 'utf8'))
  } catch (error) {
    return error instanceof SyntaxError ? { parseError: error.message } : []
  }
}

function parseUnit(unitId: UnitId, data: unknown, seenIds: Set<string>) {
  const issues: string[] = []
  const questions: Question[] = []

  if (!Array.isArray(data)) {
    issues.push(
      isRecord(data) && typeof data.parseError === 'string'
        ? `File is not valid JSON: ${data.parseError}`
        : 'File must contain a JSON array of questions.',
    )
    return { questions, issues }
  }

  data.forEach((entry, index) => {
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

    const id = readText(entry.id) ?? `${unitId}-${index + 1}`
    if (seenIds.has(id)) {
      issues.push(`${label}: duplicate id "${id}".`)
      return
    }
    seenIds.add(id)

    const answer = readAnswer(entry.answer ?? entry.correct_answer)
    if (answer === 'invalid') issues.push(`${id}: answer must be A, B, C, D or null — treated as not verified.`)

    const number = typeof entry.number === 'number' ? entry.number : null
    questions.push({
      id,
      unitId,
      number,
      topic: readText(entry.topic),
      question: text,
      options,
      answer: answer === 'invalid' ? null : answer,
      explanation: readText(entry.explanation) ?? undefined,
    })
  })

  return { questions, issues }
}

export async function loadQuestionBank(): Promise<QuestionBank> {
  const seenIds = new Set<string>()
  const units: UnitSummary[] = []
  const questions: Question[] = []

  for (const unitId of UNIT_IDS) {
    const parsed = parseUnit(unitId, await readUnitFile(unitId), seenIds)
    questions.push(...parsed.questions)
    units.push({
      id: unitId,
      name: UNIT_LABEL[unitId],
      file: `data/question-bank/${unitId}.json`,
      questionCount: parsed.questions.length,
      verifiedCount: parsed.questions.filter((q) => q.answer !== null).length,
      issues: parsed.issues,
    })
  }

  return { units, questions, expectedTotal: EXPECTED_TOTAL_QUESTIONS }
}
