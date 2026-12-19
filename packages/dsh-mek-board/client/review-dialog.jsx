import React, { useLayoutEffect, useRef, useState } from 'react'
import { label } from './locale.js'
import { opensReviewDialog } from './review-dialog.js'

export { opensReviewDialog }

function lines(items) {
  return items?.map((item, index) => <li key={index}>{typeof item === 'string' ? item : item.label ?? item.path}</li>)
}

export function ReviewDialog({ card, draft, saving, error, execute, close, openSession, openBotTask }) {
  const dialogue = useRef(null)
  const body = useRef(null)
  const sending = useRef(false)
  const report = card.report
  const canReview = card.external !== true && !card.pendingAction
  const [restored] = useState(() => canReview && draft?.read())
  const [feedback, setFeedback] = useState(restored?.feedback ?? '')
  const [editing, setEditing] = useState(Boolean(restored?.editing))
  const returning = canReview && editing
  const sourceTask = card.external === true && card.targetId && openBotTask
  const ready = Boolean(report?.summary?.trim() && report?.evidence?.trim())
  useLayoutEffect(() => {
    const node = dialogue.current
    if (!node.open) node.showModal()
    return () => { if (node.open) node.close() }
  }, [])
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0
    dialogue.current?.querySelector?.(returning ? 'textarea' : 'h2')?.focus({ preventScroll: true })
  }, [returning])
  const change = (editing, value = feedback) => {
    setEditing(editing)
    setFeedback(value)
    if (value) draft?.save({ editing, feedback: value })
    else draft?.clear()
  }
  const finish = async (endpoint, values) => {
    if (saving || sending.current) return
    sending.current = true
    const base = { id: card.id, revision: card.revision, ...(card.botVersion !== undefined && { botVersion: card.botVersion }) }
    try {
      if (await execute(endpoint, { ...base, ...values })) {
        draft?.clear()
        close()
      }
    } finally {
      sending.current = false
    }
  }
  const submit = event => {
    event.preventDefault()
    if (returning && feedback.trim()) return finish('return', { feedback: feedback.trim() })
  }
  return <dialog className="mek-board-review" ref={dialogue} aria-labelledby="mek-board-review-title"
    onCancel={event => { event.preventDefault(); event.stopPropagation(); if (!saving && !sending.current) close() }}>
    <header className="mek-board-review-head">
      <div>
        <div className="mek-board-detail-state"><span data-column="review">{returning ? label('Request changes', '打回修改') : label('Review', '待验收')}</span></div>
        <h2 id="mek-board-review-title" tabIndex={-1}>{card.title}</h2>
      </div>
      <button type="button" data-review-action="cancel" disabled={saving} aria-label={label('Close', '关闭')} onClick={close}>×</button>
      {error && <p role="alert" className="mek-project-board-error">{error}</p>}
    </header>
    <form className="mek-board-review-form" onSubmit={submit}>
      <div className="mek-board-review-body" ref={body}>
        {returning ? <>
          <label>{label('Reason for changes', '打回原因')}
            <textarea required maxLength={8000} rows={5} value={feedback} disabled={saving}
              placeholder={label('What needs to change?', '说明哪里需要修改，或还缺少什么')}
              onChange={event => change(true, event.target.value)} />
          </label>
          {restored && <small>{label('Draft restored', '已恢复草稿')}</small>}
        </> : <>
          {draft?.changed() && <p role="status">{label('The result changed. Review this version again.', '任务结果已更新，请查看最新交付。')}</p>}
          {report && <section className="mek-board-detail-section mek-board-detail-result">
            <h3>{label('Result', '交付结果')}</h3>
            {report.summary && <p>{report.summary}</p>}
            {report.evidence && <div><h4>{label('Evidence', '验证依据')}</h4><p>{report.evidence}</p></div>}
            {report.artifacts?.length > 0 && <div><h4>{label('Artifacts', '交付物')}</h4><ul>{lines(report.artifacts)}</ul></div>}
          </section>}
          {canReview && !ready && <p role="status">{label('Incomplete report. Request changes to get the missing result or evidence.', '交付结果或验证依据不完整，请打回补充。')}</p>}
          {card.criteria?.length > 0 && <section className="mek-board-detail-section">
            <h3>{label('Acceptance criteria', '验收要求')}</h3><ul>{lines(card.criteria)}</ul>
          </section>}
          {card.executionSessionId && openSession && <button type="button" onClick={() => openSession(card.executionSessionId)}>{label('Open execution conversation', '查看执行会话')}</button>}
          {card.pendingAction && !card.external && <p className="mek-board-detail-notice">{label('A review is still waiting to be confirmed.', '有一项验收操作还没确认完成。')}</p>}
        </>}
      </div>
      <footer key={String(returning)} className="mek-board-review-actions">
        {returning ? <>
          <button type="button" disabled={saving} onClick={() => change(false)}>{label('Back', '返回')}</button>
          <button type="submit" data-review-action="return" data-primary disabled={saving || !feedback.trim()}>{label('Send for revision', '打回并继续修改')}</button>
        </> : <>
          {sourceTask && <button type="button" data-primary onClick={() => openBotTask(card.targetId, card.sourceId ?? card.id.replace(/^bot:/, ''), true)}>{label('Review in Bot', '验收')}</button>}
          {card.pendingAction && !card.external && <button type="button" data-primary disabled={saving} onClick={() => finish(card.pendingAction)}>{label('Retry pending action', '重试待确认操作')}</button>}
          {canReview && <>
            <button type="button" data-review-action="return" disabled={saving} onClick={() => change(true)}>{label('Request changes', '打回')}</button>
            <button type="button" data-review-action="accept" data-primary disabled={saving || !ready}
              onClick={() => ready && finish('accept', { humanApproval: true })}>{label('Approve', '通过')}</button>
          </>}
        </>}
      </footer>
    </form>
  </dialog>
}
