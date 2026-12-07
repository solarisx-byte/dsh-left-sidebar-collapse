import assert from 'node:assert/strict'
import { test } from 'node:test'
import { searchRows } from '../src/client/search/search-results.ts'

function fixture(rows, missingIds = []) {
  return {
    ids: [...rows.map(row => row.id), ...missingIds],
    byId: Object.fromEntries(rows.map(row => [row.id, row])),
  }
}

test('recent results list all visible conversations in descending update order', () => {
  const sessions = fixture([
    { id: 'old', title: ' An older session ', updatedAt: 10 },
    { id: 'new', title: '  ', updatedAt: 40 },
    { id: 'archived', updatedAt: 30 },
    { id: 'draft', blank: true, updatedAt: 50 },
    { id: 'child', origin: 'subagent', updatedAt: 20 },
  ], ['missing'])

  const rows = searchRows(sessions, ['archived'], '', [], 'Untitled')
  assert.deepEqual(rows, [
    { id: 'new', title: 'Untitled', updatedAt: 40 },
    { id: 'old', title: 'An older session', updatedAt: 10 },
  ])
})

test('merges title and body matches with one snippet per visible session', () => {
  const sessions = fixture([
    { id: 'title', title: 'Opening a folder', updatedAt: 10 },
    { id: 'body', title: 'Workspace commands', updatedAt: 20 },
    { id: 'archived', title: 'folder', updatedAt: 30 },
  ])
  const matches = [
    { sessionId: 'body', snippet: 'first body match' },
    { sessionId: 'title', snippet: 'title and body match' },
    { sessionId: 'body', snippet: 'another match' },
    { sessionId: 'archived', snippet: 'archived match' },
    { sessionId: 'missing', snippet: 'removed match' },
  ]

  const rows = searchRows(sessions, ['archived'], 'FOLDER', matches, 'Untitled')
  assert.deepEqual(rows.map(({ id, snippet }) => [id, snippet]), [
    ['title', 'title and body match'],
    ['body', 'first body match'],
  ])
})

test('limits search results while keeping earlier conversations in the recent list', () => {
  const sessions = fixture(Array.from({ length: 61 }, (_, id) => ({
    id: String(id), title: 'Example', updatedAt: id,
  })))
  const filtered = searchRows(sessions, [], 'example', [], 'Untitled')
  assert.equal(filtered.length, 50)
  assert.equal(filtered.at(-1).id, '11')
  assert.equal(searchRows(sessions, [], '', [], 'Untitled').at(-1).id, '0')
})
