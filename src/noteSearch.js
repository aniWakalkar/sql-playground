// Search over the notes. Each note is split into sections at its headings, and a search returns
// whole sections about the topic plus short excerpts from sections that only mention it.

const STOP_WORDS = new Set(
  ('a an the is are was be of in on to for and or vs versus with from as at it its this that what which how why when do does can i you we me my ' +
    'difference differences different between explain define meaning sql about tell show give please ' +
    'kya hai hain ka ke ki ko se mein main kaise kab kyu kyun aur batao bata samjhao mujhe muze').split(' '),
)

function stem(word) {
  if (word.length < 4 || /(ss|us|is)$/.test(word)) return word
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (/(ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2)
  return word.endsWith('s') ? word.slice(0, -1) : word
}

const WORD = /[\p{L}\p{N}_]+/gu
const wordsOf = (text) => text.toLowerCase().match(WORD) ?? []
const stemsOf = (text) => wordsOf(text.replace(/<\/?(details|summary|p|img|kbd|br)\b[^>]*>/gi, ' ')).map(stem)

const cleanTitle = (text) => text.replace(/\*\*|`/g, '').replace(/^Q?\d+(\.\d+)*\.?\s+/, '').trim()
const FENCE = /^\s*(```|~~~)/

// Paragraph, list, table, code block or <details> answer: the pieces an excerpt is made of
function splitBlocks(lines) {
  const blocks = []
  let current = []
  let fenced = false
  let details = 0
  const flush = () => {
    const text = current.join('\n')
    if (text.trim() && !/^\s*-{3,}\s*$/.test(text)) blocks.push(text)
    current = []
  }
  for (const line of lines) {
    const isFence = FENCE.test(line)
    // a code block or table directly below a paragraph is a piece of its own
    if (!fenced && !details && current.length) {
      const startsTable = line.startsWith('|') && !current.at(-1).startsWith('|')
      if (/^(```|~~~)/.test(line) || startsTable) flush()
    }
    if (!fenced && !details && !line.trim()) {
      flush()
      continue
    }
    current.push(line)
    if (isFence) {
      fenced = !fenced
      if (!fenced && !details && FENCE.test(current[0])) flush()
    } else if (!fenced) {
      details += (line.match(/<details/g)?.length ?? 0) - (line.match(/<\/details>/g)?.length ?? 0)
    }
  }
  flush()
  return blocks
}

function parseNote(note) {
  const sections = []
  const stack = []
  let section = null
  let fenced = false
  let headingIndex = -1
  for (const line of note.content.split(/\r?\n/)) {
    if (FENCE.test(line)) fenced = !fenced
    const heading = !fenced && line.match(/^(#{1,6})\s+(.+)$/)
    // a line like **Level 3 – JOINs** works as a small heading
    const bold = !fenced && !heading && line.match(/^\*\*([A-Z0-9][^*]*[^*:])\*\*\s*$/)
    if (heading || bold) {
      if (heading) headingIndex++
      const level = heading ? heading[1].length : 7
      while (stack.length && stack.at(-1).level >= level) stack.pop()
      section = { note, level, headingIndex, heading: line, title: cleanTitle((heading ?? bold).at(-1)), parents: [...stack], lines: [] }
      section.isDocTitle = !sections.length
      sections.push(section)
      stack.push(section)
    } else if (section) {
      section.lines.push(line)
    }
  }
  for (const s of sections) {
    s.blocks = splitBlocks(s.lines)
    s.titleStems = stemsOf(s.title)
  }
  return sections
}

export function buildIndex(notes) {
  const sections = notes.flatMap(parseNote)
  const vocabulary = new Set(sections.flatMap((s) => [...s.titleStems, ...s.blocks.flatMap(stemsOf)]))
  return { sections, vocabulary }
}

// Same word with two neighbouring letters swapped: "jion" and "join"
function swapped(a, b) {
  const i = [...a].findIndex((c, k) => c !== b[k])
  return i >= 0 && a.slice(0, i) + (a[i + 1] ?? '') + a[i] + a.slice(i + 2) === b
}

// True when the words differ by one wrong, missing or extra letter
function oneLetterApart(a, b) {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const x = a.slice(i)
  const y = b.slice(i)
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1)
}

// The words in the notes that a search word stands for: itself, else words starting with it, else a typo fix
function resolve(term, vocabulary) {
  if (vocabulary.has(term)) return new Set([term])
  const all = [...vocabulary]
  const longer = term.length >= 2 ? all.filter((w) => w.startsWith(term)) : []
  if (longer.length) return new Set(longer)
  if (term.length < 4) return new Set()
  const swaps = all.filter((w) => swapped(term, w))
  return new Set(swaps.length ? swaps : all.filter((w) => w[0] === term[0] && oneLetterApart(term, w)))
}

// Keep only the matching rows of a table, items of a list, or queries of a code block
function trimBlock(block, matches) {
  const lines = block.split('\n')
  if (lines[0].startsWith('|') && lines.length > 2) {
    const rows = lines.slice(2).filter(matches)
    return rows.length && !matches(lines[0]) ? [...lines.slice(0, 2), ...rows].join('\n') : block
  }
  if (/^(```|~~~)/.test(lines[0])) {
    const parts = lines.slice(1, -1).join('\n').split(/\n\s*\n/).filter(matches)
    return parts.length ? [lines[0], parts.join('\n\n'), lines.at(-1)].join('\n') : block
  }
  const isItem = (line) => /^([-*]|\d+\.)\s/.test(line)
  const first = lines.findIndex(isItem)
  if (first >= 0 && !block.includes('<details')) {
    const items = []
    for (const line of lines.slice(first)) {
      if (isItem(line)) items.push(line)
      else items[items.length - 1] += `\n${line}`
    }
    const kept = items.filter(matches)
    if (!kept.length) return block
    // numbered items become paragraphs, because a list would renumber them (5, 10 -> 5, 6)
    const text = kept.map((item) => item.replace(/^(\d+)\.\s/, '\n$1\\. '))
    return [...lines.slice(0, first), '', ...text].join('\n')
  }
  return block
}

function excerpt(section, matches) {
  const out = []
  section.blocks.forEach((block, i) => {
    if (!matches(block)) return
    // code or a table makes little sense without the line that introduces it
    const before = section.blocks[i - 1]
    if (/^(```|~~~|\|)/.test(block) && before && !/^(```|~~~|\||\s*<)/.test(before) && before.length < 400 && !matches(before)) out.push(before)
    out.push(trimBlock(block, matches))
  })
  return out.join('\n\n')
}

const toResult = (section, markdown, score) => ({
  id: `${section.note.id}-${section.headingIndex}-${section.title}`,
  note: section.note,
  title: section.title,
  path: section.parents.filter((p) => !p.isDocTitle).map((p) => p.title),
  headingIndex: section.headingIndex,
  markdown,
  score,
})

function find(sections, groups, needAll) {
  const topics = []
  const mentions = []
  const covered = new Set()
  const enough = (hits) => (needAll ? hits === groups.length : hits > 0)
  const countHits = (stems) => groups.filter((g) => stems.some((s) => g.has(s))).length

  sections.forEach((section, i) => {
    if (covered.has(section) || !section.blocks.length) return
    const titleHits = countHits(section.titleStems)
    if (titleHits && enough(titleHits)) {
      // about this topic: the whole section with its sub-sections (but not the whole document)
      const parts = [...section.blocks]
      for (let j = i + 1; !section.isDocTitle && sections[j]?.parents.includes(section); j++) {
        covered.add(sections[j])
        parts.push(sections[j].heading, ...sections[j].blocks)
      }
      const known = section.titleStems.filter((s) => !STOP_WORDS.has(s) && !/^\d+$/.test(s))
      const share = known.filter((s) => groups.some((g) => g.has(s))).length / (known.length || 1)
      topics.push(toResult(section, parts.join('\n\n'), titleHits * 2 + share + (section.level < 7 ? 0.5 : 0)))
      return
    }
    // only mentioned: words missing from the title must be together in one block
    const matches = (text) => {
      const stems = stemsOf(text)
      return countHits(stems) > 0 && enough(countHits([...stems, ...section.titleStems]))
    }
    const count = section.blocks.filter(matches).length
    if (count) mentions.push(toResult(section, excerpt(section, matches), titleHits * 2 + Math.min(count, 5) / 5))
  })
  const byScore = (a, b) => b.score - a.score
  return { topics: topics.sort(byScore), mentions: mentions.sort(byScore) }
}

export function searchNotes({ sections, vocabulary }, query) {
  const all = wordsOf(query.replace(/\b(types?|kinds?) of\b/gi, ' '))
  const useful = all.filter((w) => !STOP_WORDS.has(w))
  const terms = [...new Set((useful.length ? useful : all).map(stem))]
  const groups = terms.map((t) => resolve(t, vocabulary))
  const known = groups.filter((g) => g.size)
  const words = new Set(known.flatMap((g) => [...g]))
  const empty = { topics: [], mentions: [], words, partial: false }
  if (!known.length) return empty

  if (known.length === groups.length) {
    const exact = find(sections, groups, true)
    if (exact.topics.length || exact.mentions.length) return { ...empty, ...exact }
  }
  return { ...empty, ...find(sections, known, false), partial: groups.length > 1 }
}

// rehype plugin: wraps the found words in <mark> (code blocks keep their own colours)
export function rehypeHighlight(words) {
  const visit = (node) => {
    if (!node.children || node.tagName === 'pre') return
    node.children = node.children.flatMap((child) => {
      if (child.type !== 'text') {
        visit(child)
        return [child]
      }
      return child.value.split(/([\p{L}\p{N}_]+)/u).filter(Boolean).map((part) =>
        words.has(stem(part.toLowerCase()))
          ? { type: 'element', tagName: 'mark', properties: {}, children: [{ type: 'text', value: part }] }
          : { type: 'text', value: part },
      )
    })
  }
  return visit
}
