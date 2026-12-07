import type { SearchMatch, SessionList } from '../dsh.ts'

const SEARCH_RESULT_LIMIT = 50

export interface SearchRow {
  id: string
  title: string
  updatedAt: number
  snippet?: string
}

export function searchRows(
  sessions: SessionList,
  archivedIds: readonly string[],
  query: string,
  matches: readonly SearchMatch[],
  untitled: string,
): SearchRow[] {
  const archived = new Set(archivedIds)
  const visible = new Map<string, SearchRow>()
  for (const id of sessions.ids) {
    const row = sessions.byId[id]
    if (!row || row.blank || row.origin === 'subagent' || archived.has(id)) continue
    visible.set(id, { id, title: row.title?.trim() || untitled, updatedAt: row.updatedAt })
  }
  const term = query.toLocaleLowerCase()
  const local = [...visible.values()].filter(row => row.title.toLocaleLowerCase().includes(term))
  local.sort((a, b) => b.updatedAt - a.updatedAt)
  if (!term) return local

  const snippets = new Map<string, SearchMatch['snippet']>()
  for (const { sessionId, snippet } of matches) {
    if (!snippets.has(sessionId)) snippets.set(sessionId, snippet)
  }
  const rows = new Map(local.map(row => [row.id, row]))
  for (const id of snippets.keys()) {
    if (!rows.has(id) && visible.has(id)) rows.set(id, visible.get(id)!)
  }
  return [...rows.values()].slice(0, SEARCH_RESULT_LIMIT).map(row => ({ ...row, snippet: snippets.get(row.id) }))
}
