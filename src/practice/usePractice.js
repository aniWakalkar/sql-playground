import { useEffect, useState } from 'react'
import { load, save } from '../util.js'
import { isUnlocked, QUESTIONS } from './questions.js'

// Progress and position, shared by the Practice tab and its section in the sidebar
export function usePractice() {
  const [solved, setSolved] = useState(() => new Set(load('practice.solved', [])))
  // Where the learner is, remembered across tabs and reloads: { round, level, question }
  const [place, setPlace] = useState(() => load('practice.place', {}) ?? {})
  const [finished, setFinished] = useState(null) // level that was completed just now

  useEffect(() => save('practice.solved', [...solved]), [solved])
  useEffect(() => save('practice.place', place), [place])

  const { round, level, question: index } = place
  const questions = QUESTIONS[round]?.[level]
  const question = (questions && isUnlocked(round, level, solved) && questions[index]) || null

  const goTo = (i) => setPlace({ round, level, question: i })

  return {
    solved, finished, round, level, index, questions,
    question, // null while the levels are showing
    goTo,
    markSolved: () => setSolved((prev) => new Set(prev).add(question.id)),
    openRound: (r) => {
      setFinished(null)
      setPlace({ round: r })
    },
    openLevel: (l) => {
      const firstOpen = QUESTIONS[round][l].findIndex((q) => !solved.has(q.id))
      setFinished(null)
      setPlace({ round, level: l, question: Math.max(0, firstOpen) })
    },
    // Called when this question is solved: opens the next unsolved one, starting again from the top,
    // or goes back to the levels when all are done
    next: () => {
      const order = questions.map((_, i) => (index + 1 + i) % questions.length).filter((i) => i !== index)
      const target = order.find((i) => !solved.has(questions[i].id))
      if (target !== undefined) return goTo(target)
      setFinished(level)
      setPlace({ round })
    },
  }
}
