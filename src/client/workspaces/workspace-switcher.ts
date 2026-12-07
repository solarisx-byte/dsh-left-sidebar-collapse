import {
  createElement as h, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react'
import { FishLogo, IconFolderOpenRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { listProjects } from './workspace-projects.ts'
import type { FocusEvent, MouseEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type { OpenProject, OpenSession, SessionList, Store, WorkspaceList } from '../dsh.ts'
import type { Translate } from '../index.ts'

const LEAVE_DELAY = 180

export interface WorkspaceSwitcherProps {
  t: Translate
  workspaces: Store<WorkspaceList>
  sessions: Store<SessionList>
  openProject: OpenProject
  openSession: OpenSession
}

export function WorkspaceSwitcher({ t, workspaces, sessions, openProject, openSession }: WorkspaceSwitcherProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLSpanElement>(null)
  const card = useRef<HTMLElement>(null)
  const leaveTimer = useRef<number | null>(null)
  const pointerInside = useRef(false)
  const cardId = useId()

  useEffect(() => () => clearTimeout(leaveTimer.current!), [])

  function dismiss(restoreFocus = false) {
    clearTimeout(leaveTimer.current!)
    if (restoreFocus && card.current?.contains(document.activeElement)) {
      trigger.current?.focus({ preventScroll: true })
    }
    setOpen(false)
  }

  useLayoutEffect(() => {
    const element = card.current
    if (!open || !element) return
    element.showPopover()
    function onOutsidePointer(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node | null)) dismiss()
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.isComposing || event.defaultPrevented) return
      event.preventDefault()
      event.stopPropagation()
      dismiss(true)
    }
    document.addEventListener('pointerdown', onOutsidePointer, true)
    document.addEventListener('keydown', onEscape)
    return () => {
      document.removeEventListener('pointerdown', onOutsidePointer, true)
      document.removeEventListener('keydown', onEscape)
      if (element.matches(':popover-open')) element.hidePopover()
    }
  }, [open])

  return h('div', {
    className: 'dslsc-workspace-switcher',
    onPointerEnter: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') return
      pointerInside.current = true
      clearTimeout(leaveTimer.current!)
      setOpen(true)
    },
    onPointerLeave: (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === 'touch') return
      pointerInside.current = false
      clearTimeout(leaveTimer.current!)
      leaveTimer.current = setTimeout(() => {
        const focused = document.activeElement
        if (!root.current?.contains(focused) || !focused!.matches(':focus-visible')) dismiss()
      }, LEAVE_DELAY)
    },
    onFocus: (event: FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(true)
    },
    onBlur: (event: FocusEvent<HTMLDivElement>) => {
      if (!pointerInside.current && !event.currentTarget.contains(event.relatedTarget)) dismiss()
    },
    ref: root,
  },
    h('span', {
      ref: trigger,
      role: 'group',
      tabIndex: 0,
      className: 'dslsc-icon-button dslsc-workspace-trigger',
      'aria-label': t('projects'),
      'aria-controls': open ? cardId : undefined,
      onPointerDown: event => event.preventDefault(),
    }, h(FishLogo, { size: 24, 'aria-hidden': true })),
    open && h(ProjectCard, {
      t, workspaces, sessions, openProject, openSession,
      cardRef: card, id: cardId, onSelected: dismiss,
    }),
  )
}

interface ProjectCardProps extends WorkspaceSwitcherProps {
  cardRef: RefObject<HTMLElement | null>
  id: string
  onSelected: (restoreFocus: boolean) => void
}

function ProjectCard({ t, workspaces, sessions, openProject, openSession, cardRef, id, onSelected }: ProjectCardProps) {
  const workspace = useSyncExternalStore(workspaces.subscribe, workspaces.getSnapshot)
  const session = useSyncExternalStore(sessions.subscribe, sessions.getSnapshot)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const untitled = t('untitled')
  const projects = useMemo(() => listProjects(workspace, session, untitled), [workspace, session, untitled])

  async function select(projectId: string, sessionId: string | undefined, restoreFocus: boolean) {
    setBusy(true)
    setFailed(false)
    try {
      if (sessionId) openSession(sessionId)
      else await openProject(projectId)
      onSelected(restoreFocus)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return h('section', {
    ref: cardRef, id, popover: 'manual', className: 'dslsc-project-card', 'aria-label': t('projects'),
  },
    h('div', { className: 'dslsc-project-heading' }, t('projects')),
    h('div', { className: 'dslsc-project-list' },
      projects.length ? h('ul', { className: 'dslsc-project-groups' },
        projects.map(project => h('li', { key: project.id, className: 'dslsc-project-group' },
          h('button', {
            type: 'button',
            className: 'dslsc-project',
            title: project.path,
            disabled: busy,
            'aria-current': project.active ? 'true' : undefined,
            onClick: (event: MouseEvent<HTMLButtonElement>) => void select(project.id, project.defaultSessionId, event.detail === 0),
          },
            h(IconFolderOpenRegular, { size: 18, 'aria-hidden': true }),
            h('span', { className: 'dslsc-project-title' }, project.title),
          ),
          project.conversations.length > 0 && h('ul', {
            className: 'dslsc-project-conversations', 'aria-label': project.title,
          },
            project.conversations.map(conversation => h('li', { key: conversation.id },
              h('button', {
                type: 'button',
                className: 'dslsc-project-session',
                title: conversation.title,
                disabled: busy,
                'aria-current': conversation.selected ? 'true' : undefined,
                onClick: (event: MouseEvent<HTMLButtonElement>) => void select(project.id, conversation.id, event.detail === 0),
              }, conversation.title),
            )),
          ),
        )),
      ) : h('p', { className: 'dslsc-project-status' },
        t(workspace.phase === 'pending' ? 'projectsLoading' : 'noProjects')),
    ),
    failed && h('p', { className: 'dslsc-project-status', role: 'status' }, t('projectOpenError')),
  )
}
