export type QuestionKind = 'question' | 'question2' | 'question3'
export type QuestionType = 'single' | 'multi'

export interface QuizQuestion {
  id: number
  kind: QuestionKind
  type: QuestionType
  question: string
  options: string[]
  correctIndices: number[]
}

export interface QuizAnswerRecord {
  question: QuizQuestion
  selectedIndices: number[]
  isCorrect: boolean
}
