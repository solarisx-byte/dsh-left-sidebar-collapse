import type { ComponentType } from 'react'
import type { Translate } from './index.ts'

// The client services and slots used by this plugin in DSH 0.2.2-rc.5.
export type Listener = () => void
export type Dispose = () => void

export interface Store<Snapshot> {
  subscribe(listener: Listener): Dispose
  getSnapshot(): Snapshot
}

export interface Session {
  id: string
  title?: string | null
  updatedAt: number
  blank?: boolean
  origin?: string
  retainedBy?: { mainView?: number }
}

export interface SessionList {
  ids: readonly string[]
  byId: Readonly<Record<string, Session | undefined>>
}

export interface SubagentAddress {
  parentSessionId: string
}

export interface SearchMatch {
  sessionId: string
  snippet?: string
}

export interface Sessions {
  list: Store<SessionList>
  search(query: string, signal: AbortSignal): Promise<
    { ok: true; value: { items: readonly SearchMatch[] } } | { ok: false }
  >
}

export interface WorkspaceList {
  phase?: string
  archivedSessionIds: readonly string[]
  items: readonly {
    workspaceId: string
    title: string
    path: string
    sessionIds: readonly string[]
  }[]
}

export type OpenSession = (id: string) => void
export type OpenProject = (id: string) => Promise<unknown>

export type SearchOrigin = (Element & Partial<Pick<HTMLElement, 'focus'>>) | null
export type OpenSearch = (origin: SearchOrigin) => void

export interface ShortcutContext {
  modal: string | null
  target: SearchOrigin
}

export type ShortcutResolver = (context: ShortcutContext) => {
  status: string
  reason?: string
  run?: () => void
}

export interface ShortcutCommand {
  resolve?: ShortcutResolver
}

export interface Shortcuts {
  registry?: { commands?: ReadonlyMap<string, ShortcutCommand> }
  catalog: Pick<Store<unknown>, 'subscribe'>
}

export interface UpdatePresentation {
  phase: string
  configurationError?: unknown
}

export interface DesktopUpdates {
  open(): Promise<unknown>
  status(): Promise<UpdatePresentation>
  subscribe(listener: (presentation: UpdatePresentation) => void): Dispose
}

declare global {
  var dshDesktop: { protocolVersion: number; updates?: DesktopUpdates } | undefined
}

interface SlotProps {
  'shell.overlay': { t: Translate }
  'sidebar.footer.action': { t: Translate; wide: boolean }
}

type SlotName = keyof SlotProps

export interface ClientContext {
  sessions: Sessions & { subagentAddress(id: string): SubagentAddress | undefined }
  workspaces: { list: Store<WorkspaceList> }
  uiWorkspace: {
    openSession(target: string | SubagentAddress): void
    openWorkspace: OpenProject
  }
  shortcuts: Shortcuts
  layout: {
    toggleSidebar(): void
    selectPanel(id: string): void
    panelInfo: Store<{ activePanelId: string | null }>
  }
  locale: {
    bind(namespace: string): (key: string) => string
    register(namespace: string, messages: Record<string, Record<string, string>>): Dispose
  }
  effect(setup: () => Dispose, label: string): void
  slots: {
    entries(name: 'main'): readonly { options: { key?: string } }[]
    subscribe(name: 'main', listener: Listener): Dispose
    inject(name: SlotName, setup: () => Dispose): void
    register<Name extends SlotName, Props>(options: {
      name: Name
      id: string
      locale: string
      order?: number
      inject: () => Props
    }, component: ComponentType<Props & SlotProps[Name]>): Dispose
  }
}
