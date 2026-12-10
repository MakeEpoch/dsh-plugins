import React, { useLayoutEffect, useRef } from 'react'
import { executionFor } from './execution.js'
import { label } from './locale.js'
import { completedStyles } from './completed-style.js'

const pageSize = 12

function executor(card, targets, defaultExecution) {
  const { effective } = executionFor(card, defaultExecution)
  if (effective.mode === 'session') return label('DSH session', 'DSH 会话')
  if (effective.mode !== 'bot') return label('Manual', '手动处理')
  const target = targets.find(candidate => candidate.id === effective.target)
  return target?.workers?.find(worker => worker.id === effective.worker)?.title ?? target?.title ?? 'Bot'
}

export function CompletedCards({ cards, query, setQuery, page, setPage, select, close, returnId, targets = [], defaultExecution }) {
  const dialog = useRef(null)
  const list = useRef(null)
  const pendingFocus = useRef(returnId)
  const lastView = useRef({ page, query })
  const term = query.trim().toLocaleLowerCase()
  const matches = cards.filter(card => !term || card.title.toLocaleLowerCase().includes(term))
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const current = Math.max(0, Math.min(page, pages - 1))
  const start = current * pageSize
  const visible = matches.slice(start, start + pageSize)

  useLayoutEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  useLayoutEffect(() => {
    if (pendingFocus.current) {
      const index = matches.findIndex(card => card.id === pendingFocus.current)
      if (index >= 0) {
        const targetPage = Math.floor(index / pageSize)
        if (page !== targetPage) {
          setPage(targetPage)
          return
        }
        const row = list.current.querySelector(`[data-history-card="${CSS.escape(pendingFocus.current)}"]`)
        row?.focus({ preventScroll: true })
        row?.scrollIntoView({ block: 'nearest' })
      }
      pendingFocus.current = undefined
    } else if (lastView.current.page !== page || lastView.current.query !== query) {
      list.current.scrollTop = 0
    }
    lastView.current = { page, query }
    if (page !== current) setPage(current)
  }, [page, current, query, cards, setPage])

  const title = label('Completed cards', '已完成卡片')
  return <dialog ref={dialog} className="mek-board-completed" aria-label={title}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); close() }}>
    <style>{completedStyles}</style>
    <header className="mek-completed-head">
      <h2>{title}<span>{cards.length}</span></h2>
      <button type="button" aria-label={label('Close completed cards', '关闭已完成卡片')} title={label('Close', '关闭')} onClick={close}>×</button>
    </header>
    <div className="mek-completed-search">
      <input type="search" autoFocus aria-label={label('Search completed cards', '搜索已完成卡片')} placeholder={label('Search completed cards', '搜索已完成卡片')}
        value={query} onChange={event => { setQuery(event.target.value); setPage(0) }} />
    </div>
    <div className="mek-completed-list" ref={list}>
      {visible.map(card => <button type="button" key={card.id} data-history-card={card.id} onClick={() => select(card.id)}>
        <span className="mek-completed-title">{card.title}</span><small>{executor(card, targets, defaultExecution)}</small>
      </button>)}
      {!visible.length && <p role="status">{term ? label('No matching cards', '没有符合条件的卡片') : label('No completed cards', '暂无已完成卡片')}</p>}
    </div>
    <footer className="mek-completed-pages">
      <span aria-live="polite">{matches.length ? label(`${start + 1}–${start + visible.length} of ${matches.length}`, `第 ${start + 1}–${start + visible.length} 张，共 ${matches.length} 张`) : label('0 cards', '共 0 张')}</span>
      <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>{label('Previous page', '上一页')}</button>
      <button type="button" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>{label('Next page', '下一页')}</button>
    </footer>
  </dialog>
}
