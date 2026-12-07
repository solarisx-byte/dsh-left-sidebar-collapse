const KEY = 'dsh-left-sidebar-collapse.sidebar-state.v1'

export function rememberSidebarState(frame: Element, toggleSidebar: () => void) {
  let storage
  let saved
  try {
    storage = window.localStorage
    saved = storage.getItem(KEY)
  } catch {
    return
  }

  const read = () => frame.hasAttribute('data-sidebar-collapsed') ? 'collapsed' : 'expanded'
  let previous: ReturnType<typeof read> | undefined
  const observer = new MutationObserver(() => {
    const current = read()
    if (current === previous) return
    previous = current
    try {
      storage.setItem(KEY, current)
    } catch {
      // Storage can be unavailable in a restricted browser session.
    }
  })

  // Let the host finish its first viewport measurement before restoring.
  const restore = window.requestAnimationFrame(() => {
    const initial = read()
    previous = saved === 'collapsed' || saved === 'expanded' ? saved : initial
    observer.observe(frame, { attributes: true, attributeFilter: ['data-sidebar-collapsed'] })
    if (previous !== initial) toggleSidebar()
  })
  return () => {
    window.cancelAnimationFrame(restore)
    observer.disconnect()
  }
}
