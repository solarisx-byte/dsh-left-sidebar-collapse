import type { OpenSearch, ShortcutCommand, ShortcutContext, ShortcutResolver, Shortcuts } from '../dsh.ts'

export function redirectSearchShortcut(shortcuts: Shortcuts, openSearch: OpenSearch) {
  // DSH 0.2.2-rc.5 handles desktop bindings in Electron before DOM keydown.
  // Redirect the existing command so the host still owns bindings and dispatch.
  const commands = shortcuts.registry?.commands
  if (typeof commands?.get !== 'function') return () => {}
  let command: ShortcutCommand | undefined
  let originalResolve: ShortcutResolver | undefined

  function resolve({ modal, target }: ShortcutContext): ReturnType<ShortcutResolver> {
    if (modal !== null && modal !== 'sidebar' && modal !== 'left-sidebar-search') {
      return { status: 'blocked', reason: 'modal' }
    }
    return { status: 'handled', run: () => openSearch(target) }
  }

  function restore() {
    if (command?.resolve === resolve) command.resolve = originalResolve
  }

  function connect() {
    const current = commands!.get('session.search')
    if (current === command) return
    restore()
    command = current
    originalResolve = current?.resolve
    if (current) current.resolve = resolve
  }

  connect()
  const unsubscribe = shortcuts.catalog.subscribe(connect)
  return () => {
    unsubscribe()
    restore()
  }
}
