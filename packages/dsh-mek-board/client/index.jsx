import React, { useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { BoardPanel, configureLanguage, label } from './board.jsx'
import { styles } from './style.js'
import { ProjectTimeline } from './timeline.jsx'

const id = 'dsh-mek-board'
const kind = 'mek-project-board'
export const inject = ['slots', 'contextMenus', 'sidebarRightTabs', 'sidebarRight', 'uiWorkspace', 'layout', 'sessions', 'locale']

function BoardDrawer({ close, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog className="mek-board-drawer" ref={ref} aria-label={label('Project board drawer', '项目看板抽屉')}
    onCancel={event => { event.preventDefault(); close() }}>
    <style>{styles}</style>
    <header><strong>{label('Project board', '项目看板')}</strong>
      <button type="button" onClick={close} aria-label={label('Close project board', '关闭项目看板')}>×</button>
    </header>
    {children}
  </dialog>
}

export function apply(ctx) {
  let sharedEvents
  let botUi
  ctx.inject(['mekEvents'], scope => {
    sharedEvents = scope.mekEvents
    return () => { sharedEvents = undefined }
  })
  ctx.inject(['mekBotUi'], scope => {
    botUi = scope.mekBotUi
    return () => { botUi = undefined }
  })
  const getEvents = () => sharedEvents
  const getLocale = () => ctx.locale.getSnapshot().active
  const subscribeLocale = listener => ctx.locale.subscribe(listener)
  configureLanguage(getLocale)
  const openSession = sessionId => {
    ctx.uiWorkspace.openSession(sessionId)
    ctx.layout.selectPanel(null)
  }
  function Panel({ sessionId, projectId, onNavigate }) {
    useSyncExternalStore(subscribeLocale, getLocale)
    return <BoardPanel key={sessionId ?? ''} sessionId={sessionId} projectId={projectId} getEvents={getEvents}
      openSession={target => { onNavigate?.(); openSession(target) }}
      openBotTask={botUi?.openTasks ? (target, taskId) => { onNavigate?.(); botUi.openTasks(target, taskId) } : undefined}
      renderTimeline={board => <ProjectTimeline ctx={ctx} projectId={board.projectId} sessionId={sessionId}
        sessionIds={board.sessionIds} cards={board.cards} label={label} onNavigate={onNavigate} />} />
  }
  function Drawer({ sessionId, projectId, close }) {
    useSyncExternalStore(subscribeLocale, getLocale)
    return <BoardDrawer close={close}><Panel sessionId={sessionId} projectId={projectId} onNavigate={close} /></BoardDrawer>
  }
  ctx.provide('mekBoardUi', { Drawer })
  ctx.effect(() => ctx.sidebarRightTabs.register({ id, kind, title: () => label('Project board', '项目看板') }),
    'MEK project board right page')
  ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
    name: 'sidebar.right.pane.tab', key: id,
    inject: sessionId => ({ sessionId }),
  }, Panel)), 'MEK project board page')
  ctx.effect(() => ctx.contextMenus.register({
    id: 'mek.projectBoard', target: 'sessionHeader', order: 180,
    resolve: ({ sessionId }) => sessionId ? [{
      id: 'project-board', label: label('Project board', '项目看板'),
      run: () => {
        if (ctx.sidebarRight.mounted.getSnapshot() === sessionId) ctx.sidebarRight.openTab(kind)
      },
    }] : [],
  }), 'MEK project board session header action')
}
