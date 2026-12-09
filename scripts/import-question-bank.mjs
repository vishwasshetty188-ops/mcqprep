// Splits the combined source question bank into one file per unit.
// Usage: node scripts/import-question-bank.mjs [path/to/source.json]
// Answers already entered in the unit files are kept when the source answer is null.
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const sourcePath = path.resolve(root, process.argv[2] ?? 'data/source/iks_mcq_question_bank.json')
const outDir = path.join(root, 'data/question-bank')
const UNITS = [1, 2, 3]
const KEYS = ['A', 'B', 'C', 'D']

function normalizeAnswer(value) {
  if (value === null || value === undefined) return null
  const letter = String(value).trim().toUpperCase()
  return KEYS.includes(letter) ? letter : null
}

async function readExistingAnswers(unit) {
  try {
    const rows = JSON.parse(await readFile(path.join(outDir, `unit-${unit}.json`), 'utf8'))
    return new Map(rows.filter((row) => row.answer).map((row) => [row.id, row.answer]))
  } catch {
    return new Map()
  }
}

const source = JSON.parse(await readFile(sourcePath, 'utf8'))
const all = Array.isArray(source) ? source : source.questions
if (!Array.isArray(all)) throw new Error('Source must be an array or an object with a "questions" array.')

let total = 0
for (const unit of UNITS) {
  const existing = await readExistingAnswers(unit)
  const rows = all
    .filter((q) => Number(q.unit) === unit)
    .sort((a, b) => a.question_number - b.question_number)
    .map((q) => {
      const id = `U${unit}-${String(q.question_number).padStart(3, '0')}`
      const options = {}
      for (const key of KEYS) {
        const value = q.options?.[key.toLowerCase()] ?? q.options?.[key]
        if (value === undefined || value === null) throw new Error(`${id}: option ${key} is missing`)
        options[key] = String(value)
      }
      return {
        id,
        number: q.question_number,
        topic: q.topic ?? null,
        question: q.question,
        options,
        answer: normalizeAnswer(q.correct_answer) ?? existing.get(id) ?? null,
      }
    })
  await writeFile(path.join(outDir, `unit-${unit}.json`), JSON.stringify(rows, null, 2) + '\n')
  total += rows.length
  const verified = rows.filter((row) => row.answer).length
  console.log(`unit-${unit}.json: ${rows.length} questions, ${verified} with verified answers`)
}

if (total !== all.length) {
  console.warn(`Warning: ${all.length - total} questions had a unit outside 1–3 and were not written.`)
}
console.log(`Imported ${total} of ${all.length} questions.`)
