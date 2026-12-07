import type { SessionList, WorkspaceList } from '../dsh.ts'

export function listProjects(workspaces: WorkspaceList, sessions: Pick<SessionList, 'byId'>, untitled: string) {
  const archived = new Set(workspaces.archivedSessionIds)
  return workspaces.items.map(workspace => {
    let active = false
    const conversations = []
    for (const id of workspace.sessionIds) {
      const session = sessions.byId[id]
      if (!session || archived.has(id)) continue
      const selected = Boolean(session.retainedBy?.mainView)
      if (selected) active = true
      if (session.blank || session.origin === 'subagent') continue
      conversations.push({
        id,
        title: session.title?.trim() || untitled,
        updatedAt: session.updatedAt ?? 0,
        selected,
      })
    }
    conversations.sort((a, b) => b.updatedAt - a.updatedAt)
    const current = conversations.find(conversation => conversation.selected)
    return {
      id: workspace.workspaceId,
      title: workspace.title,
      path: workspace.path,
      active: active && !current,
      defaultSessionId: (current ?? conversations[0])?.id,
      conversations,
    }
  })
}
