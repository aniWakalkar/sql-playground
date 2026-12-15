import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { buildIndex, rehypeHighlight, searchNotes } from '../noteSearch.js'
import NotesSearch from './NotesSearch.jsx'
import Markdown from './Markdown.jsx'

const SUGGESTIONS = ['Joins', 'Normalization', 'Window functions', 'Subquery', 'Index', 'ACID', 'GROUP BY', 'Primary key']
const PAGE = 10

function Result({ result, plugins, notes, onOpenInEditor, onOpenNote }) {
  return (
    <section className="search-result" data-result={result.id}>
      <header>
        <div className="search-result-head">
          <h2>{result.title}</h2>
          <div className="search-path">
            <i className="codicon codicon-markdown icon-md" />
            {[result.note.name, ...result.path].join(' › ')}
          </div>
        </div>
        <button className="tool-btn" title="Open the full note at this section" onClick={() => onOpenNote(result.note.id, result.headingIndex)}>
          <i className="codicon codicon-go-to-file" /> Open note
        </button>
      </header>
      <div className="markdown-body">
        <Markdown text={result.markdown} plugins={plugins} notes={notes} onOpenInEditor={onOpenInEditor} onOpenNote={onOpenNote} />
      </div>
    </section>
  )
}

export default function SearchView({ query, onQuery, box, notes, onOpenInEditor, onOpenNote }) {
  const scrollRef = useRef(null)
  const deferred = useDeferredValue(query.trim())
  const index = useMemo(() => buildIndex(notes), [notes])
  const { topics, mentions, words, partial } = useMemo(() => searchNotes(index, deferred), [index, deferred])
  const plugins = useMemo(() => [() => rehypeHighlight(words)], [words])
  const [limit, setLimit] = useState(PAGE)

  useEffect(() => {
    setLimit(PAGE)
    scrollRef.current?.scrollTo(0, 0)
  }, [deferred])

  const total = topics.length + mentions.length
  const shownTopics = topics.slice(0, limit)
  const shownMentions = mentions.slice(0, Math.max(0, limit - topics.length))
  const jumpTo = (id) => scrollRef.current?.querySelector(`[data-result="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start' })
  const common = { plugins, notes, onOpenInEditor, onOpenNote }

  return (
    <div className="search-view">
      {box && <NotesSearch {...box} />}
      <div className="search-scroll" ref={scrollRef}>
        <div className="search-content">
          {!deferred && (
            <>
              <p className="dim">Type a topic in the search box, or pick one here.</p>
              <div className="search-chips">
                {SUGGESTIONS.map((s) => <button key={s} onClick={() => onQuery(s)}>{s}</button>)}
              </div>
            </>
          )}
          {deferred && !total && <p className="dim">Nothing about “{deferred}” in your notes. Try another word or check the spelling.</p>}
          {total > 0 && (
            <p className="dim">
              {partial && 'No section has all of these words, so these match some of them. '}
              “{deferred}”: {topics.length} {topics.length === 1 ? 'topic' : 'topics'}, mentioned in {mentions.length} other {mentions.length === 1 ? 'section' : 'sections'}
            </p>
          )}
          {shownTopics.length > 1 && (
            <div className="search-chips">
              {shownTopics.map((r) => <button key={r.id} onClick={() => jumpTo(r.id)}>{r.title}</button>)}
            </div>
          )}
          {shownTopics.map((r) => <Result key={r.id} result={r} {...common} />)}
          {shownMentions.length > 0 && <h3 className="search-group">Also mentioned in</h3>}
          {shownMentions.map((r) => <Result key={r.id} result={r} {...common} />)}
          {total > limit && (
            <button className="tool-btn search-more" onClick={() => setLimit(limit + PAGE)}>Show more ({total - limit} left)</button>
          )}
        </div>
      </div>
    </div>
  )
}
