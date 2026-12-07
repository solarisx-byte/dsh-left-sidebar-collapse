import assert from 'node:assert/strict'
import { test } from 'node:test'
import { redirectSearchShortcut } from '../src/client/search/search-shortcut.ts'

function fixture() {
  const commands = new Map()
  const opened = []
  let notify
  const shortcuts = {
    registry: { commands },
    catalog: { subscribe(listener) {
      notify = listener
      return () => { notify = undefined }
    } },
  }
  return { shortcuts, commands, opened, notify: () => notify?.(), openSearch: target => opened.push(target) }
}

test('routes the existing search command and restores it on disposal', () => {
  const f = fixture()
  const resolve = () => ({ status: 'pass' })
  const search = { resolve }
  const settings = { resolve }
  f.commands.set('session.search', search)
  f.commands.set('app.settings', settings)

  const dispose = redirectSearchShortcut(f.shortcuts, f.openSearch)
  const target = {}
  search.resolve({ modal: null, target }).run()
  assert.deepEqual(f.opened, [target])
  assert.equal(settings.resolve, resolve)
  assert.equal(search.resolve({ modal: 'settings' }).status, 'blocked')

  dispose()
  assert.equal(search.resolve, resolve)
})

test('follows a late registration and replacement of the search command', () => {
  const f = fixture()
  const resolve = () => ({ status: 'pass' })
  const first = { resolve }
  const second = { resolve }
  const dispose = redirectSearchShortcut(f.shortcuts, f.openSearch)

  f.commands.set('session.search', first)
  f.notify()
  first.resolve({ modal: 'sidebar', target: 'sidebar' }).run()

  f.commands.set('session.search', second)
  f.notify()
  assert.equal(first.resolve, resolve)
  second.resolve({ modal: 'left-sidebar-search', target: 'dialog' }).run()
  assert.deepEqual(f.opened, ['sidebar', 'dialog'])

  dispose()
  assert.equal(second.resolve, resolve)
})
