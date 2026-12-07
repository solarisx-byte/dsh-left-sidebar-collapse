import type { Dispose, Listener, SubagentAddress } from '../dsh.ts'

const MAX_PAGES = 100

type Page = { kind: 'panel'; id: string } | { kind: 'session'; id: string; address?: SubagentAddress }

interface PageHistoryOptions {
  readPage(): Page | null
  canOpen(page: Page): boolean | undefined
  openPage(page: Page): void
  subscribeToChanges(listener: Listener): Dispose
}

function samePage(first: Page | null, second: Page | null) {
  return first === second || (first && second && first.kind === second.kind && first.id === second.id)
}

export function createPageHistory({ readPage, canOpen, openPage, subscribeToChanges }: PageHistoryOptions) {
  const pages: (Page | null)[] = []
  const listeners = new Set<Listener>()
  let cursor = -1
  let snapshot = { canGoBack: false, canGoForward: false }

  function nextPosition(direction: -1 | 1) {
    for (let index = cursor + direction; index >= 0 && index < pages.length; index += direction) {
      if (pages[index] && canOpen(pages[index]!)) return index
    }
    return -1
  }

  function publish() {
    const canGoBack = nextPosition(-1) !== -1
    const canGoForward = nextPosition(1) !== -1
    if (canGoBack === snapshot.canGoBack && canGoForward === snapshot.canGoForward) return
    snapshot = { canGoBack, canGoForward }
    for (const listener of listeners) listener()
  }

  function record() {
    const page = readPage()
    if (cursor === -1 ? page !== null : !samePage(page, pages[cursor])) {
      pages.splice(cursor + 1, pages.length, page)
      if (pages.length > MAX_PAGES) pages.shift()
      cursor = pages.length - 1
    }
    publish()
  }

  function move(direction: -1 | 1) {
    record()
    for (let position = nextPosition(direction); position !== -1; position = nextPosition(direction)) {
      try {
        // nextPosition only returns a position for a page that can be opened.
        openPage(pages[position]!)
      } catch {
        // A target can disappear after the state check and before navigation.
        pages.splice(position, 1)
        if (position < cursor) cursor--
        continue
      }
      cursor = position
      break
    }
    publish()
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: Listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    connect() {
      let active = true
      let queued = false
      const dispose = subscribeToChanges(() => {
        if (queued) return
        queued = true
        // DSH can update the active panel and retained Session in one action.
        queueMicrotask(() => {
          queued = false
          if (active) record()
        })
      })
      record()
      return () => {
        active = false
        dispose()
      }
    },
    back: () => move(-1),
    forward: () => move(1),
  }
}
