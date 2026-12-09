import { PracticeApp } from '@/components/practice/practice-app'
import { loadQuestionBank } from '@/lib/question-bank'

export default async function Page() {
  const bank = await loadQuestionBank()
  return <PracticeApp bank={bank} canEditAnswers={process.env.NODE_ENV === 'development'} />
}
