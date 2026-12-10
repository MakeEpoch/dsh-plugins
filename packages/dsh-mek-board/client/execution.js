const manual = Object.freeze({ mode: 'manual' })
const inherit = Object.freeze({ mode: 'inherit' })

export function executionFor(card, defaultExecution) {
  const configured = card?.execution ?? (card?.bot?.target
    ? { mode: 'bot', target: card.bot.target, ...(card.bot.worker ? { worker: card.bot.worker } : {}) }
    : card?.external ? { mode: 'bot', target: card.targetId } : card ? manual : inherit)
  return {
    configured,
    effective: card?.effectiveExecution ?? (configured.mode === 'inherit' ? defaultExecution ?? manual : configured),
  }
}

export function changeExecution(execution, field, value) {
  if (field === 'mode') return { mode: value }
  if (field === 'target') return { mode: 'bot', ...(value ? { target: value } : {}) }
  if (field === 'worker' && execution.mode === 'bot') {
    const { worker: _worker, ...rest } = execution
    return { ...rest, ...(value ? { worker: value } : {}) }
  }
  return execution
}

export function executionReady(execution, targets, sessionAvailable = true) {
  if (execution.mode === 'session') return sessionAvailable
  if (execution.mode !== 'bot') return true
  const target = targets.find(item => item.id === execution.target)
  return Boolean(target && (!execution.worker || target.workers?.some(worker => worker.id === execution.worker)))
}
