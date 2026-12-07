import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listProjects } from '../src/client/workspaces/workspace-projects.ts'

test('lists every visible conversation under its project in latest-first order', () => {
  const workspaces = {
    items: [
      { workspaceId: 'second', title: 'Second', path: '/second', sessionIds: ['b-old', 'b-new', 'b-blank', 'b-child', 'hidden'] },
      { workspaceId: 'first', title: 'First', path: '/first', sessionIds: ['a-current', 'a-new'] },
      { workspaceId: 'empty', title: 'Empty', path: '/empty', sessionIds: ['missing'] },
    ],
    archivedSessionIds: ['hidden'],
  }
  const sessions = { byId: {
    'b-old': { id: 'b-old', title: 'Older session', updatedAt: 10 },
    'b-new': { id: 'b-new', title: ' Latest session ', updatedAt: 30 },
    'b-blank': { id: 'b-blank', blank: true, updatedAt: 100 },
    'b-child': { id: 'b-child', updatedAt: 120, origin: 'subagent' },
    hidden: { id: 'hidden', title: 'Archived session', updatedAt: 200 },
    'a-current': { id: 'a-current', updatedAt: 10, retainedBy: { mainView: 1 } },
    'a-new': { id: 'a-new', title: 'A newer conversation', updatedAt: 20 },
  } }
  assert.deepEqual(listProjects(workspaces, sessions, 'Untitled'), [
    {
      id: 'second', title: 'Second', path: '/second', active: false, defaultSessionId: 'b-new',
      conversations: [
        { id: 'b-new', title: 'Latest session', updatedAt: 30, selected: false },
        { id: 'b-old', title: 'Older session', updatedAt: 10, selected: false },
      ],
    },
    {
      id: 'first', title: 'First', path: '/first', active: false, defaultSessionId: 'a-current',
      conversations: [
        { id: 'a-new', title: 'A newer conversation', updatedAt: 20, selected: false },
        { id: 'a-current', title: 'Untitled', updatedAt: 10, selected: true },
      ],
    },
    { id: 'empty', title: 'Empty', path: '/empty', active: false, defaultSessionId: undefined, conversations: [] },
  ])
})

test('marks the project as current when it is open on a blank draft', () => {
  const workspaces = {
    items: [{ workspaceId: 'draft-project', title: 'Draft project', path: '/draft', sessionIds: ['draft'] }],
    archivedSessionIds: [],
  }
  const sessions = { byId: { draft: { id: 'draft', blank: true, retainedBy: { mainView: 1 } } } }
  const [project] = listProjects(workspaces, sessions, 'Untitled')
  assert.equal(project.active, true)
  assert.deepEqual(project.conversations, [])
})
