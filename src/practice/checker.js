import { splitStatements } from '../sqlSplit.js'
import { toBlocks } from '../runner.js'

// These would end the transaction that protects the sample data
const NOT_ALLOWED = /^(begin|start\s+transaction|commit|end|rollback|abort|savepoint|release|prepare\s+transaction|use|create\s+database|drop\s+database|\\)/i

// One value as text, so that 60000, "60000.00" and 60000.001 count as equal
function normalize(value) {
  if (value === null || value === undefined) return '\u0000null'
  const text = (typeof value === 'object' ? JSON.stringify(value) : String(value)).trimEnd()
  if (/^-?\d+(\.\d+)?$/.test(text)) return (Number(text) + 0).toFixed(2).replace(/^-0\.00$/, '0.00')
  return text.replace(/^(\d{4}-\d\d-\d\d) 00:00:00(\+00)?$/, '$1')
}

/** null when the results are equal, otherwise a sentence about what is different. */
export function compareResults(expected, actual, ordered) {
  if (actual.columns.length !== expected.columns.length) {
    return `Your result has ${count(actual.columns.length, 'column')}, but it should have ${expected.columns.length}.`
  }
  if (actual.rows.length !== expected.rows.length) {
    return `Your result has ${count(actual.rows.length, 'row')}, but it should have ${expected.rows.length}.`
  }
  const want = expected.rows.map((r) => JSON.stringify(r.map(normalize)))
  const got = actual.rows.map((r) => JSON.stringify(r.map(normalize)))
  if (want.every((row, i) => row === got[i])) return null
  const wantSorted = [...want].sort()
  const gotSorted = [...got].sort()
  if (wantSorted.every((row, i) => row === gotSorted[i])) {
    return ordered ? 'The rows are right, but the order is not.' : null
  }
  return 'The number of rows and columns is right, but some values are different. Check the column order too.'
}

const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// What stops the SQL from being run at all, or null
function problemWith(sql) {
  const statements = splitStatements(sql)
  if (!statements.length) return { correct: false, empty: true, message: 'Write a query first.' }
  const blocked = statements.find((s) => NOT_ALLOWED.test(s.text))
  if (!blocked) return null
  return { correct: false, message: `You don't need ${blocked.text.split(/\s+/)[0].toUpperCase()} here. Practice runs on its own copy of the data and resets after every run.` }
}

/**
 * Checks answers on a private copy of the sample data. Every run happens in a transaction that is
 * rolled back, so questions never affect each other or the learner's own databases.
 * openDatabase() must return a PGlite instance that already contains the tables.
 */
export function createChecker(openDatabase) {
  let ready = null
  let queue = Promise.resolve()

  // Runs jobs one after another, each in its own transaction
  function inTransaction(job) {
    const result = queue.then(async () => {
      ready ??= openDatabase()
      const db = await ready.catch((e) => {
        ready = null
        throw e
      })
      await db.exec('BEGIN')
      try {
        return await job(db)
      } finally {
        await db.exec('ROLLBACK')
      }
    })
    queue = result.catch(() => {})
    return result
  }

  async function runAll(db, sql) {
    const blocks = []
    for (const statement of splitStatements(sql)) blocks.push(...toBlocks(await db.exec(statement.text, { rowMode: 'array' }), statement.text))
    return blocks
  }

  // Runs the SQL and returns the table to compare: the last result, or the verify query
  async function run(db, sql, verify) {
    const blocks = await runAll(db, sql)
    if (!verify) return blocks.findLast((b) => b.kind === 'rows') ?? null
    return toBlocks(await db.exec(verify, { rowMode: 'array' }), verify)[0]
  }

  return {
    sample: (table) => inTransaction((db) => run(db, `SELECT * FROM ${table} ORDER BY 1`)),

    expected: (question) => inTransaction((db) => run(db, question.sql, question.verify)),

    /** Only runs the SQL, without judging it: { ran, message, table, after } */
    async tryOut(question, sql) {
      const problem = problemWith(sql)
      if (problem) return problem
      try {
        return await inTransaction(async (db) => {
          const blocks = await runAll(db, sql)
          const table = blocks.findLast((b) => b.kind === 'rows')
          if (table) return { ran: true, table }
          const message = blocks.at(-1)?.message ?? 'Done'
          // INSERT, UPDATE ...: show what the data looks like now
          const after = question.verify && (await run(db, '', question.verify).catch(() => null))
          return { ran: true, message, table: after, after: true }
        })
      } catch (e) {
        return { correct: false, error: true, message: e.message, hint: e.hint }
      }
    },

    /** { correct, message, table } where table is what the learner's SQL produced */
    async check(question, sql) {
      const problem = problemWith(sql)
      if (problem) return problem

      const expected = await this.expected(question)
      let table
      try {
        table = await inTransaction(async (db) => {
          // run the learner's SQL first, so that its own errors are reported, not those of the verify query
          const own = await run(db, sql)
          if (!question.verify) return own
          return run(db, '', question.verify).catch(() => null)
        })
      } catch (e) {
        return { correct: false, error: true, message: e.message, hint: e.hint }
      }
      if (!table) {
        return { correct: false, mismatch: true, message: question.verify ? 'That ran, but what the question asks for was not created.' : 'That ran, but it returned no table. Use a SELECT query.' }
      }
      const difference = compareResults(expected, table, question.ordered)
      if (!difference) return { correct: true, table }
      return { correct: false, mismatch: true, message: question.verify ? 'The data after your statement is not what the question asks for.' : difference, table }
    },
  }
}
