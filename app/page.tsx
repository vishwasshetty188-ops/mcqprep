import { PracticeApp } from '@/components/practice/practice-app'
import { loadQuestionBank } from '@/lib/question-bank'

export default function Page() {
  const bank = loadQuestionBank()
  return <PracticeApp bank={bank} />
}
