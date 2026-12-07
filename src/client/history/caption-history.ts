import { createElement as h, useSyncExternalStore } from 'react'
import {
  IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { createPageHistory } from './page-history.ts'
import type { ClientContext, Session } from '../dsh.ts'
import type { Translate } from '../index.ts'

export function installCaptionHistory(ctx: ClientContext, locale: string) {
  if (!globalThis.document?.documentElement?.hasAttribute('data-windows-titlebar')) return

  let currentSessionId: string | undefined
  const layout = ctx.layout
  const sessions = ctx.sessions
  const workspace = ctx.workspaces
  const hasMainView = (row: Session | undefined) => Boolean(row?.retainedBy?.mainView)
  const history = createPageHistory({
    readPage() {
      const { activePanelId } = layout.panelInfo.getSnapshot()
      if (activePanelId !== null) return { kind: 'panel', id: activePanelId }

      const { byId } = sessions.list.getSnapshot()
      const selected = hasMainView(byId[currentSessionId!])
        ? byId[currentSessionId!]
        : Object.values(byId).find(hasMainView)
      currentSessionId = selected?.id
      if (!selected) return null
      const address = selected.origin === 'subagent' ? sessions.subagentAddress(selected.id) : undefined
      return { kind: 'session', id: selected.id, address }
    },
    canOpen(page) {
      if (page.kind === 'panel') {
        return ctx.slots.entries('main').some(entry => entry.options.key === page.id)
      }
      const { byId } = sessions.list.getSnapshot()
      const archived = workspace.list.getSnapshot().archivedSessionIds
      return !archived.includes(page.id) && (Boolean(byId[page.id]) ||
        (page.address && Boolean(byId[page.address.parentSessionId]) && !archived.includes(page.address.parentSessionId)))
    },
    openPage(page) {
      if (page.kind === 'panel') layout.selectPanel(page.id)
      else ctx.uiWorkspace.openSession(page.address ?? page.id)
    },
    subscribeToChanges(listener) {
      const disposers = [
        layout.panelInfo.subscribe(listener),
        sessions.list.subscribe(listener),
        workspace.list.subscribe(listener),
        ctx.slots.subscribe('main', listener),
      ]
      return () => { for (const dispose of disposers) dispose() }
    },
  })

  ctx.effect(history.connect, locale + ': page history')
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay', id: locale + '/caption-history', locale,
    inject: () => ({ history }),
  }, CaptionHistory))
}

function CaptionHistory({ t, history }: { t: Translate; history: ReturnType<typeof createPageHistory> }) {
  const { canGoBack, canGoForward } = useSyncExternalStore(history.subscribe, history.getSnapshot)
  const back = t('goBack')
  const forward = t('goForward')
  return h('nav', { className: 'dslsc-caption-history', 'aria-label': t('pageHistory') },
    h('button', {
      type: 'button', 'aria-label': back, title: back, disabled: !canGoBack, onClick: history.back,
    }, h(IconChevronLeftOutlineRegular, { size: 16, 'aria-hidden': true })),
    h('button', {
      type: 'button', 'aria-label': forward, title: forward, disabled: !canGoForward, onClick: history.forward,
    }, h(IconChevronRightOutlineRegular, { size: 16, 'aria-hidden': true })),
  )
}
