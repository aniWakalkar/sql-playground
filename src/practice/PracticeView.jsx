import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import { openSampleDatabase } from '../db.js'
import { load, save } from '../util.js'
import { ResultTable } from '../components/OutputPane.jsx'
import { createChecker } from './checker.js'
import PracticeNav from './PracticeNav.jsx'
import { isUnlocked, LEVELS, QUESTIONS, ROUNDS, solvedCount } from './questions.js'
import './practice.css'

const checker = createChecker(openSampleDatabase)
const TRIES_BEFORE_ANSWER = 3
const NEXT_DELAY_MS = 900 // long enough to see "Correct!"

const EDITOR_OPTIONS = {
  fontSize: 14,
  fontFamily: "Consolas, 'Cascadia Code', 'Courier New', monospace",
  minimap: { enabled: false },
  automaticLayout: true,
  scrollBeyondLastLine: false,
  wordBasedSuggestions: 'off',
  tabSize: 4,
  lineNumbersMinChars: 3,
  fixedOverflowWidgets: true,
  padding: { top: 8 },
}

// Text with `code` parts
const Text = ({ children }) => children.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))

// showNav: the sidebar is not showing the question numbers, so show them here
export default function PracticeView({ practice, showNav }) {
  const { round, question, index, solved } = practice

  if (!question) {
    return <Levels round={round} solved={solved} finished={practice.finished} onRound={practice.openRound} onLevel={practice.openLevel} />
  }

  const Question = round === 'theory' ? TheoryQuestion : PracticalQuestion
  return (
    <div className="practice">
      <div className="practice-content">
        {showNav && <PracticeNav practice={practice} />}
        <Question
          key={question.id}
          number={index + 1}
          question={question}
          solved={solved.has(question.id)}
          onSolved={practice.markSolved}
          onNext={practice.next}
        />
      </div>
    </div>
  )
}

function Levels({ round, solved, finished, onRound, onLevel }) {
  return (
    <div className="practice">
      <div className="practice-content">
        <h1>SQL Practice</h1>
        <p className="dim">Choose a round. Solve all 20 questions of a level to open the next one.</p>
        <div className="practice-rounds">
          {Object.entries(ROUNDS).map(([id, r]) => {
            const done = LEVELS.reduce((sum, _, l) => sum + solvedCount(id, l, solved), 0)
            return (
              <button key={id} className={`practice-card ${id === round ? 'selected' : ''}`} aria-pressed={id === round} onClick={() => onRound(id)}>
                <i className={`codicon codicon-${r.icon}`} />
                <span>
                  <b>{r.name}</b>
                  <span className="dim">{r.about}</span>
                  <span className="dim">{done} of {QUESTIONS[id].flat().length} solved</span>
                </span>
              </button>
            )
          })}
        </div>

        {finished != null && (
          <div className="practice-feedback good">
            <i className="codicon codicon-pass-filled" />
            <span>
              <b>Level {finished + 1} complete!</b>{' '}
              {LEVELS[finished + 1] ? `Level ${finished + 2}: ${LEVELS[finished + 1].name} is open now.` : 'That was the last level of this round.'}
            </span>
          </div>
        )}

        {round && (
          <div className="practice-levels">
            {LEVELS.map((l, i) => {
              const open = isUnlocked(round, i, solved)
              const total = QUESTIONS[round][i].length
              const done = solvedCount(round, i, solved)
              return (
                <button key={l.name} className="practice-card level" disabled={!open} onClick={() => onLevel(i)} title={open ? undefined : `Solve all questions of level ${i} first`}>
                  <i className={`codicon codicon-${!open ? 'lock' : done === total ? 'pass-filled' : 'unlock'}`} />
                  <span>
                    <b>Level {i + 1}: {l.name}</b>
                    <span className="dim">{l.about}</span>
                    {!open && <span className="dim">Locked. Complete level {i} to open it.</span>}
                  </span>
                  <span className="practice-level-side">
                    <span className="practice-tag">{l.difficulty}</span>
                    <span className="dim">{done} / {total}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function TheoryQuestion({ question, number, solved, onSolved, onNext }) {
  const [choice, setChoice] = useState(solved ? question.answer : null)
  const [wrong, setWrong] = useState([])
  const [lastWrong, setLastWrong] = useState(false)

  const check = () => {
    if (choice === question.answer) {
      onSolved()
      setLastWrong(false)
    } else {
      setWrong([...wrong, choice])
      setChoice(null)
      setLastWrong(true)
    }
  }

  return (
    <>
      <h2 className="practice-ask"><span className="dim">{number}.</span> <span><Text>{question.ask}</Text></span></h2>
      <div className="practice-options" role="radiogroup" aria-label="Answers">
        {question.options.map((option) => {
          const state = solved && option === question.answer ? 'right' : wrong.includes(option) ? 'wrong' : choice === option ? 'chosen' : ''
          return (
            <button
              key={option}
              role="radio"
              aria-checked={choice === option}
              className={state}
              disabled={solved || wrong.includes(option)}
              onClick={() => {
                setChoice(option)
                setLastWrong(false)
              }}
            >
              <i className={`codicon codicon-${state === 'right' ? 'pass-filled' : state === 'wrong' ? 'error' : state === 'chosen' ? 'circle-filled' : 'circle-large-outline'}`} />
              <span><Text>{option}</Text></span>
            </button>
          )
        })}
      </div>
      {lastWrong && (
        <div className="practice-feedback bad">
          <i className="codicon codicon-error" /> <span>Not correct. Try another answer.</span>
        </div>
      )}
      {solved && (
        <div className="practice-feedback good">
          <i className="codicon codicon-pass-filled" />
          <span><b>Correct.</b> <Text>{question.why}</Text></span>
        </div>
      )}
      <div className="practice-actions">
        {solved ? (
          <button className="run-btn" onClick={onNext}>Next <i className="codicon codicon-arrow-right" /></button>
        ) : (
          <button className="run-btn" disabled={!choice} onClick={check}>Check answer</button>
        )}
      </div>
    </>
  )
}

function SampleData({ tables }) {
  const [active, setActive] = useState(tables[0])
  const [data, setData] = useState({})
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    for (const table of tables) {
      checker.sample(table).then(
        (result) => alive && setData((prev) => ({ ...prev, [table]: result })),
        (e) => alive && setError(e.message),
      )
    }
    return () => {
      alive = false
    }
  }, [tables])

  return (
    <div className="practice-sample">
      <div className="practice-tabs">
        {tables.map((t) => (
          <button key={t} className={t === active ? 'active' : ''} onClick={() => setActive(t)}>
            <i className="codicon codicon-table icon-table" /> {t}
          </button>
        ))}
      </div>
      {error ? <p className="practice-loading">Could not load the sample data: {error}</p>
        : data[active] ? <ResultTable columns={data[active].columns} rows={data[active].rows} />
        : <p className="practice-loading"><i className="codicon codicon-loading codicon-modifier-spin" /> Loading sample data…</p>}
    </div>
  )
}

function PracticalQuestion({ question, number, solved, onSolved, onNext }) {
  // a ref, so that running right after typing always uses the newest text
  const sqlRef = useRef(null)
  sqlRef.current ??= load('practice.drafts', {})?.[question.id] ?? ''
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(null) // 'run' | 'submit' while working
  const [tries, setTries] = useState(0)
  const [expected, setExpected] = useState(null)
  const [showHint, setShowHint] = useState(false)
  const [showAnswer, setShowAnswer] = useState(false)
  const resultRef = useRef(null)

  const edit = (value = '') => {
    sqlRef.current = value
    save('practice.drafts', { ...load('practice.drafts', {}), [question.id]: value })
  }

  // 'run' only shows the result; 'submit' checks the answer and counts as a try
  const execute = async (mode) => {
    if (busy || correct) return
    setBusy(mode)
    try {
      const out = await (mode === 'run' ? checker.tryOut : checker.check).call(checker, question, sqlRef.current)
      setResult(out)
      if (mode === 'run') return
      if (out.correct) onSolved()
      else if (!out.empty) setTries((n) => n + 1)
    } catch (e) {
      setResult({ correct: false, error: true, message: e.message })
    } finally {
      setBusy(null)
    }
  }
  const executeRef = useRef(execute)
  executeRef.current = execute

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ block: 'nearest' })
  }, [result])

  // A correct answer leads to the next question by itself
  const nextRef = useRef(onNext)
  nextRef.current = onNext
  const correct = Boolean(result?.correct)
  useEffect(() => {
    if (!correct) return
    const timer = setTimeout(() => nextRef.current(), NEXT_DELAY_MS)
    return () => clearTimeout(timer)
  }, [correct])

  const toggleExpected = async () => {
    if (expected) return setExpected(null)
    try {
      setExpected(await checker.expected(question))
    } catch (e) {
      setResult({ correct: false, error: true, message: e.message })
    }
  }

  const handleMount = (editor) => {
    editor.onKeyDown((e) => {
      const run = e.keyCode === monaco.KeyCode.F5 || ((e.ctrlKey || e.metaKey) && e.keyCode === monaco.KeyCode.Enter)
      if (!run) return
      e.preventDefault()
      e.stopPropagation()
      executeRef.current(e.shiftKey ? 'submit' : 'run')
    })
    editor.focus()
  }

  const canSeeAnswer = solved || tries >= TRIES_BEFORE_ANSWER

  return (
    <>
      {question.tables.length > 0 && <SampleData tables={question.tables} />}
      <h2 className="practice-ask"><span className="dim">{number}.</span> <span><Text>{question.ask}</Text></span></h2>

      <div className="practice-editor">
        <Editor
          height="170px"
          theme="vs-dark"
          language="sql"
          path={`inmemory://practice/${question.id}.sql`}
          defaultValue={sqlRef.current}
          onChange={edit}
          onMount={handleMount}
          options={EDITOR_OPTIONS}
          loading={<div className="editor-loading">Loading editor…</div>}
        />
      </div>

      <div className="practice-actions">
        <button className="tool-btn" disabled={Boolean(busy)} title="Only run the query and see its result (Ctrl+Enter or F5)" onClick={() => execute('run')}>
          <i className={`codicon ${busy === 'run' ? 'codicon-loading codicon-modifier-spin' : 'codicon-play'}`} /> Run
        </button>
        <button className="run-btn" disabled={Boolean(busy)} title="Check your answer. If it is right, the next question opens (Ctrl+Shift+Enter)" onClick={() => execute('submit')}>
          <i className={`codicon ${busy === 'submit' ? 'codicon-loading codicon-modifier-spin' : 'codicon-check'}`} /> Submit and next
        </button>
        <span className="practice-divider" />
        <button className="tool-btn" aria-expanded={Boolean(expected)} onClick={toggleExpected}>Expected result</button>
        <button className="tool-btn" aria-expanded={showHint} onClick={() => setShowHint(!showHint)}>Hint</button>
        <button
          className="tool-btn"
          disabled={!canSeeAnswer}
          aria-expanded={showAnswer}
          title={canSeeAnswer ? undefined : `Opens after ${TRIES_BEFORE_ANSWER} wrong answers`}
          onClick={() => setShowAnswer(!showAnswer)}
        >
          {!canSeeAnswer && <i className="codicon codicon-lock" />} Answer
        </button>
      </div>

      {showHint && <p className="practice-hint"><b>Hint:</b> <Text>{question.hint}</Text></p>}
      {showAnswer && <pre className="practice-answer">{question.sql}</pre>}
      {expected && (
        <div className="practice-result">
          <h3>{question.verify ? 'Expected result after your statement' : 'Expected result'}</h3>
          <ResultTable columns={expected.columns} rows={expected.rows} />
        </div>
      )}

      <div ref={resultRef}>
        {result ? (
          <>
            <div className={`practice-feedback ${result.ran ? 'info' : result.correct ? 'good' : 'bad'}`}>
              <i className={`codicon codicon-${result.ran ? 'info' : result.correct ? 'pass-filled' : 'error'}`} />
              <span>
                {result.ran ? <>{result.message && <><b>{result.message}.</b> </>}This was only a run. Press <b>Submit and next</b> to check your answer.</>
                  : result.correct ? <><b>Correct!</b> Opening the next question…</> : <><b>{result.error ? 'ERROR:' : result.mismatch && 'Output mismatch.'}</b> {result.message}</>}
                {result.hint && <div>{result.hint}</div>}
              </span>
            </div>
            {/* Submit only says whether the answer is right; Run shows the rows */}
            {result.ran && result.table && (
              <div className="practice-result">
                <h3>{result.after ? 'After your statement' : 'Your result'}</h3>
                <ResultTable columns={result.table.columns} rows={result.table.rows} />
              </div>
            )}
          </>
        ) : (
          solved && (
            <div className="practice-feedback good">
              <i className="codicon codicon-pass-filled" /> <span>You have solved this question.</span>
            </div>
          )
        )}
      </div>
    </>
  )
}
