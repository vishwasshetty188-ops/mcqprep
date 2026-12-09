import { readFile, rename, writeFile } from 'node:fs/promises'
import { NextResponse, type NextRequest } from 'next/server'
import { unitFilePath } from '@/lib/question-bank'
import { isOptionKey, type UnitId } from '@/lib/quiz'

const ID_PATTERN = /^U([123])-\d{3}$/

// Serializes writes so rapid clicks never interleave read-modify-write on the same file.
let writeQueue: Promise<unknown> = Promise.resolve()

function isSameOrigin(request: NextRequest) {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false
  const origin = request.headers.get('origin')
  if (!origin) return fetchSite !== null
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/**
 * Saves a verified answer into data/question-bank/unit-N.json.
 * Editing is only enabled on the local development server; deployed sites are read-only.
 */
export async function PATCH(request: NextRequest) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'The answer key can only be edited in the development preview.' }, { status: 403 })
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: 'Cross-site requests are not allowed.' }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }

  const { id, answer } = (body ?? {}) as { id?: unknown; answer?: unknown }
  const match = typeof id === 'string' ? ID_PATTERN.exec(id) : null
  if (!match) return NextResponse.json({ error: 'Invalid question id.' }, { status: 400 })
  if (answer !== null && !isOptionKey(answer)) {
    return NextResponse.json({ error: 'Answer must be A, B, C, D or null.' }, { status: 400 })
  }

  const file = unitFilePath(`unit-${match[1]}` as UnitId)

  const result = writeQueue.then(async () => {
    const rows = JSON.parse(await readFile(file, 'utf8')) as { id: string; answer: unknown }[]
    const row = Array.isArray(rows) ? rows.find((entry) => entry.id === id) : undefined
    if (!row) return false
    row.answer = answer
    const temp = `${file}.tmp`
    await writeFile(temp, JSON.stringify(rows, null, 2) + '\n')
    await rename(temp, file)
    return true
  })
  writeQueue = result.catch(() => undefined)

  try {
    const found = await result
    if (!found) return NextResponse.json({ error: 'Question not found.' }, { status: 404 })
    return NextResponse.json({ id, answer })
  } catch {
    return NextResponse.json({ error: 'Could not save the answer key file.' }, { status: 500 })
  }
}
