import type { QuizQuestion } from '@/types/quiz'

export interface QuestionChunk {
  id: number
  label: string
  questions: QuizQuestion[]
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function getQuestionChunks(
  rawQuestions: QuizQuestion[],
  chunkSize = 50,
): QuestionChunk[] {
  const chunks: QuestionChunk[] = []
  for (let start = 0; start < rawQuestions.length; start += chunkSize) {
    const end = Math.min(start + chunkSize, rawQuestions.length)
    chunks.push({
      id: chunks.length,
      label: `${start + 1}–${end}`,
      questions: rawQuestions.slice(start, end),
    })
  }
  return chunks
}

export function prepareQuizSession(rawQuestions: QuizQuestion[]): QuizQuestion[] {
  return shuffleArray(rawQuestions).map((item) => {
    const taggedOptions = item.options.map((text, index) => ({
      text,
      isCorrect: item.correctIndices.includes(index),
    }))
    const shuffledOptions = shuffleArray(taggedOptions)

    return {
      ...item,
      options: shuffledOptions.map((opt) => opt.text),
      correctIndices: shuffledOptions
        .map((opt, idx) => (opt.isCorrect ? idx : -1))
        .filter((idx) => idx !== -1),
    }
  })
}

export function isSelectionCorrect(
  selectedIndices: number[],
  correctIndices: number[],
): boolean {
  if (selectedIndices.length !== correctIndices.length) return false
  const sortedSelected = [...selectedIndices].sort((a, b) => a - b)
  const sortedCorrect = [...correctIndices].sort((a, b) => a - b)
  return sortedSelected.every((val, idx) => val === sortedCorrect[idx])
}
