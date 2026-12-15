// Everything the app starts with lives in the content/ folder
import companySql from '../content/company.sql?raw'
import practiceSql from '../content/practice.sql?raw'
import databaseBasics from '../content/notes/DATABASE-BASICS.md?raw'
import interviewQuestions from '../content/notes/INTERVIEW-QUESTIONS.md?raw'
import sqlCommands from '../content/notes/SQL-COMMANDS.md?raw'
import appGuide from './notes/APP-GUIDE.md?raw'

// Database name -> SQL script that creates its tables and data
export const DEFAULT_DATABASES = {
  company: companySql,
}

export const DEFAULT_QUERY_FILE = { name: 'practice.sql', content: practiceSql }

// Images used by the notes, e.g. ![…](images/db-relationship.svg) -> bundled URL
const imageUrls = import.meta.glob('../content/notes/images/*', { eager: true, query: '?url', import: 'default' })
export const NOTE_IMAGES = Object.fromEntries(
  Object.entries(imageUrls).map(([path, url]) => [path.replace('../content/notes/', ''), url]),
)

// The app guide has its own icon, so it is not in the list of notes
export const APP_GUIDE_ID = 'app-guide'

export const NOTES = [
  { id: APP_GUIDE_ID, name: 'APP-GUIDE.md', content: appGuide },
  { id: 'database-basics', name: 'DATABASE-BASICS.md', content: databaseBasics },
  { id: 'interview', name: 'INTERVIEW-QUESTIONS.md', content: interviewQuestions },
  { id: 'commands', name: 'SQL-COMMANDS.md', content: sqlCommands },
]
