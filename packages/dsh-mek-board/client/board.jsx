import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { boardTopic, mergeBoardEvent, newestBoard, request } from './api.js'
import { styles } from './style.js'
import { changeExecution, executionFor, executionReady } from './execution.js'

import { label } from './locale.js'
import { readRepeat, RepeatDetails, RepeatFields, repeatLabel } from './repeat.jsx'

const columns = [
  ['todo', 'To do', '待办'],
  ['doing', 'In progress', '进行中'],
  ['review', 'Review', '待验收'],
  ['done', 'Done', '已完成'],
]
const status = column => {
  const match = columns.find(([id]) => id === column)
  return match ? label(match[1], match[2]) : ''
}
const lines = value => value.split('\n').map(item => item.trim()).filter(Boolean)
const empty = []
const displayDate = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleString() : ''

function useProjects(sessionId, preferred) {
  const [state, setState] = useState(null)
  const [chosen, choose] = useState('')
  const [failure, fail] = useState('')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState(null)
    fail('')
    void request('projects', sessionId ? { sessionId } : {}, controller.signal).then(value => {
      if (controller.signal.aborted) return
      setState(value)
      choose(value.projects.some(project => project.id === preferred) ? preferred : value.projectId ?? '')
    }).catch(error => { if (!controller.signal.aborted) fail(error.message) })
    return () => controller.abort()
  }, [sessionId, preferred, attempt])
  return { state, chosen, choose, failure, retry: () => retry(value => value + 1) }
}

function useBoard(projectId, getEvents) {
  const [snapshot, setSnapshot] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [reload, setReload] = useState(0)
  const active = useRef('')
  const savingProject = useRef('')
  useEffect(() => {
    active.current = projectId
    setError('')
    if (!projectId) return undefined
    const controller = new AbortController()
    const adopt = board => {
      if (!controller.signal.aborted) setSnapshot(current => newestBoard(current, board, projectId))
    }
    const read = () => void request('read', { projectId }, controller.signal).then(adopt)
      .catch(failure => { if (!controller.signal.aborted) setError(failure.message) })
    read()
    let unsubscribe
    const events = getEvents()
    if (events?.topicFamilies) {
      const topic = boardTopic(projectId)
      unsubscribe = events.subscribe(topic, (event, data) => {
        if (!controller.signal.aborted) setSnapshot(current => mergeBoardEvent(current, event, data, projectId))
      })
    }
    return () => { controller.abort(); unsubscribe?.(); active.current = '' }
  }, [projectId, reload, getEvents])
  const mutate = async (endpoint, fields) => {
    if (!projectId || savingProject.current === projectId) return false
    savingProject.current = projectId
    setSaving(true)
    setError('')
    try {
      const result = await request(endpoint, { projectId, ...fields })
      if (active.current !== projectId) return false
      setSnapshot(current => newestBoard(current, result, projectId))
      return true
    } catch (failure) {
      if (active.current === projectId) {
        setError(failure.message)
        if (['pending', 'stale', 'refused'].includes(failure.code)) {
          void request('read', { projectId }).then(result => {
            if (active.current === projectId) setSnapshot(current => newestBoard(current, result, projectId))
          }).catch(() => {})
        }
      }
      return false
    } finally {
      if (savingProject.current === projectId) { savingProject.current = ''; setSaving(false) }
    }
  }
  return { snapshot: snapshot?.projectId === projectId ? snapshot : null, error, saving, mutate, refresh: () => setReload(value => value + 1) }
}

function Expand({ close, children }) {
  const dialogue = useRef(null)
  useLayoutEffect(() => {
    const node = dialogue.current
    node.showModal()
    return () => node.close()
  }, [])
  return <dialog className="mek-board-expanded" ref={dialogue} aria-label={label('Expanded project board', '展开的项目看板')}
    onCancel={event => { event.preventDefault(); close() }}>{children}</dialog>
}

const actions = {
  create: ['Create card', '创建卡片'],
  edit: ['Edit card', '编辑卡片'],
  submit: ['Submit for review', '提交验收'],
  return: ['Return for changes', '退回修改'],
  accept: ['Accept result', '通过验收'],
}

function executionLabel(execution, targets, planned = false) {
  const mode = {
    manual: label('Manual', '手动处理'),
    session: planned ? label('New DSH session', '新建 DSH 会话') : label('DSH session', 'DSH 会话'),
    bot: label('Bot', 'Bot'),
  }[execution?.mode] ?? label('Manual', '手动处理')
  if (execution?.mode !== 'bot') return mode
  const target = targets.find(item => item.id === execution.target)
  const worker = target?.workers?.find(item => item.id === execution.worker)
  return [mode, target?.title ?? label('Unavailable target', '目标暂不可用'),
    execution.worker ? worker?.title ?? label('Unavailable worker', '执行者暂不可用') : null].filter(Boolean).join(' · ')
}

function ExecutionSelect({ value, update, targets, inherit, defaultExecution, sessionAvailable }) {
  const target = targets.find(item => item.id === value.target)
  const workerPresent = target?.workers?.some(item => item.id === value.worker)
  const fieldLabel = inherit ? label('Execution', '执行方式') : label('Default execution', '默认执行方式')
  return <>
    <label>{fieldLabel}<select value={value.mode} onChange={event => update(changeExecution(value, 'mode', event.target.value))}>
      {inherit && <option value="inherit">{label('Project default', '继承项目默认')}</option>}
      <option value="manual">{label('Manual', '手动处理')}</option>
      <option value="session" disabled={sessionAvailable === false && value.mode !== 'session'}>{label('New DSH session', '新建 DSH 会话')}</option>
      <option value="bot" disabled={!targets.length && value.mode !== 'bot'}>{label('Bot', 'Bot')}</option>
    </select></label>
    {value.mode === 'inherit' && <small className="mek-project-board-muted">{label('Project default', '项目默认')} · {executionLabel(defaultExecution, targets, true)}</small>}
    {value.mode === 'bot' && <>
      <label>{label('Bot or group', 'Bot 或群聊')}<select required value={value.target ?? ''} onChange={event => update(changeExecution(value, 'target', event.target.value))}>
        <option value="">{label('Select a Bot or group', '选择 Bot 或群聊')}</option>
        {value.target && !target && <option value={value.target}>{label('Unavailable target', '目标暂不可用')}</option>}
        {targets.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>
      {(target?.workers?.length > 0 || value.worker) && <label>{label('Worker', '执行 Bot')}<select value={value.worker ?? ''} onChange={event => update(changeExecution(value, 'worker', event.target.value))}>
        <option value="">{label('Default worker', '默认执行者')}</option>
        {value.worker && !workerPresent && <option value={value.worker}>{label('Unavailable worker', '执行者暂不可用')}</option>}
        {target?.workers?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>}
    </>}
  </>
}

function BoardSettings({ board, targets, saving, execute, close }) {
  const [value, setValue] = useState(board.defaultExecution ?? { mode: 'manual' })
  const [revision] = useState(board.revision)
  const submit = async event => {
    event.preventDefault()
    if (await execute('settings', { revision, defaultExecution: value })) close()
  }
  return <form className="mek-project-board-form" onSubmit={submit} aria-label={label('Board settings', '看板设置')}>
    <ExecutionSelect value={value} update={setValue} targets={targets} sessionAvailable={board.sessionAvailable} />
    <div className="mek-project-board-actions">
      <button type="button" disabled={saving} onClick={close}>{label('Cancel', '取消')}</button>
      <button type="submit" disabled={saving || !executionReady(value, targets, board.sessionAvailable)} data-primary>{label('Save settings', '保存设置')}</button>
    </div>
  </form>
}

function CardForm({ mode, card, cards, targets, defaultExecution, sessionAvailable, sessionId, saving, execute, close }) {
  const edit = mode === 'edit' || mode === 'create'
  const [execution, setExecution] = useState(() => executionFor(card, defaultExecution).configured)
  const effective = execution.mode === 'inherit' ? defaultExecution : execution
  const requestId = useRef(null)
  const dependencyChoices = cards.filter(item => item.id !== card?.id && !item.external && (!item.archivedAt || item.column === 'done'))
  const submit = async event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    let payload
    if (edit) {
      requestId.current ??= crypto.randomUUID()
      payload = {
        title: String(form.get('title')).trim(),
        instruction: String(form.get('instruction')).trim(),
        criteria: lines(String(form.get('criteria'))),
        dependencies: form.getAll('dependency'),
        attachments: lines(String(form.get('attachments'))),
        execution, repeat: readRepeat(form),
        ...(mode === 'create' ? { requestId: requestId.current, ...(sessionId ? { sessionId } : {}) } : {}),
      }
    } else if (mode === 'return') {
      payload = { feedback: String(form.get('feedback')).trim() }
    } else {
      const summary = String(form.get('summary')).trim()
      const evidence = String(form.get('evidence')).trim()
      payload = { ...(summary ? { summary } : {}), ...(evidence ? { evidence } : {}) }
      if (mode === 'submit') payload.artifacts = lines(String(form.get('artifacts')))
    }
    if (await execute(mode, { ...(card ? { id: card.id, revision: card.revision, botVersion: card.botVersion } : {}), ...payload })) close()
  }
  const unavailable = edit && !executionReady(execution, targets, sessionAvailable)
  return <form className="mek-project-board-form" onSubmit={submit} aria-label={label(...actions[mode])}>
    {edit ? <>
      <label>{label('Card title', '卡片标题')}<input autoFocus name="title" required maxLength={240} defaultValue={card?.title} /></label>
      <label>{label('Instructions', '任务说明')}<textarea name="instruction" rows={3} defaultValue={card?.instruction} /></label>
      <label>{label('Acceptance criteria', '验收要求')}<textarea name="criteria" rows={2} defaultValue={card?.criteria?.join('\n')}
        placeholder={label('One requirement per line', '每行一项要求')} /></label>
      <label>{label('Input references', '输入引用')}<textarea name="attachments" rows={2} defaultValue={card?.attachments?.join('\n')}
        placeholder={label('One file path or reference per line', '每行一个文件路径或引用')} /></label>
      {dependencyChoices.length > 0 && <label>{label('Prerequisite cards', '前置卡片')}<select name="dependency" multiple defaultValue={card?.dependencies ?? []}>
        {dependencyChoices.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select></label>}
      <ExecutionSelect value={execution} update={setExecution} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable} inherit />
      <RepeatFields initial={card?.repeat} canAutoStart={effective.mode !== 'manual' && executionReady(effective, targets, sessionAvailable)} />
      {sessionId && mode === 'create' && <small>{label('Links to this conversation', '关联当前会话')}</small>}
    </> : mode === 'return' ? <label>{label('Changes needed', '需要修改什么')}<textarea autoFocus required name="feedback" rows={4} /></label>
      : <>
        <label>{label('Result summary', '结果摘要')}<textarea autoFocus name="summary" rows={3} defaultValue={mode === 'accept' ? card?.report?.summary : undefined} required={mode === 'submit'} /></label>
        <label>{label('Evidence reviewed', '验证依据')}<textarea name="evidence" rows={3} defaultValue={mode === 'accept' ? card?.report?.evidence : undefined} required={mode === 'submit'} /></label>
        {mode === 'submit' && <label>{label('Artifacts', '交付物')}<textarea name="artifacts" rows={2} placeholder={label('One reference per line', '每行一份交付物引用')} /></label>}
      </>}
    <div className="mek-project-board-actions">
      <button type="button" disabled={saving} onClick={close}>{label('Cancel', '取消')}</button>
      <button type="submit" disabled={saving || unavailable} data-primary>{label(...actions[mode])}</button>
    </div>
  </form>
}

function CardHistory({ card }) {
  if (!card.history?.length) return null
  return <details className="mek-project-board-history">
    <summary>{label('Card history', '卡片记录')} · {card.history.length}</summary>
    <ol>{[...card.history].reverse().map((entry, index) => <li key={entry.id ?? index}>
      <strong>{status(entry.column ?? entry.to) || ({
        created: label('Created', '新增'), edited: label('Edited', '编辑'), archived: label('Archived', '归档'),
        repeated: label('Created next occurrence', '已生成下一期'), 'repeat-stopped': label('Stopped repeating', '已停止重复'),
        'repeat-paused': label('Repeat paused', '重复已暂停'), 'auto-start-failed': label('Automatic start failed', '自动开始失败'),
        started: label('Started', '开工'), submitted: label('Submitted', '提交'), returned: label('Returned', '退回'), accepted: label('Accepted', '验收'),
      })[entry.event ?? entry.kind ?? entry.type] || label('Activity', '任务动态')}</strong>
      {entry.at && <time>{displayDate(entry.at)}</time>}
      {(typeof entry.detail === 'string' ? entry.detail : entry.detail?.summary) && <p>{typeof entry.detail === 'string' ? entry.detail : entry.detail.summary}</p>}
      {entry.detail?.evidence && <p>{entry.detail.evidence}</p>}
    </li>)}</ol>
  </details>
}

function CardQuestion({ card, saving, execute }) {
  const [answer, setAnswer] = useState('')
  const decision = card.decision
  return <form className="mek-project-board-form" onSubmit={event => {
    event.preventDefault()
    void execute('answer', { id: card.id, revision: card.revision, decisionId: decision.id, botVersion: card.botVersion, answer: answer.trim() })
  }}>
    <strong>{decision.question}</strong>
    {decision.detail && <p>{decision.detail}</p>}
    {decision.options?.length > 0 && <div className="mek-project-board-actions">
      {decision.options.map((item, index) => {
        const option = typeof item === 'string' ? item : item.label
        return option && <button type="button" key={index} onClick={() => setAnswer(option)}>{option}</button>
      })}
    </div>}
    <label>{label('Your answer', '你的回复')}<textarea required value={answer} rows={2} onChange={event => setAnswer(event.target.value)} /></label>
    <button type="submit" disabled={saving || !answer.trim()} data-primary>{label('Send answer', '发送回复')}</button>
  </form>
}

function CardDetails({ card, cards, targets, defaultExecution, sessionAvailable, saving, execute, openSession, openBotTask, select, back }) {
  const [editing, setEditing] = useState(null)
  const action = (mode, standalone = false) => <button type="button" disabled={saving} data-primary={standalone || undefined}
    onClick={() => setEditing({ mode, card })}>{label(...actions[mode])}</button>
  const dependencies = card.dependencies?.flatMap(id => cards.find(item => item.id === id) ?? [])
  const external = card.external === true
  const { configured, effective } = executionFor(card, defaultExecution)
  const move = endpoint => void execute(endpoint, { id: card.id, revision: card.revision,
    ...(endpoint === 'start' && !card.pendingAction ? { expectedExecution: effective } : {}),
  })
  const startBlocked = !executionReady(effective, targets, sessionAvailable)
  const sourceSession = card.originSessionId ?? card.sessionId
  return <article className="mek-project-board-detail" data-board-detail={card.id}>
    <button type="button" onClick={back}>{label('Back to board', '返回看板')}</button>
    <div className="mek-project-board-subtitle"><span>{status(card.column)}</span>{card.archivedAt && <span>{label('Archived', '已归档')}</span>}</div>
    <h2>{card.title}</h2>
    {card.instruction && card.instruction !== card.title && <p>{card.instruction}</p>}
    <dl className="mek-project-board-execution">
      <div><dt>{label('Execution source', '执行来源')}</dt><dd>{configured.mode === 'inherit' ? label('Project default', '继承项目默认') : label('Set on this card', '卡片单独设置')}</dd></div>
      <div><dt>{label('Execution mode', '实际执行方式')}</dt><dd>{executionLabel(effective, targets, card.column === 'todo')}</dd></div>
    </dl>
    <RepeatDetails card={card} select={select}
      saving={saving} stop={() => move('stop-repeat')} />
    {sourceSession && sourceSession !== card.executionSessionId && <button type="button" onClick={() => openSession(sourceSession)}>{label('Open source conversation', '查看原会话')} ↗</button>}
    {card.executionSessionId &&
      <button type="button" onClick={() => openSession(card.executionSessionId)}>{label('Open execution conversation', '查看执行会话')} ↗</button>}
    {external && card.targetId && openBotTask && <button type="button" onClick={() => openBotTask(card.targetId, card.sourceId ?? card.id.replace(/^bot:/, ''))}>{label('Open Bot tasks', '查看 Bot 任务')} ↗</button>}
    {card.attachments?.length > 0 && <section><strong>{label('Inputs', '输入引用')}</strong><ul>{card.attachments.map(item => <li key={item}>{item}</li>)}</ul></section>}
    {dependencies?.length > 0 && <section><strong>{label('Prerequisites', '前置任务')}</strong><ul>{dependencies.map(item => <li key={item.id}>{item.title} · {status(item.column)}</li>)}</ul></section>}
    {card.criteria?.length > 0 && <section><strong>{label('Acceptance criteria', '验收要求')}</strong><ul>{card.criteria.map((item, index) => <li key={index}>{item}</li>)}</ul></section>}
    {card.report && <section className="mek-project-board-report">
      <strong>{label('Result', '交付结果')}</strong>
      {card.report.summary && <p>{card.report.summary}</p>}
      {card.report.evidence && <p>{card.report.evidence}</p>}
      {card.report.artifacts?.length > 0 && <ul>{card.report.artifacts.map((item, index) => <li key={index}>{typeof item === 'string' ? item : item.label ?? item.path}</li>)}</ul>}
    </section>}
    {card.pendingAction && !external && <button type="button" disabled={saving} onClick={() => move(card.pendingAction)}>{label('Retry pending action', '重试待确认操作')}</button>}
    {card.decision && !external && !card.pendingAction && <CardQuestion key={card.decision.id} card={card} saving={saving} execute={execute} />}
    {editing ? <CardForm key={editing.mode} mode={editing.mode} card={editing.card} cards={cards} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable}
      saving={saving} execute={execute} close={() => setEditing(null)} /> : !card.archivedAt && !external && !card.pendingAction && <div className="mek-project-board-actions">
      {card.column === 'todo' && <>
        {action('edit')}
        <button type="button" disabled={saving || startBlocked || card.blockedBy?.length > 0} data-primary onClick={() => move('start')}>{label('Start', '开始')}</button>
      </>}
      {card.column === 'doing' && effective.mode !== 'bot' && action('submit', true)}
      {card.column === 'review' && <>{action('return')}{action('accept', true)}</>}
      {(card.column === 'todo' || card.column === 'done') && <button type="button" disabled={saving} onClick={() => move('archive')}>{card.repeat ? label('Archive and stop repeating', '归档并停止重复') : label('Archive', '归档')}</button>}
    </div>}
    <CardHistory card={card} />
  </article>
}

function Card({ item, select, draggable, drag, drop, endDrag, shift, busy, start, startBlocked, execution }) {
  return <article className="mek-project-board-card" data-board-card={item.id} draggable={draggable}
    onDragStart={draggable ? event => drag(event, item.id) : undefined}
    onDragEnd={endDrag} onDragOver={draggable ? event => event.preventDefault() : undefined}
    onDrop={draggable ? event => drop(event, item.id) : undefined}>
    <button type="button" className="mek-project-board-card-title" onClick={select}>{item.title}</button>
    {item.repeat && <small>{repeatLabel(item.repeat)}</small>}
    {execution && <small>{label('Execution', '执行')} · {execution}</small>}
    {item.report?.summary && <small>{item.report.summary}</small>}
    {item.waitForUser && <small>{label('Needs your answer', '等你回复')}</small>}
    {item.external && <small>{label('Linked Bot task', '关联的 Bot 任务')}</small>}
    {item.blockedBy?.length > 0 && <small>{label('Waiting for ', '等待 ')}{item.blockedBy.map(entry => entry.title).join(' · ')}</small>}
    {draggable && <div className="mek-project-board-actions">
      <button type="button" disabled={busy || startBlocked || item.blockedBy?.length > 0} onClick={start}>{label('Start', '开始')}</button>
      {shift && <>
        <button type="button" aria-label={label('Move earlier', '向前移动')} disabled={!shift.earlier || busy} onClick={() => shift.move(-1)}>↑</button>
        <button type="button" aria-label={label('Move later', '向后移动')} disabled={!shift.later || busy} onClick={() => shift.move(1)}>↓</button>
      </>}
    </div>}
  </article>
}

function ProjectCards({ data, sessionId, tools, openSession, openBotTask, renderTimeline }) {
  const { error, saving, mutate, refresh } = tools
  const [expanded, expand] = useState(false)
  const [active, select] = useState('')
  const [create, setCreate] = useState(false)
  const [settings, setSettings] = useState(false)
  const [includeArchived, toggleArchived] = useState(false)
  const [needsMe, toggleNeedsMe] = useState(false)
  const [query, setQuery] = useState('')
  const dragged = useRef('')
  const focus = useRef(null)
  const cards = data.cards ?? empty
  const targets = data.botTargets ?? empty
  const defaultExecution = data.defaultExecution ?? { mode: 'manual' }
  const sessionAvailable = data.sessionAvailable !== false
  const selected = cards.find(item => item.id === active)
  const backlog = cards.filter(item => item.column === 'todo' && !item.archivedAt && !item.external && !item.pendingAction)
  const execute = (endpoint, payload) => mutate(endpoint, payload)
  const start = (card, execution) => void execute('start', { id: card.id, revision: card.revision, expectedExecution: execution })
  const reorder = (id, destination) => {
    const index = backlog.findIndex(item => item.id === id)
    if (saving || index < 0 || destination < 0 || destination >= backlog.length || index === destination) return
    const ids = backlog.map(item => item.id)
    const [item] = ids.splice(index, 1)
    ids.splice(destination, 0, item)
    void execute('reorder', { revision: data.revision, ids })
  }
  const clearDrag = () => { dragged.current = '' }
  const queryText = query.trim().toLocaleLowerCase()
  const shown = queryText ? cards.filter(item => item.title.toLocaleLowerCase().includes(queryText)) : cards
  const visible = id => shown.filter(item => item.column === id && !item.archivedAt && (!needsMe || item.waitForUser || item.column === 'review'))
  const emptyBoard = !cards.some(item => !item.archivedAt)
  const archived = includeArchived ? shown.filter(item => item.archivedAt) : []
  const body = <div className="mek-project-board-content" ref={focus}>
    <div className="mek-project-board-toolbar">
      <button type="button" data-primary onClick={() => { select(''); setSettings(false); setCreate(true) }}>{label('New card', '新建卡片')}</button>
      <button type="button" aria-expanded={settings} onClick={() => {
        select(''); setCreate(false); setSettings(value => !value)
      }}>{label('Board settings', '看板设置')}</button>
      <button type="button" onClick={() => expand(!expanded)}>{expanded ? label('Close expanded board', '收起看板') : label('Expand board', '展开看板')}</button>
      <button type="button" onClick={refresh}>{label('Refresh', '刷新')}</button>
    </div>
    {error && <p role="alert" className="mek-project-board-error">{error}</p>}
    {settings ? <BoardSettings board={data} targets={targets} saving={saving} execute={execute} close={() => setSettings(false)} />
      : create ? <CardForm mode="create" cards={cards} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable} sessionId={sessionId} saving={saving} execute={execute} close={() => setCreate(false)} />
      : selected ? <CardDetails key={selected.id} card={selected} cards={cards} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable} saving={saving}
        execute={execute} openSession={openSession} openBotTask={openBotTask} select={select} back={() => {
          select('')
          requestAnimationFrame(() => focus.current?.querySelector(`[data-board-card="${CSS.escape(selected.id)}"] button`)?.focus())
        }} />
        : <>
          <div className="mek-project-board-toolbar">
            <input type="search" aria-label={label('Find a card', '查找卡片')} placeholder={label('Find a card', '查找卡片')} value={query} onChange={event => setQuery(event.target.value)} />
            <button type="button" aria-pressed={needsMe} onClick={() => toggleNeedsMe(!needsMe)}>{label('Needs me', '需要我')}</button>
            {cards.some(item => item.archivedAt) && <button type="button" aria-pressed={includeArchived} onClick={() => toggleArchived(!includeArchived)}>{label('Archived', '已归档')}</button>}
          </div>
          {emptyBoard && <p className="mek-project-board-muted">{label('Add a card to plan work for this project.', '新建卡片，安排这个项目的工作。')}</p>}
          <div className="mek-project-board-columns">
            {columns.map(([id, en, zh]) => {
              const items = visible(id)
              return <section aria-label={label(en, zh)} data-board-column={id} key={id}>
                <h2>{label(en, zh)} <span>{items.length}</span></h2>
                {items.map(item => {
                  const index = backlog.indexOf(item)
                  const { effective } = executionFor(item, defaultExecution)
                  return <Card key={item.id} item={item} busy={saving} select={() => select(item.id)}
                    draggable={index >= 0} startBlocked={!executionReady(effective, targets, sessionAvailable)} start={() => start(item, effective)}
                    execution={id === 'todo' && !item.external ? executionLabel(effective, targets, true) : undefined} endDrag={clearDrag}
                    shift={index >= 0 && backlog.length > 1 ? { earlier: index > 0, later: index + 1 < backlog.length, move: delta => reorder(item.id, index + delta) } : null}
                    drag={(event, id) => { dragged.current = id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id) }}
                    drop={event => { event.preventDefault(); event.stopPropagation(); if (dragged.current) reorder(dragged.current, index); clearDrag() }} />
                })}
              </section>
            })}
          </div>
          {renderTimeline?.(data)}
          {includeArchived && <section className="mek-project-board-archived"><h2>{label('Archived cards', '已归档卡片')}</h2>
            {archived.map(item => <Card key={item.id} item={item} select={() => select(item.id)} />)}
          </section>}
        </>}
  </div>
  return expanded ? <Expand close={() => expand(false)}>{body}</Expand> : body
}

export function BoardPanel({ sessionId, projectId, getEvents, openSession, openBotTask, renderTimeline }) {
  const projects = useProjects(sessionId, projectId)
  const board = useBoard(projects.chosen, getEvents)
  return <section className="mek-project-board" aria-label={label('Project board', '项目看板')}>
    <style>{styles}</style>
    {projects.failure && <p role="alert">{projects.failure} <button type="button" onClick={projects.retry}>{label('Retry', '重试')}</button></p>}
    {projects.state ? <>
      <label className="mek-project-board-project">{label('Project', '项目')}
        <select value={projects.chosen} onChange={event => projects.choose(event.target.value)}>
          <option value="">{label('Select a project', '选择项目')}</option>
          {projects.state.projects.map(project => <option key={project.id} value={project.id}>{project.title}</option>)}
        </select>
      </label>
      {!projects.chosen && <p className="mek-project-board-muted">{projects.state.projects.length
        ? label('Select a project to open its board.', '选择一个项目打开看板。')
        : label('Create a workspace in DSH to use its project board.', '请先在 DSH 中创建工作区，再使用项目看板。')}</p>}
      {projects.chosen && !board.snapshot && (board.error ? <p role="alert">{board.error} <button type="button" onClick={board.refresh}>{label('Retry', '重试')}</button></p>
        : <p role="status">{label('Loading board…', '正在加载看板…')}</p>)}
      {board.snapshot && <ProjectCards key={projects.chosen} data={board.snapshot}
        sessionId={projects.state.projectId === projects.chosen ? sessionId : undefined} tools={board} openSession={openSession} openBotTask={openBotTask} renderTimeline={renderTimeline} />}
    </> : !projects.failure && <p role="status">{label('Loading projects…', '正在加载项目…')}</p>}
  </section>
}
