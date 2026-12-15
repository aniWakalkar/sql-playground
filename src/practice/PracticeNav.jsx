import { LEVELS, ROUNDS, solvedCount } from './questions.js'

// Back button and question numbers of the open level
export default function PracticeNav({ practice }) {
  const { solved, round, level, index, questions, goTo, openRound } = practice

  return (
    <div className="practice-nav">
      <button className="practice-back" title="Back to all levels" onClick={() => openRound(round)}>
        <i className="codicon codicon-arrow-left" />
        <span>
          <b>{ROUNDS[round].name}</b>
          <span className="dim">Level {level + 1}: {LEVELS[level].name}</span>
        </span>
      </button>
      <div className="dim">{solvedCount(round, level, solved)} of {questions.length} solved</div>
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
    </div>
  )
}
