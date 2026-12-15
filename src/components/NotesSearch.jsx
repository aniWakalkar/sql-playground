import { useEffect, useRef } from 'react'

// The search box: above the list of notes, or in the search tab. The results open in the "Search notes" tab.
// focusRequested is set by the search icon and Ctrl+Shift+F
export default function NotesSearch({ query, onQuery, onOpen, focusRequested, onFocused }) {
  const inputRef = useRef(null)
  useEffect(() => {
    if (!focusRequested) return
    inputRef.current?.focus()
    inputRef.current?.select()
    onFocused()
  }, [focusRequested, onFocused])

  return (
    <div className="search-bar">
      <i className="codicon codicon-search" />
      <input
        ref={inputRef}
        value={query}
        onFocus={onOpen}
        onChange={(e) => {
          onQuery(e.target.value)
          onOpen()
        }}
        onKeyDown={(e) => e.key === 'Escape' && onQuery('')}
        placeholder="Search notes, e.g. joins"
        aria-label="Search notes"
        title="Search all notes (Ctrl+Shift+F)"
        spellCheck={false}
      />
      {query && (
        <button className="icon-btn" title="Clear (Esc)" onClick={() => { onQuery(''); inputRef.current?.focus() }}>
          <i className="codicon codicon-close" />
        </button>
      )}
    </div>
  )
}
