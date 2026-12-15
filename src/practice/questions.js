import { PRACTICAL } from '../../content/practice/practical.js'
import { THEORY } from '../../content/practice/theory.js'

export const LEVELS = [
  { name: 'Beginner', difficulty: 'Easy', about: 'First steps: reading and filtering data' },
  { name: 'Junior Developer', difficulty: 'Medium', about: 'Joins, grouping and changing data' },
  { name: 'Mid-level Developer', difficulty: 'Intermediate', about: 'Subqueries, views and table design' },
  { name: 'Senior Developer', difficulty: 'Hard', about: 'Window functions, recursion, transactions and indexes' },
  { name: 'Expert', difficulty: 'Very hard', about: 'Complex analysis and how PostgreSQL works inside' },
]

// Same shuffled order every time, so options do not jump around when a question is opened again
function shuffle(items, seed) {
  const out = [...items]
  let n = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
  for (let i = out.length - 1; i > 0; i--) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    const j = Math.floor((n / 2 ** 32) * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// QUESTIONS[round][level] = [{ id, ask, ... }]
export const QUESTIONS = {
  theory: THEORY.map((level, l) =>
    level.map(([ask, answer, w1, w2, w3, why], i) => {
      const id = `theory-${l + 1}-${i + 1}`
      return { id, ask, answer, why, options: shuffle([answer, w1, w2, w3], id) }
    }),
  ),
  practical: PRACTICAL.map((level, l) => level.map((q, i) => ({ id: `practical-${l + 1}-${i + 1}`, ...q }))),
}

export const ROUNDS = {
  theory: { name: 'Theory', icon: 'checklist', about: 'Multiple-choice questions about SQL and databases' },
  practical: { name: 'Practical', icon: 'terminal', about: 'Write real queries on the sample data' },
}

export const solvedCount = (round, level, solved) => QUESTIONS[round][level].filter((q) => solved.has(q.id)).length

// A level opens when every question of the level before it is solved
export const isUnlocked = (round, level, solved) =>
  level === 0 || QUESTIONS[round].slice(0, level).every((questions) => questions.every((q) => solved.has(q.id)))
