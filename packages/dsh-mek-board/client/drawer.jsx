import React, { useLayoutEffect, useRef, useState } from 'react'
import { label } from './locale.js'
import { styles } from './style.js'

const defaultWidth = 424
const storageKey = () => 'mek.board.drawerWidth:' + new URL('.', document.baseURI).pathname

function readWidth() {
  try {
    const saved = Number(localStorage.getItem(storageKey()))
    if (Number.isFinite(saved) && saved > 0) return saved
  } catch { /* Storage can be disabled. */ }
  return defaultWidth
}

function saveWidth(width) {
  try { localStorage.setItem(storageKey(), String(width)) } catch { /* Resizing still works in memory. */ }
}

export function BoardDrawer({ close, children }) {
  const ref = useRef(null)
  const drag = useRef(null)
  const [preferred, setPreferred] = useState(readWidth)
  const [maximum, setMaximum] = useState(() => document.documentElement.clientWidth)
  const minimum = Math.min(320, maximum)
  const clamp = value => Math.min(maximum, Math.max(minimum, Math.round(value)))
  const width = clamp(preferred)

  useLayoutEffect(() => {
    const node = ref.current
    node.showModal()
    const update = () => setMaximum(document.documentElement.clientWidth)
    update()
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('resize', update)
      node.close()
    }
  }, [])

  function begin(event) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, width, preferred }
  }

  function resize(event, finish = false) {
    const start = drag.current
    if (start?.id !== event.pointerId) return
    const next = clamp(start.width + start.x - event.clientX)
    setPreferred(next === start.width ? start.preferred : next)
    if (finish) {
      drag.current = null
      if (next !== start.width) saveWidth(next)
    }
  }

  function cancel(event) {
    if (drag.current?.id !== event.pointerId) return
    setPreferred(drag.current.preferred)
    drag.current = null
  }

  function keyDown(event) {
    const widths = { ArrowLeft: width + 32, ArrowRight: width - 32, Home: minimum, End: maximum }
    if (!Object.hasOwn(widths, event.key)) return
    event.preventDefault()
    const next = clamp(widths[event.key])
    setPreferred(next)
    saveWidth(next)
  }

  return <dialog className="mek-board-drawer" ref={ref} style={{ width }} aria-label={label('Project board drawer', '项目看板抽屉')}
    onCancel={event => { if (event.target === event.currentTarget) { event.preventDefault(); event.stopPropagation(); close() } }}>
    <style>{styles}</style>
    <header><strong>{label('Project board', '项目看板')}</strong>
      <button type="button" onClick={close} aria-label={label('Close project board', '关闭项目看板')}>×</button>
    </header>
    <div className="mek-board-drawer-grip" role="separator" tabIndex={0} aria-orientation="vertical"
      aria-label={label('Resize project board', '调整看板宽度')} title={label('Drag to resize the board', '拖动调整看板宽度')}
      aria-valuemin={minimum} aria-valuemax={maximum} aria-valuenow={width}
      onPointerDown={begin} onPointerMove={event => resize(event)} onPointerUp={event => resize(event, true)}
      onLostPointerCapture={cancel} onPointerCancel={cancel} onKeyDown={keyDown} />
    {children}
  </dialog>
}
