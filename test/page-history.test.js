import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPageHistory } from '../src/client/history/page-history.ts'

const session = id => ({ kind: 'session', id })
const panel = id => ({ kind: 'panel', id })

function fixture(initial = null) {
  let current = initial
  let changed
  const unavailable = new Set()
  const refused = new Set()
  function visit(page) {
    current = page
    changed()
  }
  const history = createPageHistory({
    readPage: () => current,
    canOpen: page => !unavailable.has(page.id),
    openPage(page) {
      if (refused.has(page.id)) throw new Error('navigation refused')
      visit(page)
    },
    subscribeToChanges(listener) {
      changed = listener
      return () => { changed = () => {} }
    },
  })
  return {
    history, visit, unavailable, refused, changed: () => changed(),
    current: () => current,
    disconnect: history.connect(),
  }
}

test('moves between conversations and panels and stops at both history boundaries', async () => {
  const a = session('a')
  const plugins = panel('plugins')
  const b = session('b')
  const f = fixture(a)
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: false, canGoForward: false })
  f.visit(plugins)
  await Promise.resolve()
  f.visit(b)
  await Promise.resolve()
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: true, canGoForward: false })

  f.history.back()
  assert.equal(f.current(), plugins)
  await Promise.resolve()
  f.history.back()
  assert.equal(f.current(), a)
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: false, canGoForward: true })
  f.history.forward()
  f.history.forward()
  assert.equal(f.current(), b)
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: true, canGoForward: false })
})

test('coalesces a single host navigation and discards forward history on a new visit', async () => {
  const a = session('a')
  const b = session('b')
  const tasks = panel('tasks')
  const f = fixture(a)
  f.visit(panel('transient'))
  f.visit(b)
  await Promise.resolve()

  f.history.back()
  assert.equal(f.current(), a)
  f.visit(tasks)
  await Promise.resolve()
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: true, canGoForward: false })
  f.history.forward()
  assert.equal(f.current(), tasks)
})

test('skips unavailable pages and skips a page that fails to open', async () => {
  const a = session('a')
  const b = session('b')
  const c = session('c')
  const d = session('d')
  const f = fixture(a)
  for (const page of [b, c, d]) {
    f.visit(page)
    await Promise.resolve()
  }
  f.unavailable.add('b')
  f.refused.add('c')
  f.changed()
  await Promise.resolve()

  f.history.back()
  assert.equal(f.current(), a)
  f.history.forward()
  assert.equal(f.current(), d)
  f.unavailable.add('a')
  f.changed()
  await Promise.resolve()
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: false, canGoForward: false })
})

test('does not record an empty startup page or continue observing after disposal', async () => {
  const f = fixture()
  f.visit(session('a'))
  await Promise.resolve()
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: false, canGoForward: false })
  f.visit(session('b'))
  f.disconnect()
  await Promise.resolve()
  assert.deepEqual(f.history.getSnapshot(), { canGoBack: false, canGoForward: false })
})
