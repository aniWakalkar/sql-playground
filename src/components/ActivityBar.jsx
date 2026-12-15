const VIEWS = [
  { id: 'explorer', title: 'Explorer', icon: 'files' },
  { id: 'notes', title: 'Notes & search', icon: 'book' },
]

// activeView is null while the Explorer or the notes are closed
export default function ActivityBar({ activeView, onToggleView, onOpenPractice, onOpenGuide }) {
  return (
    <nav className="activitybar">
      {VIEWS.map((v) => (
        <button
          key={v.id}
          className={`activity ${v.id === activeView ? 'active' : ''}`}
          title={v.title}
          onClick={() => onToggleView(v.id)}
        >
          <i className={`codicon codicon-${v.icon}`} />
        </button>
      ))}
      <button className={`activity ${activeView === 'practice' ? 'active' : ''}`} title="SQL practice" onClick={onOpenPractice}>
        <i className="codicon codicon-mortar-board" />
      </button>
      <button className={`activity ${activeView === 'guide' ? 'active' : ''}`} title="App guide" onClick={onOpenGuide}>
        <i className="codicon codicon-question" />
      </button>
    </nav>
  )
}
