import { useEffect, useRef } from 'react'
import Markdown from './Markdown.jsx'

// target: { noteId, headingIndex } scrolls to that heading (set when a search result is opened)
export default function NoteView({ note, target, notes, onRun, onOpenInEditor, onOpenNote }) {
  const bodyRef = useRef(null)
  useEffect(() => {
    if (target?.noteId !== note.id) return
    bodyRef.current?.querySelectorAll('h1, h2, h3, h4, h5, h6')[target.headingIndex]?.scrollIntoView({ block: 'start' })
  }, [target, note.id])

  return (
    <div className="note-view">
      <article className="markdown-body" ref={bodyRef}>
        <Markdown text={note.content} notes={notes} onRun={onRun} onOpenInEditor={onOpenInEditor} onOpenNote={onOpenNote} />
      </article>
    </div>
  )
}
