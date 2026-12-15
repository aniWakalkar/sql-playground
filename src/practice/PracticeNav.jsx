import { LEVELS, ROUNDS } from './questions.js'

// Above the question: back to the Practice screen with the levels, then the question numbers of the open level
export default function PracticeNav({ practice }) {
  const { solved, round, level, index, questions, goTo, openRound } = practice

  return (
    <nav className="practice-nav" aria-label={`${ROUNDS[round].name}, level ${level + 1}: ${LEVELS[level].name}`}>
      <button className="practice-back" title="Back to the rounds and levels" onClick={() => openRound(round)}>
        <i className="codicon codicon-arrow-left" /> SQL Practice
      </button>
      <div className="practice-steps">
        {questions.map((q, i) => (
          <button
            key={q.id}
            className={`${i === index ? 'current' : ''} ${solved.has(q.id) ? 'solved' : ''}`}
            aria-current={i === index ? 'step' : undefined}
            title={`Question ${i + 1}${solved.has(q.id) ? ' (solved)' : ''}`}
            onClick={() => goTo(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </nav>
  )
}
