import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { boardTopic, mergeBoardEvent, newestBoard, request } from './api.js'
import { styles } from './style.js'
import { detailStyles } from './detail-style.js'
import { formStyles } from './form-style.js'
import { changeExecution, executionFor, executionReady } from './execution.js'

import { CompletedCards } from './completed.jsx'
import { label } from './locale.js'
import { readRepeat, RepeatDetails, RepeatFields, repeatLabel } from './repeat.jsx'
import { columnCounts, projectCounts } from './counts.js'
import { opensReviewDialog } from './review-dialog.js'
import { ReviewDialog } from './review-dialog.jsx'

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

function phaseLabel(card) {
  const labels = {
    cancelled: ['Cancelled', '已取消'],
    needs_report: ['Report needed', '待补报告'], blocked: ['Blocked', '遇到阻塞'], failed: ['Failed', '执行失败'],
    unknown: ['Check outcome', '结果待核对'], final_review: ['Final review', '待总验收'], needs_decision: ['Decision needed', '等待决策'],
    paused: ['Paused', '已暂停'], queued: ['Queued', '等待执行'], waiting: ['Waiting on prerequisites', '等待前置任务'],
    waiting_approval: ['Approval needed', '等待授权'], waiting_secret: ['Secure input needed', '等待安全凭据'], waiting_browser: ['Browser handover', '等待浏览器交接'],
  }
  const value = labels[card.phase]
  return value && label(...value)
}

function useProjects(sessionId, preferred) {
  const pending = useRef()
  const refreshCounts = () => {
    pending.current?.abort()
    const ctl = new AbortController()
    pending.current = ctl
    void request('projects', sessionId ? { sessionId } : {}, ctl.signal).then(value => {
      if (ctl.signal.aborted) return
      setState(value)
      choose(previous => value.projects.some(item => item.id === previous) ? previous : value.projectId ?? '')
    }).catch(() => {
      if (!ctl.signal.aborted) setState(previous => previous && { ...previous, projects: previous.projects.map(item => ({ ...item, review: null, todo: null })) })
    })
  }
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
    return () => { controller.abort(); pending.current?.abort() }
  }, [sessionId, preferred, attempt])
  return { state, chosen, choose, refreshCounts, failure, retry: () => retry(value => value + 1) }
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
    onCancel={event => { if (event.target === event.currentTarget) { event.preventDefault(); event.stopPropagation(); close() } }}>{children}</dialog>
}

const actions = {
  create: ['Create card', '创建卡片'],
  edit: ['Edit card', '编辑卡片'],
  submit: ['Submit for review', '提交验收'],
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
  return <form className="mek-project-board-form mek-board-editor" onSubmit={submit} aria-label={label('Board settings', '看板设置')}>
    <header className="mek-board-editor-head">
      <h2>{label('Board settings', '看板设置')}</h2>
      <p>{label('Cards that inherit this project’s settings use this executor when they start.', '继承项目设置的卡片在开始时使用这里的执行方式。')}</p>
    </header>
    <div className="mek-board-field-stack"><ExecutionSelect value={value} update={setValue} targets={targets} sessionAvailable={board.sessionAvailable} /></div>
    <footer className="mek-project-board-actions mek-board-form-footer">
      <button type="button" disabled={saving} onClick={close}>{label('Cancel', '取消')}</button>
      <button type="submit" disabled={saving || !executionReady(value, targets, board.sessionAvailable)} data-primary>{label('Save settings', '保存设置')}</button>
    </footer>
  </form>
}

function CardForm({ draft, mode, card, cards, targets, defaultExecution, sessionAvailable, sessionId, saving, execute, close }) {
  const edit = mode === 'edit' || mode === 'create'
  const [saved] = useState(() => draft.read())
  const [execution, setExecution] = useState(() => saved?.execution ?? executionFor(card, defaultExecution).configured)
  const effective = execution.mode === 'inherit' ? defaultExecution : execution
  const requestId = useRef(saved?.requestId)
  const fields = useRef(saved ?? {})
  const keep = patch => {
    fields.current = { ...fields.current, ...patch }
    draft.save(fields.current)
  }
  const remember = event => {
    const { name, value, type, checked } = event.target
    if (!name) return
    if (name === 'dependency') keep({ dependencies: new FormData(event.currentTarget).getAll(name) })
    else keep({ [name]: type === 'checkbox' ? checked : value })
  }
  const discard = () => { draft.clear(); close() }
  const dependencyChoices = cards.filter(item => item.id !== card?.id && !item.external &&
    (!item.archivedAt || item.column === 'done' || card?.dependencies?.includes(item.id)))
  const submit = async event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    let payload
    if (edit) {
      if (mode === 'create' && !requestId.current) { requestId.current = crypto.randomUUID(); keep({ requestId: requestId.current }) }
      payload = {
        title: String(form.get('title')).trim(),
        instruction: String(form.get('instruction')).trim(),
        criteria: lines(String(form.get('criteria'))),
        dependencies: form.getAll('dependency'),
        attachments: lines(String(form.get('attachments'))),
        execution, repeat: readRepeat(form),
        ...(mode === 'create' ? { requestId: requestId.current, ...(sessionId ? { sessionId } : {}) } : {}),
      }
    } else {
      payload = { summary: String(form.get('summary')).trim(), evidence: String(form.get('evidence')).trim(), artifacts: lines(String(form.get('artifacts'))) }
    }
    if (await execute(mode, { ...(card ? { id: card.id, revision: card.revision, botVersion: card.botVersion } : {}), ...payload })) discard()
  }
  const unavailable = edit && !executionReady(execution, targets, sessionAvailable)
  const title = label(...actions[mode])
  const hasRequirements = Boolean(card?.criteria?.length || card?.attachments?.length || card?.dependencies?.length)
  return <form className="mek-project-board-form mek-board-editor" onChange={remember} onSubmit={submit} aria-label={title}>
    <header className="mek-board-editor-head"><h2>{title}</h2>
      {saved && <p>{label('Draft restored', '已恢复草稿')}</p>}
      {draft.changed() && <p role="status">{label('The card changed. Check the new version before continuing.', '卡片已更新，未套用旧草稿，请核对新版本。')}</p>}
    </header>
    {edit ? <>
      <div className="mek-board-field-stack">
        <label>{label('Card title', '卡片标题')}<input autoFocus className="mek-board-title-field" name="title" required maxLength={240} defaultValue={saved?.title ?? card?.title} /></label>
        <label>{label('Instructions', '任务说明')}<textarea name="instruction" rows={3} defaultValue={saved?.instruction ?? card?.instruction} /></label>
      </div>
      <div className="mek-board-field-pair">
        <div className="mek-board-field-stack"><ExecutionSelect value={execution} update={value => { setExecution(value); keep({ execution: value }) }} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable} inherit /></div>
        <div className="mek-board-field-stack"><RepeatFields draft={saved} initial={card?.repeat} canAutoStart={effective.mode !== 'manual' && executionReady(effective, targets, sessionAvailable)} /></div>
      </div>
      <details className="mek-board-extra-fields" open={(hasRequirements || saved?.criteria || saved?.attachments || saved?.dependencies?.length) ? true : undefined}>
        <summary>{label('Acceptance criteria, inputs & prerequisites', '验收要求、材料与前置任务')}</summary>
        <div className="mek-board-field-stack">
          <label>{label('Acceptance criteria', '验收要求')}<textarea name="criteria" rows={2} defaultValue={saved?.criteria ?? card?.criteria?.join('\n')}
            placeholder={label('One requirement per line', '每行一项要求')} /></label>
          <label>{label('Input references', '输入引用')}<textarea name="attachments" rows={2} defaultValue={saved?.attachments ?? card?.attachments?.join('\n')}
            placeholder={label('One file path or reference per line', '每行一个文件路径或引用')} /></label>
          {dependencyChoices.length > 0 && <fieldset className="mek-board-dependencies">
            <legend>{label('Prerequisite cards', '前置卡片')}</legend>
            <div>{dependencyChoices.map(item => <label key={item.id}><input type="checkbox" name="dependency" value={item.id}
              defaultChecked={(saved?.dependencies ?? card?.dependencies)?.includes(item.id)} /><span>{item.title}
                {item.phase === 'cancelled' && label(' (cancelled, remove or replace)', '（已取消，请移除或替换）')}</span></label>)}</div>
          </fieldset>}
        </div>
      </details>
      {sessionId && mode === 'create' && <small className="mek-project-board-muted">{label('Links to this conversation', '关联当前会话')}</small>}
    </> : <div className="mek-board-field-stack">
      <label>{label('Result summary', '结果摘要')}<textarea autoFocus required name="summary" rows={3} defaultValue={saved?.summary} /></label>
      <label>{label('Evidence reviewed', '验证依据')}<textarea required name="evidence" rows={3} defaultValue={saved?.evidence} /></label>
      <label>{label('Artifacts', '交付物')}<textarea name="artifacts" rows={2} defaultValue={saved?.artifacts} placeholder={label('One reference per line', '每行一份交付物引用')} /></label>
    </div>}
    <footer className="mek-project-board-actions mek-board-form-footer">
      <button type="button" disabled={saving} onClick={discard}>{label('Discard draft', '放弃草稿')}</button>
      <button type="button" disabled={saving} onClick={close}>{label('Back', '返回')}</button>
      <button type="submit" disabled={saving || unavailable} data-primary>{mode === 'edit' ? label('Save changes', '保存修改') : title}</button>
    </footer>
  </form>
}

function CardHistory({ card }) {
  if (!card.history?.length) return null
  return <details className="mek-project-board-history">
    <summary>{label('Card history', '卡片记录')} · {card.history.length}</summary>
    <ol>{[...card.history].reverse().map((entry, index) => <li key={entry.id ?? index}>
      <strong>{status(entry.column ?? entry.to) || ({
        created: label('Created', '新增'), edited: label('Edited', '编辑'), archived: label('Archived', '归档'), cancelled: label('Cancelled', '已取消'),
        repeated: label('Created next occurrence', '已生成下一期'), 'repeat-stopped': label('Stopped repeating', '已停止重复'),
        'repeat-paused': label('Repeat paused', '重复已暂停'), 'auto-start-failed': label('Automatic start failed', '自动开始失败'),
        started: label('Started', '开工'), submitted: label('Submitted', '提交'), returned: label('Returned', '打回'), accepted: label('Accepted', '验收'),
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

function CardDetails({ draftFor, projectId, review, card, cards, targets, defaultExecution, sessionAvailable, saving, execute, openSession, openBotTask, select, back, fromHistory }) {
  const [editing, setEditing] = useState(() => {
    const mode = card.column === 'todo' ? 'edit' : card.column === 'doing' ? 'submit' : null
    return mode && draftFor(projectId, mode, card).read() ? { mode, card } : null
  })
  const action = (mode, primary = false) => <button type="button" disabled={saving} data-primary={primary || undefined}
    onClick={() => setEditing({ mode, card })}>{label(...actions[mode])}</button>
  const dependencies = card.dependencies?.flatMap(id => cards.find(item => item.id === id) ?? [])
  const external = card.external === true
  const canChange = !external && !card.archivedAt && !card.pendingAction && !editing
  const { configured, effective } = executionFor(card, defaultExecution)
  const move = endpoint => void execute(endpoint, { id: card.id, revision: card.revision,
    ...(endpoint === 'start' && !card.pendingAction ? { expectedExecution: effective } : {}),
  })
  const startBlocked = !executionReady(effective, targets, sessionAvailable)
  const sourceSession = card.originSessionId ?? card.sessionId
  const target = external ? card.targetId : card.bot?.target
  const sourceTask = target && (external || (card.bot?.id && phaseLabel(card))) && openBotTask
  const executor = executionLabel(effective, targets, card.column === 'todo')
  const report = card.report
  return <article className="mek-project-board-detail" data-board-detail={card.id}>
    <header className="mek-board-detail-heading">
      <button type="button" className="mek-board-detail-back" onClick={back}>
        <span aria-hidden="true">←</span> {fromHistory ? label('Back to completed cards', '返回已完成卡片') : label('Back to board', '返回看板')}
      </button>
      <div className="mek-board-detail-state"><span data-column={card.column}>{phaseLabel(card) || status(card.column)}</span>
        {card.archivedAt && <span>{label('Archived', '已归档')}</span>}</div>
      <h2 tabIndex={-1}>{card.title}</h2>
      <div className="mek-board-detail-owner">
        <span>{label('Execution', '执行方式')}</span><strong>{executor}</strong>
        {!external && configured.mode === 'inherit' && <span>· {label('Project default', '项目默认')}</span>}
      </div>
      <div className="mek-project-board-actions mek-board-detail-controls">
        {sourceTask && <button type="button" data-primary aria-label={label('Open Bot tasks', '查看 Bot 任务')}
          onClick={() => openBotTask(target, card.bot?.id ?? card.sourceId ?? card.id.replace(/^bot:/, ''))}>
          {label('Open task in Bot', '在 Bot 中打开任务')} <span aria-hidden="true">↗</span>
        </button>}
        {card.pendingAction && !external && <button type="button" data-primary disabled={saving} onClick={() => move(card.pendingAction)}>{label('Retry pending action', '重试待确认操作')}</button>}
        {canChange && card.column === 'todo' && <>
          <button type="button" disabled={saving || startBlocked || card.blockedBy?.length > 0} data-primary onClick={() => move('start')}>{label('Start', '开始')}</button>
          {action('edit')}
        </>}
        {canChange && card.column === 'doing' && effective.mode !== 'bot' && action('submit', true)}
        {canChange && card.column === 'review' && <button type="button" data-primary disabled={saving} onClick={review}>{label('Review result', '验收结果')}</button>}
        {card.executionSessionId && <button type="button" className="mek-board-detail-link" onClick={() => openSession(card.executionSessionId)}>
          {label('Open execution conversation', '查看执行会话')} <span aria-hidden="true">↗</span>
        </button>}
        {sourceSession && sourceSession !== card.executionSessionId && <button type="button" className="mek-board-detail-link" onClick={() => openSession(sourceSession)}>
          {label('Open source conversation', '查看原会话')} <span aria-hidden="true">↗</span>
        </button>}
      </div>
      {canChange && card.column === 'todo' && card.blockedBy?.length > 0 && <p className="mek-board-detail-notice">
        {dependencies?.some(item => item.phase === 'cancelled')
          ? label('Edit the card to remove or replace cancelled prerequisites', '请编辑卡片，移除或替换已取消的前置任务')
          : label('Waiting for prerequisites', '等待前置任务')} · {card.blockedBy.map(item => item.title).join('、')}
      </p>}
      {canChange && card.column === 'todo' && startBlocked && <p className="mek-board-detail-notice">
        {label('Choose an available executor to start this card.', '请编辑卡片，选择可用的执行方式。')}
      </p>}
    </header>
    {editing && <CardForm draft={draftFor(projectId, editing.mode, editing.card)} key={editing.mode} mode={editing.mode} card={editing.card} cards={cards} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable}
      saving={saving} execute={execute} close={() => setEditing(null)} />}
    {card.decision && !external && !card.pendingAction && <CardQuestion key={card.decision.id} card={card} saving={saving} execute={execute} />}
    {report && (report.summary || report.evidence || report.artifacts?.length > 0) && <section className="mek-board-detail-section mek-board-detail-result">
      <h3>{label('Result', '交付结果')}</h3>
      {report.summary && <p>{report.summary}</p>}
      {report.evidence && <div><h4>{label('Evidence', '验证依据')}</h4><p>{report.evidence}</p></div>}
      {report.artifacts?.length > 0 && <div><h4>{label('Artifacts', '交付物')}</h4>
        <ul>{report.artifacts.map((item, index) => <li key={index}>{typeof item === 'string' ? item : item.label ?? item.path}</li>)}</ul></div>}
    </section>}
    {(card.checks ?? report?.checks)?.map((check, i) => <section className="mek-board-detail-section" key={i}><h3>{check.criterion}</h3><p>{check.evidence}</p></section>)}
    {card.instruction && card.instruction !== card.title && <section className="mek-board-detail-section">
      <h3>{label('Instructions', '任务说明')}</h3><p>{card.instruction}</p>
    </section>}
    {card.criteria?.length > 0 && <section className="mek-board-detail-section">
      <h3>{label('Acceptance criteria', '验收要求')}</h3><ul>{card.criteria.map((item, index) => <li key={index}>{item}</li>)}</ul>
    </section>}
    {dependencies?.length > 0 && <section className="mek-board-detail-section">
      <h3>{label('Prerequisites', '前置任务')}</h3><ul>{dependencies.map(item => <li key={item.id}>{item.title} · {phaseLabel(item) || status(item.column)}</li>)}</ul>
    </section>}
    {card.attachments?.length > 0 && <section className="mek-board-detail-section">
      <h3>{label('Inputs', '输入引用')}</h3><ul>{card.attachments.map(item => <li key={item}>{item}</li>)}</ul>
    </section>}
    <RepeatDetails card={card} select={select} saving={saving} stop={() => move('stop-repeat')} />
    <CardHistory card={card} />
    {canChange && ['todo', 'done'].includes(card.column) && <footer className="mek-board-detail-footer">
      <button type="button" className="mek-board-detail-link" disabled={saving} onClick={() => move('archive')}>
        {card.repeat ? label('Archive and stop repeating', '归档并停止重复') : label('Archive', '归档')}
      </button>
    </footer>}
  </article>
}

function Card({ item, select, selected, draggable, drag, drop, endDrag, shift, busy, start, startBlocked, execution, popup }) {
  const attention = phaseLabel(item) || (item.waitForUser || item.decision ? label('Needs your answer', '等你回复')
    : item.blockedBy?.length ? label('Waiting on prerequisites', '等待前置任务') : '')
  return <article className="mek-project-board-card" data-board-card={item.id} data-selected={selected || undefined}
    draggable={draggable} onDragStart={draggable ? event => drag(event, item.id) : undefined}
    onDragEnd={endDrag} onDragOver={draggable ? event => event.preventDefault() : undefined}
    onDrop={draggable ? drop : undefined}>
    <button type="button" className="mek-project-board-card-title" aria-current={selected || undefined} aria-haspopup={popup ? 'dialog' : undefined} onClick={select}>{item.title}</button>
    <div className="mek-board-card-meta">
      {attention && <small className="mek-board-attention">{attention}</small>}
      {execution && <small>{execution}</small>}
      {item.repeat && <small>{repeatLabel(item.repeat)}</small>}
    </div>
    {draggable && <div className="mek-project-board-actions">
      <button type="button" disabled={busy || startBlocked || item.blockedBy?.length > 0} onClick={start}>{label('Start', '开始')}</button>
      {shift && <>
        <button type="button" aria-label={label('Move earlier', '向前移动')} disabled={!shift.earlier || busy} onClick={() => shift.move(-1)}>↑</button>
        <button type="button" aria-label={label('Move later', '向后移动')} disabled={!shift.later || busy} onClick={() => shift.move(1)}>↓</button>
      </>}
    </div>}
  </article>
}

const toolPaths = {
  settings: 'M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  collapse: 'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5',
  refresh: 'M20 7v5h-5M4.8 9a7.5 7.5 0 0 1 12.6-3L20 9M4 17v-5h5m10.2 3a7.5 7.5 0 0 1-12.6 3L4 15',
}
function ToolButton({ name, icon, onClick, pressed }) {
  return <button type="button" className="mek-board-tool" aria-label={name} title={name} aria-expanded={pressed} onClick={onClick}>
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={toolPaths[icon]} /></svg>
  </button>
}

const donePreviewSize = 6
function recentTime(card) {
  const raw = card.acceptedAt ?? card.history?.findLast(event => event.event === 'accepted')?.at ?? card.updatedAt ?? card.createdAt
  return (typeof raw === 'number' ? raw : Date.parse(raw)) || 0
}

function ProjectCards({ draftFor, data, initialCardId, sessionId, tools, openSession, openBotTask, renderTimeline, projectPicker, expanded, expand }) {
  const { error, saving, mutate, refresh } = tools
  const initialCard = data.cards?.find(item => item.id === initialCardId)
  const [active, select] = useState(() => initialCard && !opensReviewDialog(initialCard) ? initialCard.id : '')
  const [reviewId, setReviewId] = useState(() => opensReviewDialog(initialCard) ? initialCard.id : '')
  const [form, setForm] = useState('')
  const [includeArchived, toggleArchived] = useState(false)
  const [needsMe, toggleNeedsMe] = useState(false)
  const [query, setQuery] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [historyQuery, setHistoryQuery] = useState('')
  const [historyPage, setHistoryPage] = useState(0)
  const historyOrigin = useRef('')
  const historyButton = useRef(null)
  const beforeHistory = useRef(null)
  const dragged = useRef('')
  const root = useRef(null)
  const inspector = useRef(null)
  const returnTo = useRef(null)
  const cards = data.cards ?? empty
  const targets = data.botTargets ?? empty
  const defaultExecution = data.defaultExecution ?? { mode: 'manual' }
  const sessionAvailable = data.sessionAvailable !== false
  const selected = cards.find(item => item.id === active)
  const reviewCard = cards.find(item => item.id === reviewId)
  const backlog = cards.filter(card => card.column === 'todo' && !card.archivedAt && !card.external && !card.pendingAction)
  const scroller = () => root.current?.closest('.mek-board-expanded, .mek-project-board')
  const openCard = (id, fromList = false) => {
    if (fromList) {
      historyOrigin.current = ''
      returnTo.current = { id, scroll: scroller()?.scrollTop ?? 0 }
    }
    select(id)
  }
  useLayoutEffect(() => {
    if (historyOpen || !active || !inspector.current) return
    inspector.current.scrollTop = 0
    inspector.current.focus({ preventScroll: true })
    const list = root.current.querySelector('.mek-board-list')
    const panel = scroller()
    if (panel && (!list?.getClientRects().length || inspector.current.getBoundingClientRect().top < panel.getBoundingClientRect().top)) panel.scrollTo(0, 0)
  }, [active, expanded, historyOpen])
  const back = () => {
    select('')
    if (historyOrigin.current) {
      setHistoryOpen(true)
      return
    }
    const target = returnTo.current
    requestAnimationFrame(() => {
      if (target) scroller()?.scrollTo(0, target.scroll)
      const card = target && root.current?.querySelector(`[data-board-card="${CSS.escape(target.id)}"] .mek-project-board-card-title`)
      const destination = card ?? root.current?.querySelector('input[type=search]')
      destination?.focus({ preventScroll: true })
    })
  }
  const reorder = (id, destination) => {
    const index = backlog.findIndex(item => item.id === id)
    if (saving || index < 0 || destination < 0 || destination >= backlog.length || index === destination) return
    const ids = backlog.map(item => item.id)
    ids.splice(destination, 0, ...ids.splice(index, 1))
    void mutate('reorder', { revision: data.revision, ids })
  }
  const openCount = cards.filter(card => !card.archivedAt && card.column !== 'done').length
  const completed = useMemo(() => cards.filter(card => !card.archivedAt && card.column === 'done')
    .sort((a, b) => recentTime(b) - recentTime(a)), [cards])
  const doneCount = completed.length
  const openHistory = () => {
    beforeHistory.current = { active, scroll: scroller()?.scrollTop ?? 0 }
    historyOrigin.current = ''
    setHistoryQuery(query)
    setHistoryPage(0)
    setHistoryOpen(true)
  }
  const closeHistory = () => {
    historyOrigin.current = ''
    setHistoryOpen(false)
    const previous = beforeHistory.current
    select(cards.some(card => card.id === previous?.active) ? previous.active : '')
    requestAnimationFrame(() => {
      if (previous) scroller()?.scrollTo(0, previous.scroll)
      const trigger = historyButton.current ?? root.current?.querySelector('input[type=search]')
      trigger?.focus({ preventScroll: true })
    })
  }
  const queryText = query.trim().toLocaleLowerCase()
  const matches = cards.filter(item => (!queryText || item.title.toLocaleLowerCase().includes(queryText)) &&
    (!needsMe || item.needsAttention || item.waitForUser || item.decision || item.column === 'review'))
  const archived = matches.filter(item => item.archivedAt)
  const live = matches.filter(item => !item.archivedAt)
  const noMatches = Boolean(queryText || needsMe) && !live.length && !(includeArchived && archived.length)
  const renderCard = item => {
    const index = backlog.indexOf(item)
    const { effective } = executionFor(item, defaultExecution)
    const executor = effective.mode === 'manual' && item.column === 'done' ? '' : executionLabel(effective, targets, item.column === 'todo')
    const review = opensReviewDialog(item)
    return <Card key={item.id} item={item} busy={saving} selected={item.id === active} popup={review} execution={executor}
      select={() => review ? setReviewId(item.id) : openCard(item.id, true)}
      draggable={index >= 0} startBlocked={!executionReady(effective, targets, sessionAvailable)} start={() => void mutate('start', { id: item.id, revision: item.revision, expectedExecution: effective })}
      shift={index >= 0 && backlog.length > 1 ? { earlier: index > 0, later: index + 1 < backlog.length, move: delta => reorder(item.id, index + delta) } : null}
      drag={(event, id) => { dragged.current = id; event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', id) }}
      endDrag={() => { dragged.current = '' }}
      drop={event => { event.preventDefault(); if (dragged.current) reorder(dragged.current, index); dragged.current = '' }} />
  }
  const body = <div className="mek-project-board-content" ref={root} data-detail={Boolean(selected) || undefined}>
    <header className="mek-board-head">
      <div className="mek-board-project-identity">{projectPicker}
        <p className="mek-board-project-summary">{label(
          `${openCount} open · ${doneCount} completed`,
          `${openCount} 项未完成 · ${doneCount} 项已完成`
        )}</p>
      </div>
      <div className="mek-board-tools">
        <button type="button" data-primary onClick={() => { select(''); setForm('create') }}><span aria-hidden="true">＋ </span>{label('New card', '新建卡片')}</button>
        <ToolButton icon="settings" name={label('Board settings', '看板设置')} pressed={form === 'settings'} onClick={() => { select(''); setForm(form === 'settings' ? '' : 'settings') }} />
        <ToolButton icon={expanded ? 'collapse' : 'expand'} name={expanded ? label('Close expanded board', '收起看板') : label('Expand board', '展开看板')} onClick={() => expand(!expanded)} />
        <ToolButton icon="refresh" name={label('Refresh', '刷新')} onClick={refresh} />
      </div>
    </header>
    {error && <p role="alert" className="mek-project-board-error">{error}</p>}
    {form === 'settings' ? <BoardSettings board={data} targets={targets} saving={saving} execute={mutate} close={() => setForm('')} />
      : form === 'create' ? <CardForm draft={draftFor(data.projectId, 'create', undefined, sessionId)} mode="create" cards={cards} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable} sessionId={sessionId} saving={saving} execute={mutate} close={() => setForm('')} />
      : <>
        <div className="mek-board-filters">
          <input type="search" aria-label={label('Find a card', '查找卡片')} placeholder={label('Find a card', '查找卡片')} value={query}
            onChange={event => setQuery(event.target.value)} />
          <button type="button" aria-pressed={needsMe} onClick={() => toggleNeedsMe(!needsMe)}>{label('Needs me', '需要我')}</button>
          {cards.some(item => item.archivedAt) && <button type="button" aria-pressed={includeArchived} onClick={() => toggleArchived(!includeArchived)}>{label('Archived', '已归档')}</button>}
        </div>
        <div className="mek-board-workspace" data-selected={Boolean(selected)}>
          <div className="mek-board-list">
            {noMatches ? <div className="mek-board-empty" role="status">{label('No matching cards', '没有符合条件的卡片')} <button type="button" onClick={() => { setQuery(''); toggleNeedsMe(false) }}>{label('Clear filters', '清除筛选')}</button></div> :
            <div className="mek-project-board-columns">
              {columns.map(([id, en, zh]) => {
                const items = live.filter(item => item.column === id)
                if (id === 'done') items.sort((a, b) => recentTime(b) - recentTime(a))
                return <section aria-label={label(en, zh)} data-board-column={id} key={id}>
                  <h2><span className="mek-board-lane-title">{label(en, zh)}</span> <span className="mek-board-count">{items.length}</span></h2>
                  {(id === 'done' ? items.slice(0, donePreviewSize) : items).map(renderCard)}
                  {!items.length && <p className="mek-board-empty">{label('No cards', '暂无卡片')}</p>}
                  {id === 'done' && items.length > donePreviewSize && <button ref={historyButton} className="mek-board-more" type="button" aria-haspopup="dialog" onClick={openHistory}>
                    {label(`View all ${doneCount} completed cards`, `查看全部 ${doneCount} 张`)}
                  </button>}
                </section>
              })}
            </div>}
            {includeArchived && <section className="mek-project-board-archived"><h2>{label('Archived cards', '已归档卡片')} · {archived.length}</h2>{archived.map(renderCard)}</section>}
            {renderTimeline?.(data)}
          </div>
          {selected && <aside className="mek-board-inspector" ref={inspector} tabIndex={-1} aria-label={label('Card details', '卡片详情')}>
            <CardDetails draftFor={draftFor} projectId={data.projectId} review={() => setReviewId(selected.id)} key={selected.id} card={selected} cards={cards} targets={targets} defaultExecution={defaultExecution} sessionAvailable={sessionAvailable} saving={saving}
              execute={mutate} openSession={openSession} openBotTask={openBotTask} select={openCard} back={back} fromHistory={Boolean(historyOrigin.current)} />
          </aside>}
        </div>
      </>}
    {opensReviewDialog(reviewCard) && <ReviewDialog draft={draftFor(data.projectId, 'review', reviewCard)} key={JSON.stringify([reviewCard.id, reviewCard.botVersion, reviewCard.revision])} card={reviewCard}
      saving={saving} error={error} execute={mutate} close={() => setReviewId('')} openSession={openSession} openBotTask={openBotTask} />}
    {historyOpen && <CompletedCards cards={completed} targets={targets} defaultExecution={defaultExecution} query={historyQuery} setQuery={setHistoryQuery}
      page={historyPage} setPage={setHistoryPage} returnId={historyOrigin.current} close={closeHistory}
      select={id => { historyOrigin.current = id; setHistoryOpen(false); select(id) }} />}
  </div>
  return expanded ? <Expand close={() => expand(false)}>{body}</Expand> : body
}

const knownCount = value => Number.isInteger(value) && value >= 0 ? value : null
const projectCount = (project, snapshot) => snapshot?.projectId === project.id
  ? columnCounts(snapshot.cards)
  : { review: knownCount(project.review), todo: knownCount(project.todo) }
const countText = counts => counts.review === null || counts.todo === null ? '—' : `${counts.review}/${counts.todo}`
const projectMark = title => Array.from(title.trim())[0]?.toLocaleUpperCase() || '·'

function ProjectPicker({ listData, getEvents, chosen, snapshot, onChoose, refreshCounts }) {
  const [open, setOpen] = useState(false)
  const [live, setLive] = useState(null)
  const projects = useMemo(() => projectCounts(listData, live), [listData, live])
  const root = useRef(null)
  const list = useRef(null)
  const trigger = useRef(null)
  const listId = useId()
  const legendId = useId()
  const current = projects.find(project => project.id === chosen)
  useEffect(() => {
    if (!open) { setLive(null); return }
    const events = getEvents()
    if (events?.version !== 1 || !events.topicFamilies) return
    return events.subscribe('mek.board.counts', (event, data) => {
      if (event === 'counts') setLive(data)
      else if (event === 'lost' || event === 'unavailable') setLive({ counts: [] })
    })
  }, [open, getEvents])
  useEffect(() => {
    if (!open) return undefined
    const close = event => { if (!root.current?.contains(event.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  useLayoutEffect(() => {
    if (!open) return
    const options = list.current?.querySelectorAll('[role=option]') ?? []
    const selected = [...options].find(option => option.getAttribute('aria-selected') === 'true') ?? options[0]
    selected?.focus()
  }, [open])
  const choose = id => {
    onChoose(id)
    setOpen(false)
    trigger.current?.focus()
  }
  const onListKey = event => {
    const options = [...(list.current?.querySelectorAll('[role=option]') ?? [])]
    const index = options.indexOf(document.activeElement)
    const last = options.length - 1
    let next = -1
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = index < 0 ? 0 : Math.min(last, index + 1)
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = index < 0 ? last : Math.max(0, index - 1)
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); return }
    else if ((event.key === 'Enter' || event.key === ' ') && index >= 0) { event.preventDefault(); choose(options[index].dataset.projectId); return }
    else return
    event.preventDefault()
    options[next]?.focus()
  }
  return <div className="mek-project-board-project" ref={root}>
    <span>{label('Project', '项目')}</span>
    <button ref={trigger} type="button" className="mek-board-project-trigger" aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
      disabled={!projects.length} onClick={() => { if (!open) refreshCounts(); setOpen(value => !value) }}>
      <span className="mek-board-project-trigger-name">{current?.title || label('Select a project', '选择项目')}</span>
    </button>
    {open && projects.length > 0 && <div className="mek-board-project-pop">
      <p className="mek-board-project-caption" id={legendId}>{label('Review / to do', '审核 / 待办')}</p>
      <div ref={list} className="mek-board-project-grid" role="listbox" id={listId} aria-labelledby={legendId} onKeyDown={onListKey}>
        {projects.map(project => {
          const counts = projectCount(project, snapshot)
          const selected = project.id === chosen
          const spoken = counts.review === null || counts.todo === null
            ? label(`${project.title}, counts unavailable`, `${project.title}，数量暂不可用`)
            : label(`${project.title}, ${counts.review} to review, ${counts.todo} to do`, `${project.title}，审核 ${counts.review}，待办 ${counts.todo}`)
          return <button key={project.id} type="button" role="option" data-project-id={project.id} aria-selected={selected} className="mek-board-project-card"
            title={project.title} aria-label={spoken} onClick={() => choose(project.id)}>
            <span className="mek-board-project-mark" aria-hidden="true">{projectMark(project.title)}</span>
            <span className="mek-board-project-copy">
              <span className="mek-board-project-title">{project.title}</span>
              <span className="mek-board-project-count">{countText(counts)}</span>
            </span>
          </button>
        })}
      </div>
    </div>}
  </div>
}

export function BoardPanel({ draftFor, sessionId, projectId, cardId, getEvents, openSession, openBotTask, renderTimeline }) {
  const projects = useProjects(sessionId, projectId)
  const board = useBoard(projects.chosen, getEvents)
  const [expanded, expand] = useState(false)
  const projectPicker = projects.state && <ProjectPicker listData={projects.state} getEvents={getEvents} chosen={projects.chosen} snapshot={board.snapshot} onChoose={projects.choose} refreshCounts={projects.refreshCounts} />
  const content = <>
    {projects.failure && <p role="alert">{projects.failure} <button type="button" onClick={projects.retry}>{label('Retry', '重试')}</button></p>}
    {projects.state ? <>
      {!board.snapshot && projectPicker}
      {!projects.chosen && <p className="mek-project-board-muted">{projects.state.projects.length
        ? label('Select a project to open its board.', '选择一个项目打开看板。')
        : label('Create a workspace in DSH to use its project board.', '请先在 DSH 中创建工作区，再使用项目看板。')}</p>}
      {projects.chosen && !board.snapshot && (board.error ? <p role="alert">{board.error} <button type="button" onClick={board.refresh}>{label('Retry', '重试')}</button></p>
        : <p role="status">{label('Loading board…', '正在加载看板…')}</p>)}
      {board.snapshot && <ProjectCards draftFor={draftFor} initialCardId={projects.chosen === projectId ? cardId : undefined} key={projects.chosen} data={board.snapshot}
        sessionId={projects.state.projectId === projects.chosen ? sessionId : undefined} tools={{ ...board, refresh() { board.refresh(); projects.refreshCounts() } }} projectPicker={projectPicker} expanded={expanded} expand={expand} openSession={openSession} openBotTask={openBotTask} renderTimeline={renderTimeline} />}
    </> : !projects.failure && <p role="status">{label('Loading projects…', '正在加载项目…')}</p>}
  </>
  return <section className="mek-project-board" aria-label={label('Project board', '项目看板')}>
    <style>{styles + detailStyles + formStyles}</style>
    {content}
  </section>
}
