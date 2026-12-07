import { createElement as h, Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { IconDownloadOutlineRegular, Tooltip } from '@deepseek-ai/dsh-client-ui-primitives'
import { installCaptionHistory } from './history/caption-history.ts'
import { SearchDialog } from './search/search.ts'
import { redirectSearchShortcut } from './search/search-shortcut.ts'
import { rememberSidebarState } from './sidebar-preference.ts'
import { RAIL, sidebarMoreTrigger, moreMenuStyles, styles } from './styles.ts'
import { WorkspaceSwitcher } from './workspaces/workspace-switcher.ts'
import type { WorkspaceSwitcherProps } from './workspaces/workspace-switcher.ts'
import type { ClientContext, DesktopUpdates, OpenSession, SearchOrigin, Sessions, Shortcuts, Store, UpdatePresentation, WorkspaceList } from './dsh.ts'

const ID = 'dsh-left-sidebar-collapse'
const UPDATE_PHASES = new Set(['available', 'downloading', 'verifying', 'ready', 'installing'])

const en = {
  language: 'en', search: 'Search conversations', placeholder: 'Search conversations',
  recent: 'Recent conversations', results: 'Search results', close: 'Close search',
  today: 'Today', yesterday: 'Yesterday', untitled: 'Untitled conversation',
  noRecent: 'No recent conversations', noMatches: 'No matching conversations',
  searching: 'Searching conversation content…', searchError: 'Content search could not finish. Title matches are shown.',
  openError: 'This conversation is no longer available.', download: 'Download updates',
  updateError: 'Could not open the updater. Try again.',
  pageHistory: 'Page history', goBack: 'Go back', goForward: 'Go forward',
  projects: 'Projects', noProjects: 'No projects', projectsLoading: 'Loading projects…',
  projectOpenError: 'Could not switch to this project.',
}
const zh = {
  language: 'zh-CN', search: '搜索会话', placeholder: '搜索对话内容',
  recent: '近期对话', results: '搜索结果', close: '关闭搜索',
  today: '今天', yesterday: '昨天', untitled: '未命名会话',
  noRecent: '暂无近期对话', noMatches: '未找到匹配的对话',
  searching: '正在搜索对话内容…', searchError: '暂时无法搜索正文，已显示标题匹配结果。',
  openError: '该会话目前无法打开。', download: '下载更新',
  updateError: '暂时无法打开更新窗口，请重试。',
  pageHistory: '页面历史', goBack: '后退', goForward: '前进',
  projects: '项目', noProjects: '暂无项目', projectsLoading: '正在加载项目…',
  projectOpenError: '无法切换到该项目。',
} satisfies typeof en

export type Translate = (key: keyof typeof en) => string

interface SidebarOverlayProps {
  t: Translate
  sessions: Sessions
  workspaces: { list: Store<WorkspaceList> }
  openSession: OpenSession
  nativeLabel: () => string
  shortcuts: Shortcuts
  toggleSidebar: () => void
}

function SidebarOverlay({ t, sessions, workspaces, openSession, nativeLabel, shortcuts, toggleSidebar }: SidebarOverlayProps) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [moreMenuAnchor, setMoreMenuAnchor] = useState<string | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const returnFocus = useRef<SearchOrigin>(null)
  const style = useRef<HTMLStyleElement>(null)

  useLayoutEffect(() => {
    const frame = style.current?.closest('[data-shell-overlay]')?.parentElement
    if (frame) return rememberSidebarState(frame, toggleSidebar)
  }, [toggleSidebar])

  useLayoutEffect(() => {
    function openSearch(origin: SearchOrigin) {
      if (dialog.current?.open) {
        input.current?.focus({ preventScroll: true })
        return
      }
      returnFocus.current = origin
      setSearchOpen(true)
    }

    const onClick = (event: MouseEvent) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null
      if (!button) return
      if (button.matches(sidebarMoreTrigger) && button.closest(RAIL)) {
        // The native menu is portaled to body. Its inline anchor name links
        // the popup to this trigger without selecting other open menus.
        const wrapper = button.closest<HTMLElement>('[style*="anchor-name:"]')
        const anchor = wrapper?.style.getPropertyValue('anchor-name')
        if (/^--dsh-menu-trigger-[a-z0-9_-]+$/i.test(anchor ?? '')) setMoreMenuAnchor(anchor!)
      }
      if (button.getAttribute('aria-label') !== nativeLabel()) return
      if (!button.closest('[data-slot="sidebar"] [data-slot="sidebar.workspaces"]')) return
      event.preventDefault()
      event.stopPropagation()
      openSearch(button)
    }
    const disposeShortcut = redirectSearchShortcut(shortcuts, openSearch)
    document.addEventListener('click', onClick, true)
    return () => {
      disposeShortcut()
      document.removeEventListener('click', onClick, true)
    }
  }, [nativeLabel, shortcuts])

  useLayoutEffect(() => {
    const element = dialog.current
    if (!searchOpen || !element) return
    element.showModal()
    input.current?.focus({ preventScroll: true })
    return () => {
      if (element.open) element.close()
    }
  }, [searchOpen])

  return h(Fragment, null,
    h('style', { ref: style, className: 'dslsc-style' }, styles),
    moreMenuAnchor && h('style', null, moreMenuStyles(moreMenuAnchor)),
    searchOpen && h(SearchDialog, {
      t, sessions, workspaces, openSession, dialogRef: dialog, inputRef: input,
      onClose: () => {
        const origin = returnFocus.current
        returnFocus.current = null
        setSearchOpen(false)
        if (origin?.isConnected && !origin.closest('[inert]')) origin.focus?.({ preventScroll: true })
      },
    }),
  )
}

interface UpdateProps {
  updates: DesktopUpdates
  t: Translate
}

function UpdateButton({ updates, t }: UpdateProps) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const label = t('download')

  async function openUpdates() {
    setBusy(true)
    setFailed(false)
    try {
      await updates.open()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return h(Fragment, null,
    h(Tooltip, { label: failed ? t('updateError') : label, side: 'right', portal: true },
      h('button', {
        type: 'button', className: 'dslsc-icon-button dslsc-update', 'aria-label': label,
        disabled: busy, onClick: openUpdates,
      }, h(IconDownloadOutlineRegular, { size: 18, 'aria-hidden': true })),
    ),
    failed && h('span', { className: 'dslsc-sr-only', role: 'status' }, t('updateError')),
  )
}

function DesktopUpdate({ updates, wide, t }: UpdateProps & { wide: boolean }) {
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    let active = true
    let received = false
    const refresh = (presentation: UpdatePresentation) => {
      setAvailable(UPDATE_PHASES.has(presentation?.phase) && !presentation.configurationError)
    }
    const unsubscribe = updates.subscribe(presentation => {
      if (!active) return
      received = true
      refresh(presentation)
    })
    // A live event supersedes an initial snapshot that is still in flight.
    updates.status().then(presentation => {
      if (active && !received) refresh(presentation)
    }, () => {})
    return () => {
      active = false
      unsubscribe()
    }
  }, [updates])
  return !wide && available ? h(UpdateButton, { updates, t }) : null
}

function Footer({ wide, t, projectSwitcher }: {
  wide: boolean
  t: Translate
  projectSwitcher: Omit<WorkspaceSwitcherProps, 't'> | null
}) {
  const desktop = globalThis.dshDesktop
  const updates = desktop?.protocolVersion === 1 ? desktop.updates : undefined
  const hasUpdater = typeof updates?.open === 'function' && typeof updates.status === 'function'
    && typeof updates.subscribe === 'function'

  return h(Fragment, null,
    !wide && projectSwitcher && h(WorkspaceSwitcher, { t, ...projectSwitcher }),
    hasUpdater && h(DesktopUpdate, { updates, wide, t }),
  )
}

export const name = ID
export const inject = ['slots', 'layout', 'locale', 'sessions', 'workspaces', 'uiWorkspace', 'shortcuts']

function observe<Snapshot>(store: Store<Snapshot>): Store<Snapshot> {
  return { subscribe: store.subscribe.bind(store), getSnapshot: store.getSnapshot.bind(store) }
}

export function apply(ctx: ClientContext) {
  const nativeLabel = () => ctx.locale.bind('workspace')('search.sessions.aria')
  const toggleSidebar = () => ctx.layout.toggleSidebar()
  const sessions: Sessions = {
    list: observe(ctx.sessions.list),
    search: (query, signal) => ctx.sessions.search(query, signal),
  }
  const workspaces = { list: observe(ctx.workspaces.list) }
  const projectSwitcher: Omit<WorkspaceSwitcherProps, 't'> | null = document.documentElement.hasAttribute('data-windows-titlebar') ? {
    workspaces: workspaces.list,
    sessions: sessions.list,
    openProject: id => ctx.uiWorkspace.openWorkspace(id),
    openSession: id => ctx.uiWorkspace.openSession(id),
  } : null
  ctx.effect(() => ctx.locale.register(ID, { zh, en }), ID + ': language')
  installCaptionHistory(ctx, ID)
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: ID, locale: ID,
    inject: () => ({
      sessions, workspaces, nativeLabel, shortcuts: ctx.shortcuts, toggleSidebar,
      openSession: id => ctx.uiWorkspace.openSession(id),
    }),
  }, SidebarOverlay))
  ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action', id: ID, locale: ID, order: 999,
    inject: () => ({ projectSwitcher }),
  }, Footer))
}
