import {
  createElement as h, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react'
import {
  IconNewChatOutlineRegular, IconSearchOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { searchRows } from './search-results.ts'
import type { SearchRow } from './search-results.ts'
import type { ChangeEvent, CompositionEvent, KeyboardEvent, MouseEvent, RefObject, UIEvent } from 'react'
import type { OpenSession, SearchMatch, Sessions, Store, WorkspaceList } from '../dsh.ts'
import type { Translate } from '../index.ts'

const RECENT_PAGE_SIZE = 40
const SEARCH_DELAY = 250

function timestamp(value: number, language: string, t: Translate) {
  if (!Number.isFinite(value) || value <= 0) return ''
  const date = new Date(value)
  const now = new Date()
  const dayNumber = (value: Date) => Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / 86400000
  const days = dayNumber(now) - dayNumber(date)
  if (days === 0) return t('today')
  if (days === 1) return t('yesterday')
  if (days > 1 && days < 7) return new Intl.RelativeTimeFormat(language).format(-days, 'day')
  return new Intl.DateTimeFormat(language, { month: 'short', day: 'numeric', ...(days >= 365 && { year: 'numeric' }) }).format(date)
}

interface SearchDialogProps {
  t: Translate
  sessions: Sessions
  workspaces: { list: Store<WorkspaceList> }
  openSession: OpenSession
  onClose: () => void
  dialogRef: RefObject<HTMLDialogElement | null>
  inputRef: RefObject<HTMLInputElement | null>
}

type SearchResponse = { query: string } & (
  { items: readonly SearchMatch[]; failed?: never } | { items?: never; failed: true }
)

export function SearchDialog({ t, sessions, workspaces, openSession, onClose, dialogRef, inputRef }: SearchDialogProps) {
  const list = useSyncExternalStore(sessions.list.subscribe, sessions.list.getSnapshot)
  const workspace = useSyncExternalStore(workspaces.list.subscribe, workspaces.list.getSnapshot)
  const [input, setInput] = useState('')
  const [composition, setComposition] = useState<string | null>(null)
  const [remote, setRemote] = useState<SearchResponse | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [recentCount, setRecentCount] = useState(RECENT_PAGE_SIZE)
  const [navigationFailed, setNavigationFailed] = useState(false)
  const listId = useId()
  const resultsArea = useRef<HTMLDivElement>(null)
  const activeRow = useRef<HTMLDivElement>(null)
  const query = (composition ?? input).trim().replaceAll('\0', '')
  const response = remote?.query === query ? remote : null
  const rows = useMemo(
    () => searchRows(list, workspace.archivedSessionIds, query, response?.items ?? [], t('untitled')),
    [list, workspace.archivedSessionIds, query, response, t],
  )
  const visibleRows = query ? rows : rows.slice(0, recentCount)
  const hasMoreRecent = !query && visibleRows.length < rows.length
  const activeIndex = Math.max(0, visibleRows.findIndex(row => row.id === selected))
  const optionId = (index: number) => `${listId}-${index}`

  useEffect(() => {
    if (!query) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const result = await sessions.search(query, controller.signal)
        if (controller.signal.aborted) return
        setRemote(result.ok ? { query, items: result.value.items } : { query, failed: true })
      } catch {
        if (!controller.signal.aborted) setRemote({ query, failed: true })
      }
    }, SEARCH_DELAY)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query, sessions])

  useEffect(() => {
    if (selected !== null) activeRow.current?.scrollIntoView({ block: 'nearest' })
  }, [selected])

  useLayoutEffect(() => {
    if (resultsArea.current) resultsArea.current.scrollTop = 0
  }, [query])

  function showMoreRecent() {
    setRecentCount(count => Math.min(count + RECENT_PAGE_SIZE, rows.length))
  }

  function onResultsScroll(event: UIEvent<HTMLDivElement>) {
    if (!hasMoreRecent) return
    const { scrollHeight, scrollTop, clientHeight } = event.currentTarget
    if (scrollHeight - scrollTop <= clientHeight * 2) showMoreRecent()
  }

  function select(row: SearchRow | undefined) {
    if (!row) return
    // A session can be archived while a result is visible.
    const current = sessions.list.getSnapshot().byId[row.id]
    if (!current || current.blank || workspaces.list.getSnapshot().archivedSessionIds.includes(row.id)) {
      setNavigationFailed(true)
      return
    }
    try {
      openSession(row.id)
      dialogRef.current!.close()
    } catch {
      setNavigationFailed(true)
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || composition !== null || event.keyCode === 229) return
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      dialogRef.current!.close()
      return
    }
    if (visibleRows.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const next = activeIndex + direction
      if (hasMoreRecent && next === visibleRows.length) {
        showMoreRecent()
        setSelected(rows[next].id)
      } else {
        setSelected(visibleRows[(next + visibleRows.length) % visibleRows.length].id)
      }
    } else if (event.key === 'Enter') {
      event.preventDefault()
      select(visibleRows[activeIndex])
    }
  }

  const language = t('language')
  let status = null
  if (navigationFailed) status = t('openError')
  else if (response?.failed) status = t('searchError')
  else if (query && !response) status = t('searching')
  else if (rows.length === 0) status = query ? t('noMatches') : t('noRecent')

  return h('dialog', {
    ref: dialogRef,
    className: 'dslsc-dialog',
    'aria-label': t('search'),
    'data-shortcut-modal': 'left-sidebar-search',
    onClose,
    onClick: (event: MouseEvent<HTMLDialogElement>) => {
      if (event.target === event.currentTarget) event.currentTarget.close()
    },
  },
  h('div', { className: 'dslsc-dialog-body' },
    h('div', { className: 'dslsc-searchbar' },
      h(IconSearchOutlineRegular, { size: 20, 'aria-hidden': true }),
      h('input', {
        ref: inputRef,
        type: 'search',
        role: 'combobox',
        placeholder: t('placeholder'),
        'aria-label': t('placeholder'),
        'aria-autocomplete': 'list',
        'aria-expanded': true,
        'aria-controls': listId,
        'aria-activedescendant': rows.length ? optionId(activeIndex) : undefined,
        autoComplete: 'off',
        maxLength: 500,
        value: input,
        onChange: (event: ChangeEvent<HTMLInputElement>) => {
          setInput(event.target.value)
          setSelected(null)
          setNavigationFailed(false)
        },
        onCompositionStart: () => setComposition(input),
        onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => {
          setInput(event.currentTarget.value)
          setComposition(null)
        },
        onKeyDown,
      }),
      h('button', {
        type: 'button', className: 'dslsc-icon-button dslsc-close', title: t('close'), 'aria-label': t('close'),
        onClick: () => dialogRef.current!.close(),
      }, '×'),
    ),
    h('div', { ref: resultsArea, className: 'dslsc-results', onScroll: onResultsScroll },
      h('div', { className: 'dslsc-result-heading' }, query ? t('results') : t('recent')),
      h('div', { id: listId, role: 'listbox', 'aria-label': query ? t('results') : t('recent') },
        visibleRows.map((row, index) => {
          const time = timestamp(row.updatedAt, language, t)
          return h('div', {
            key: row.id,
            id: optionId(index),
            role: 'option',
            ref: index === activeIndex ? activeRow : undefined,
            'aria-label': row.title,
            'aria-description': [row.snippet, time].filter(Boolean).join(' ') || undefined,
            'aria-selected': index === activeIndex,
            'aria-posinset': index + 1,
            'aria-setsize': rows.length,
            className: 'dslsc-result',
            onMouseDown: event => event.preventDefault(),
            onClick: () => select(row),
          },
          h(IconNewChatOutlineRegular, { size: 18, 'aria-hidden': true }),
          h('span', { className: 'dslsc-result-text' },
            h('span', { className: 'dslsc-title' }, row.title),
            row.snippet ? h('span', { className: 'dslsc-snippet' }, row.snippet) : null,
          ),
          h('span', { className: 'dslsc-time' }, time),
          )
        }),
      ),
      status ? h('div', { className: 'dslsc-status', role: 'status' }, status) : null,
    ),
  ))
}
