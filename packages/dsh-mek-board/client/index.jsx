import React, { useSyncExternalStore } from 'react'
import { createDrafts } from './drafts.js'
import { BoardPanel } from './board.jsx'
import { configureLanguage, label } from './locale.js'
import { BoardDrawer } from './drawer.jsx'
import { ProjectTimeline } from './timeline.jsx'

const id = 'dsh-mek-board'
const kind = 'mek-project-board'
export const inject = ['slots', 'contextMenus', 'sidebarRightTabs', 'sidebarRight', 'uiWorkspace', 'layout', 'sessions', 'locale']

export function apply(ctx) {
  const draftFor = createDrafts()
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
  function Panel({ sessionId, projectId, cardId, onNavigate }) {
    useSyncExternalStore(subscribeLocale, getLocale)
    return <BoardPanel draftFor={draftFor} key={sessionId ?? ''} sessionId={sessionId} projectId={projectId} cardId={cardId} getEvents={getEvents}
      openSession={target => { onNavigate?.(); openSession(target) }}
      openBotTask={botUi?.openTasks ? (target, taskId, review) => { onNavigate?.(); botUi.openTasks(target, taskId, review) } : undefined}
      renderTimeline={board => <ProjectTimeline ctx={ctx} projectId={board.projectId} sessionId={sessionId}
        sessionIds={board.sessionIds} cards={board.cards} label={label} onNavigate={onNavigate} />} />
  }
  function Drawer({ sessionId, projectId, cardId, close }) {
    useSyncExternalStore(subscribeLocale, getLocale)
    return <BoardDrawer close={close}><Panel sessionId={sessionId} projectId={projectId} cardId={cardId} onNavigate={close} /></BoardDrawer>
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
