import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronUp, Home, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import certificationQuestionsData from '@/data/questions.json'
import survivabilityQuestionsData from '@/data/survivability-questions.json'
import {
  getQuestionChunks,
  isSelectionCorrect,
  prepareQuizSession,
} from '@/lib/quiz'
import { cn } from '@/lib/utils'
import type { QuizAnswerRecord, QuizQuestion } from '@/types/quiz'

type Stage = 'start' | 'quiz' | 'result'
type SubjectId = 'certification' | 'survivability'

const DELAY_OPTIONS = [1, 2, 3, 5, 10] as const

const SUBJECTS = [
  {
    id: 'certification' as const,
    label: 'Сертификация ТОиР',
    title: 'Сертификация ТОиР',
    chunks: getQuestionChunks(certificationQuestionsData as QuizQuestion[], 50),
  },
  {
    id: 'survivability' as const,
    label: 'Живучесть',
    title: 'Эксплуатационная живучесть',
    chunks: getQuestionChunks(survivabilityQuestionsData as QuizQuestion[], 50),
  },
]

export function App() {
  const [stage, setStage] = useState<Stage>('start')
  const [selectedSubjectId, setSelectedSubjectId] = useState<SubjectId>('certification')
  const [selectedChunkId, setSelectedChunkId] = useState<number>(0)
  const [delaySeconds, setDelaySeconds] = useState<number>(2)
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedIndices, setSelectedIndices] = useState<number[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [records, setRecords] = useState<QuizAnswerRecord[]>([])
  const [showMistakes, setShowMistakes] = useState(false)

  const activeSubject =
    SUBJECTS.find((subject) => subject.id === selectedSubjectId) ?? SUBJECTS[0]
  const questionChunks = activeSubject.chunks
  const currentQuestion = questions[currentIndex]
  const activeChunk = questionChunks[selectedChunkId] ?? questionChunks[0]

  const selectSubject = useCallback((subjectId: SubjectId) => {
    setSelectedSubjectId(subjectId)
    setSelectedChunkId(0)
  }, [])

  const startQuiz = useCallback(
    (chunkId: number) => {
      const chunk = questionChunks[chunkId] ?? questionChunks[0]
      if (!chunk) return
      setSelectedChunkId(chunk.id)
      setQuestions(prepareQuizSession(chunk.questions))
      setCurrentIndex(0)
      setSelectedIndices([])
      setSubmitted(false)
      setRecords([])
      setShowMistakes(false)
      setStage('quiz')
    },
    [questionChunks],
  )

  const goHome = useCallback(() => {
    setQuestions([])
    setCurrentIndex(0)
    setSelectedIndices([])
    setSubmitted(false)
    setRecords([])
    setShowMistakes(false)
    setStage('start')
  }, [])

  const submitAnswer = useCallback(
    (indicesToCheck: number[]) => {
      if (!currentQuestion || submitted) return
      const correct = isSelectionCorrect(
        indicesToCheck,
        currentQuestion.correctIndices,
      )
      setSelectedIndices(indicesToCheck)
      setSubmitted(true)
      setRecords((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedIndices: indicesToCheck,
          isCorrect: correct,
        },
      ])
    },
    [currentQuestion, submitted],
  )

  const handleOptionClick = useCallback(
    (optionIndex: number) => {
      if (!currentQuestion || submitted) return

      if (currentQuestion.type === 'single') {
        submitAnswer([optionIndex])
        return
      }

      setSelectedIndices((prev) => {
        if (prev.includes(optionIndex)) {
          return prev.filter((idx) => idx !== optionIndex)
        }
        if (prev.length >= currentQuestion.correctIndices.length) {
          return prev
        }
        return [...prev, optionIndex]
      })
    },
    [currentQuestion, submitted, submitAnswer],
  )

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= questions.length) {
      setStage('result')
      return
    }
    setCurrentIndex((prev) => prev + 1)
    setSelectedIndices([])
    setSubmitted(false)
  }, [currentIndex, questions.length])

  useEffect(() => {
    if (stage !== 'quiz' || !submitted) return

    const timer = window.setTimeout(() => {
      handleNext()
    }, delaySeconds * 1000)

    return () => window.clearTimeout(timer)
  }, [delaySeconds, handleNext, stage, submitted])

  useEffect(() => {
    if (stage !== 'quiz' || !currentQuestion) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return
      }

      if (!submitted && event.key >= '1' && event.key <= '5') {
        const optionIndex = Number(event.key) - 1
        if (optionIndex < currentQuestion.options.length) {
          event.preventDefault()
          handleOptionClick(optionIndex)
        }
        return
      }

      if (
        event.key === 'Enter' &&
        !submitted &&
        currentQuestion.type === 'multi' &&
        selectedIndices.length === currentQuestion.correctIndices.length
      ) {
        event.preventDefault()
        submitAnswer(selectedIndices)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    currentQuestion,
    handleOptionClick,
    selectedIndices,
    stage,
    submitAnswer,
    submitted,
  ])

  const correctCount = useMemo(
    () => records.filter((record) => record.isCorrect).length,
    [records],
  )

  const mistakes = useMemo(
    () => records.filter((record) => !record.isCorrect),
    [records],
  )

  if (stage === 'start') {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-3 py-4 text-foreground">
        <div className="w-full max-w-md border border-border bg-card p-5 sm:p-6">
          <div
            role="tablist"
            aria-label="Предмет"
            className="grid grid-cols-2 gap-1 border border-border bg-muted/40 p-1"
          >
            {SUBJECTS.map((subject) => {
              const isSelected = subject.id === selectedSubjectId
              return (
                <button
                  key={subject.id}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => selectSubject(subject.id)}
                  className={cn(
                    'cursor-pointer px-2 py-1.5 text-center text-xs font-medium transition-colors',
                    isSelected
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {subject.label}
                </button>
              )
            })}
          </div>

          <h1 className="mt-4 text-center text-lg font-semibold tracking-tight sm:text-xl">
            {activeSubject.title}
          </h1>

          <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {questionChunks.map((chunk) => {
              const isSelected = chunk.id === selectedChunkId
              return (
                <button
                  key={chunk.id}
                  type="button"
                  onClick={() => setSelectedChunkId(chunk.id)}
                  className={cn(
                    'cursor-pointer border px-2.5 py-2 text-center text-xs font-medium tabular-nums transition-colors',
                    isSelected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-foreground hover:bg-muted',
                  )}
                >
                  {chunk.label}
                </button>
              )
            })}
          </div>

          <Button
            size="default"
            className="mt-4 w-full"
            onClick={() => startQuiz(selectedChunkId)}
          >
            Начать
          </Button>
        </div>
      </main>
    )
  }

  if (stage === 'result') {
    const total = questions.length
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0

    return (
      <main className="min-h-dvh bg-background px-3 py-5 text-foreground">
        <div className="mx-auto w-full max-w-xl space-y-4">
          <section className="border border-border bg-card p-5 text-center sm:p-6">
            <div className="text-xs font-medium tabular-nums text-muted-foreground">
              {activeSubject.label} · {activeChunk?.label}
            </div>
            <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
              {percentage}%
            </div>
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {correctCount} / {total}
            </p>

            <div className="mt-4 flex gap-2">
              <Button
                size="default"
                className="flex-1"
                onClick={() => startQuiz(selectedChunkId)}
              >
                <RotateCcw className="size-3.5" />
                Повторить
              </Button>
              <Button
                size="default"
                variant="outline"
                onClick={goHome}
              >
                <Home className="size-3.5" />
                Домой
              </Button>
            </div>
          </section>

          {mistakes.length > 0 && (
            <section className="border border-border bg-card">
              <button
                type="button"
                onClick={() => setShowMistakes((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-xs font-medium hover:bg-muted/50"
              >
                <span>Ошибки ({mistakes.length})</span>
                {showMistakes ? (
                  <ChevronUp className="size-4 text-muted-foreground" />
                ) : (
                  <ChevronDown className="size-4 text-muted-foreground" />
                )}
              </button>

              {showMistakes && (
                <div className="divide-y divide-border border-t border-border">
                  {mistakes.map((record, index) => (
                    <div key={`${record.question.id}-${index}`} className="space-y-2 p-4">
                      <div className="text-xs font-medium leading-snug sm:text-sm">
                        {record.question.question}
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="text-red-600 dark:text-red-400">
                          {record.selectedIndices
                            .map((idx) => record.question.options[idx])
                            .join('; ')}
                        </div>
                        <div className="text-emerald-600 dark:text-emerald-400">
                          {record.question.correctIndices
                            .map((idx) => record.question.options[idx])
                            .join('; ')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    )
  }

  if (!currentQuestion) return null

  const progress = ((currentIndex + (submitted ? 1 : 0)) / questions.length) * 100
  const requiredCount = currentQuestion.correctIndices.length

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="h-1 w-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-3 py-2 text-xs">
          <div className="flex items-center gap-2 font-medium tabular-nums">
            <button
              type="button"
              onClick={goHome}
              title="Домой"
              aria-label="Домой"
              className="flex size-6 cursor-pointer items-center justify-center border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Home className="size-3.5" />
            </button>
            <span className="text-muted-foreground">
              {currentIndex + 1}/{questions.length}
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">
              ✓ {correctCount}
            </span>
          </div>

          <div className="flex items-center gap-1" aria-label="Пауза в секундах">
            {DELAY_OPTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setDelaySeconds(sec)}
                className={cn(
                  'cursor-pointer border px-1.5 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
                  delaySeconds === sec
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                {sec}с
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-3 py-3 sm:py-5">
        <div className="space-y-3">
          <div className="border border-border bg-card p-3.5 sm:p-5">
            {currentQuestion.type === 'multi' && (
              <div className="mb-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                {selectedIndices.length}/{requiredCount}
              </div>
            )}
            <h2 className="text-sm font-medium leading-snug sm:text-base sm:leading-relaxed">
              {currentQuestion.question}
            </h2>
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedIndices.includes(idx)
              const isCorrectOption = currentQuestion.correctIndices.includes(idx)

              let stateClasses =
                'border-border bg-card hover:bg-muted/60 text-foreground'

              if (!submitted && isSelected) {
                stateClasses = 'border-primary bg-primary/5 ring-1 ring-primary'
              } else if (submitted) {
                if (isCorrectOption) {
                  stateClasses =
                    'border-emerald-600 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100'
                } else if (isSelected && !isCorrectOption) {
                  stateClasses =
                    'border-red-600 bg-red-50 text-red-950 dark:bg-red-950/40 dark:text-red-100'
                } else {
                  stateClasses = 'border-border bg-card opacity-50'
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleOptionClick(idx)}
                  className={cn(
                    'flex w-full items-start gap-2.5 border px-3 py-2.5 text-left text-xs transition-colors sm:gap-3 sm:px-3.5 sm:py-3 sm:text-sm',
                    !submitted && 'cursor-pointer',
                    stateClasses,
                  )}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center border text-[11px] font-semibold tabular-nums',
                      !submitted && isSelected
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-muted/60 text-muted-foreground',
                      submitted &&
                        isCorrectOption &&
                        'border-emerald-600 bg-emerald-600 text-white',
                      submitted &&
                        isSelected &&
                        !isCorrectOption &&
                        'border-red-600 bg-red-600 text-white',
                    )}
                  >
                    {submitted && isCorrectOption ? (
                      <Check className="size-3" />
                    ) : submitted && isSelected && !isCorrectOption ? (
                      <X className="size-3" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span className="flex-1 leading-snug">{option}</span>
                </button>
              )
            })}
          </div>

          {!submitted && currentQuestion.type === 'multi' && (
            <div className="flex justify-end pt-0.5">
              <Button
                size="sm"
                className="w-full sm:w-auto"
                disabled={selectedIndices.length !== requiredCount}
                onClick={() => submitAnswer(selectedIndices)}
              >
                Проверить
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App
