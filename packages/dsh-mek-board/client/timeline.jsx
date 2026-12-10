import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

const empty = {}
function useStore(store) {
  const subscribe = useCallback(listener => store ? store.subscribe(listener) : () => {}, [store])
  const snapshot = useCallback(() => store ? store.getSnapshot() : empty, [store])
  return useSyncExternalStore(subscribe, snapshot)
}

// Retain only the selected source while its history is visible. Releasing the
// pane or switching projects must release the official Session projection.
function useTimeline(sessions, id, attempt) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    let ref, stopSession, stopTimeline
    const publish = view => {
      if (!controller.signal.aborted) setResult({ id, attempt, view })
    }
    try {
      ref = sessions.retain(id, { source: 'mekProjectBoard', signal: controller.signal })
      void ref.ready.then(({ session }) => {
        if (controller.signal.aborted) return
        const projection = session.projections.faceOf('timeline')
        const update = () => {
          const { removed, openState } = session.getSnapshot()
          const current = projection.getSnapshot()
          if (!removed && Array.isArray(current?.trees) && Array.isArray(current?.reports)) publish(current)
          else if (removed || openState === 'error' || openState === 'open') publish(null)
        }
        stopTimeline = projection.subscribe(update)
        stopSession = session.subscribe(() => {
          if (!projection.getSnapshot() || session.getSnapshot().removed) update()
        })
        update()
      }).catch(() => publish(null))
    } catch { publish(null) }
    return () => {
      controller.abort()
      stopTimeline?.()
      stopSession?.()
      ref?.release()
    }
  }, [sessions, id, attempt])
  return result?.id === id && result.attempt === attempt ? result.view : undefined
}

function Steps({ tasks, label }) {
  const titles = {
    pending: label('Pending', '待办'), active: label('Working', '进行中'), blocked: label('Blocked', '受阻'),
    paused: label('Paused', '已暂停'), done: label('Done', '已完成'), retired: label('Retired', '已停止'),
  }
  const branches = new Map()
  for (const task of tasks) {
    const parent = task.parent ?? null
    if (!branches.has(parent)) branches.set(parent, [])
    branches.get(parent).push(task)
  }
  function list(parent) {
    const children = branches.get(parent)
    return children?.length ? <ul>{children.map(task => <li key={task.id}>
      <strong>{task.title}</strong> · {titles[task.status] ?? task.status}
      {[task.description, task.note, task.details].filter(Boolean).map((line, index) => <p key={index}>{line}</p>)}
      {list(task.id)}
    </li>)}</ul> : null
  }
  return list(null) ?? <p>{label('No saved steps.', '没有已保存的步骤。')}</p>
}

// Switching from the Bot scene mounts a different DSH pane. Tab commands only
// take effect after that session's native sidebar has mounted.
function openOfficialTimeline(ctx, sessionId, onNavigate) {
  const mounted = ctx.sidebarRight.mounted
  let frame
  const reveal = () => {
    if (mounted.getSnapshot() !== sessionId || frame !== undefined) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      if (mounted.getSnapshot() !== sessionId) return
      cleanup()
      if (ctx.sidebarRightTabs.get('timeline')) ctx.sidebarRight.openTab('timeline')
    })
  }
  const cleanup = () => { stop(); clearTimeout(timer); cancelAnimationFrame(frame) }
  const timer = setTimeout(cleanup, 5000)
  const stop = mounted.subscribe(reveal)
  try {
    onNavigate?.()
    ctx.uiWorkspace.openSession(sessionId)
    ctx.layout.selectPanel(null)
    reveal()
  } catch (error) { cleanup(); throw error }
}

function History({ ctx, initial, sessionIds, cards, label, onNavigate }) {
  const [chosen, select] = useState(initial)
  const [attempt, retry] = useState(0)
  const [error, setError] = useState('')
  const id = sessionIds.includes(chosen) ? chosen : initial
  const view = useTimeline(ctx.sessions, id, attempt)
  const summaries = useStore(ctx.sessions.list)
  const workspace = ctx.get('workspaces')?.list
  const { archivedSessionIds } = useStore(workspace)
  const archived = archivedSessionIds?.includes(id)
  const linked = new Map()
  for (const card of cards) {
    if (card.groupTimeline?.sessionId === id) linked.set(card.groupTimeline.treeId, card.title)
  }
  const open = async () => {
    try {
      if (archived) await ctx.uiWorkspace.unarchiveSession(id)
      openOfficialTimeline(ctx, id, onNavigate)
    } catch (e) { setError(e.message) }
  }
  return <div className="mek-board-history">
    <label>{label('Source session', '来源会话')}
      <select value={id} onChange={e => { setError(''); select(e.target.value) }}>
        {sessionIds.map(value => <option key={value} value={value}>{summaries.byId[value]?.displayTitle ?? value}</option>)}
      </select>
    </label>
    {view === undefined ? <p role="status">{label('Loading history…', '正在加载历史…')}</p> :
      !view || view.error ? <p role="alert">{label('Session history is unavailable.', '暂时无法读取会话历史。')} <button type="button" onClick={() => retry(n => n + 1)}>{label('Retry', '重试')}</button></p> : <>
        {view.trees.length === 0 && <p>{label('No saved task trees in this session.', '这个会话没有已保存的任务树。')}</p>}
        {view.trees.map(tree => <details key={JSON.stringify([id, tree.id])} data-tree-id={tree.id} data-session-id={id}>
          <summary>{tree.title}</summary>
          {linked.has(tree.id) && <p>{label('Linked card', '关联卡片')} · {linked.get(tree.id)}</p>}
          {tree.description && <p>{tree.description}</p>}
          <Steps tasks={tree.tasks} label={label} />
        </details>)}
        {view.reports.filter(report => report.source !== 'no-activity').map(report => <details key={JSON.stringify([id, report.id])}>
          <summary>{label('Report', '报告')} · {new Date(report.end).toLocaleString()}</summary>
          {['progress', 'uncertainties', 'userActions'].map((field, i) => report.summary?.[field]?.length > 0 && <section key={field}>
            <strong>{[label('Progress', '进展'), label('Uncertainties', '待核实'), label('User actions', '需要处理')][i]}</strong>
            <ul>{report.summary[field].map((line, n) => <li key={n}>{line}</li>)}</ul>
          </section>)}
        </details>)}
      </>}
    <button type="button" onClick={() => void open()}>{archived ? label('Restore and open in Timeline', '恢复会话并打开官方时间线') : label('Open in Timeline', '打开官方时间线')}</button>
    {error && <p role="alert">{error}</p>}
  </div>
}

export function ProjectTimeline({ ctx, projectId, sessionId, sessionIds = [], cards = [], label, onNavigate }) {
  const [expanded, setExpanded] = useState(null)
  if (!ctx.sidebarRightTabs.get('timeline') || !sessionIds.length) return null
  const open = expanded === projectId
  return <section className="mek-board-history-section">
    <button type="button" aria-expanded={open} onClick={() => setExpanded(open ? null : projectId)}>
      {label('Session task trees and reports', '会话任务树与报告')}
    </button>
    {open && <History key={projectId} ctx={ctx} initial={sessionIds.includes(sessionId) ? sessionId : sessionIds[0]}
      sessionIds={sessionIds} cards={cards} label={label} onNavigate={onNavigate} />}
  </section>
}
