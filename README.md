# SQL Playground

A simple, VS Code-style SQL tool for learning, built with React.
It runs **real PostgreSQL** in the browser (via [PGlite](https://pglite.dev)), so there's no database server to install.

## Live demo

[https://aniwakalkar.github.io/sql-playground/](https://aniwakalkar.github.io/sql-playground/)

## Start it

Double-click **`start.bat`**, or in a terminal:

```bash
cd sql-playground
npm install      # first time only
npm run dev      # opens http://localhost:7341 in your browser
```

## What's inside

- **Explorer (left):** databases with their tables and columns, and query files
- **Notes (book icon):** click the book icon on the far left to show the notes
- **Practice (graduation cap icon):** a theory round (multiple choice) and a practical round (write queries), each with 5 levels of 20 questions
- **Search (magnifier icon at the top right, or the box above the notes list):** type a topic, e.g. `joins`, to see every related section from all the notes
- **Editor (middle):** Monaco, the editor from VS Code. Run with ▶, `F5`, `Ctrl+Enter`, or select text and press `Enter`
- **Output (right):** result tables, messages and errors

The `company` database, `practice.sql` and the notes come from the `content/` folder.
Shortcuts and tips are in the **APP-GUIDE.md** note inside the app.

## Code map

| File | Purpose |
|------|---------|
| `src/App.jsx` | Layout, state, running queries, keyboard shortcuts |
| `src/components/` | Explorer, EditorArea, OutputPane, NoteView, StatusBar, … |
| `src/db.js` | Opens/creates/resets PostgreSQL databases (stored in IndexedDB) |
| `src/runner.js` | Runs a script statement by statement; handles `USE`, `SHOW TABLES`, `\dt`, … |
| `src/sqlSplit.js` | Splits a script into statements (quotes, comments, `$$`) |
| `src/schema.js` | Reads tables, columns and keys for the Explorer and autocomplete |
| `src/sqlLanguage.js` | Monaco setup: autocomplete, snippets, Format SQL |
| `src/defaults.js` | Default databases, query file and notes (from `content/`) |
| `content/` | `company.sql` (tables + data), `practice.sql`, the notes, and the practice questions |
| `src/practice/` | The Practice screen and the answer checker |
