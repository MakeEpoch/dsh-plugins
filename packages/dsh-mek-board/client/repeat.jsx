import React, { useState } from 'react'
import { label } from './locale.js'

const weekdays = [
  ['Sunday', '周日'], ['Monday', '周一'], ['Tuesday', '周二'], ['Wednesday', '周三'],
  ['Thursday', '周四'], ['Friday', '周五'], ['Saturday', '周六'],
]

export function readRepeat(form) {
  const kind = form.get('repeatKind')
  if (!kind) return null
  const autoStart = form.has('repeatAutoStart')
  if (kind === 'after') return { kind, days: Number(form.get('repeatDays')), autoStart }
  return { kind, time: form.get('repeatTime'), ...(kind === 'weekly' ? { weekday: Number(form.get('repeatWeekday')) } : {}), autoStart }
}

export function RepeatFields({ draft, initial, canAutoStart }) {
  const [kind, setKind] = useState(draft?.repeatKind ?? initial?.kind ?? '')
  return <>
    <label>{label('Repeat', '重复')}<select aria-label={label('Repeat', '重复')} name="repeatKind" value={kind} onChange={event => setKind(event.target.value)}>
      <option value="">{label('Does not repeat', '不重复')}</option>
      <option value="daily">{label('Daily', '每天')}</option>
      <option value="weekly">{label('Weekly', '每周')}</option>
      <option value="after">{label('After acceptance', '验收通过后')}</option>
    </select></label>
    {kind && <div className="mek-board-repeat-fields">
      {kind === 'weekly' && <label>{label('Day of week', '星期')}<select aria-label={label('Day of week', '星期')} name="repeatWeekday" defaultValue={draft?.repeatWeekday ?? initial?.weekday ?? 1}>
        {[1, 2, 3, 4, 5, 6, 0].map(day => <option key={day} value={day}>{label(...weekdays[day])}</option>)}
      </select></label>}
      {kind === 'after' ? <label>{label('Days after acceptance', '验收通过后间隔天数')}
        <input required type="number" name="repeatDays" min="1" max="365" step="1" defaultValue={draft?.repeatDays ?? initial?.days ?? 7} /></label>
        : <label>{label('Time (Beijing)', '北京时间')}<input required type="time" name="repeatTime" defaultValue={draft?.repeatTime ?? initial?.time ?? '09:00'} /></label>}
      <p>{kind === 'after' ? label('The interval begins when this card is accepted.', '本期验收通过后开始计时。')
        : label('A scheduled occurrence is skipped while this card is still open.', '到点时本期尚未验收，将跳过该次。')}</p>
      {canAutoStart
        ? <label className="mek-board-repeat-auto"><input type="checkbox" name="repeatAutoStart" defaultChecked={draft?.repeatAutoStart ?? initial?.autoStart === true} />
          {label('Automatically start future cards', '自动开始后续卡片')}</label>
        : <p>{label('Future cards enter To do. Choose a Bot or DSH session to enable automatic start.', '后续卡片进入待办。选择 Bot 或 DSH 会话可启用自动开始。')}</p>}
    </div>}
  </>
}

export function repeatLabel(rule) {
  if (rule.kind === 'after') return label(`${rule.days} days after acceptance`, `验收通过 ${rule.days} 天后`)
  const period = rule.kind === 'daily' ? label('Daily', '每天') : label(`Every ${weekdays[rule.weekday][0]}`, `每${weekdays[rule.weekday][1]}`)
  return label(`${period} at ${rule.time} (Beijing)`, `${period} ${rule.time}（北京时间）`)
}

export function RepeatDetails({ card, select, stop, saving }) {
  if (!card.repeat && !card.previousCardId && !card.nextCardId && !card.autoStartError && !card.repeatError) return null
  const due = card.nextRepeatAt
  const when = due && new Date(due).toLocaleString(label('en-US', 'zh-CN'), {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  })
  return <section className="mek-board-repeat-detail" aria-label={label('Recurring cards', '重复卡片')}>
    {card.repeat && <>
      <strong>{repeatLabel(card.repeat)}</strong>
      <div>{card.repeat.autoStart ? label('Automatically start future cards', '自动开始后续卡片') : label('Add future cards to To do', '后续卡片加入待办')}</div>
      {!card.repeatError && <div>{when ? <>
        {due <= Date.now() ? label('Due', '已到期') : label('Next due', '下次到期')} · <time dateTime={new Date(due).toISOString()}>{when} {label('Beijing time', '北京时间')}</time>
      </> : label('Next occurrence will be scheduled after acceptance.', '下期时间待本期验收后确定。')}</div>}
    </>}
    {card.autoStartError && <p role="status" className="mek-project-board-error">
      {label('Automatic start needs attention', '自动开始需要处理')} · {card.autoStartError}
    </p>}
    {card.repeatError && <p role="status" className="mek-project-board-error">
      {label('Repeat paused', '重复已暂停')} · {card.repeatError}
    </p>}
    <div className="mek-project-board-actions">
      {card.previousCardId && <button type="button" onClick={() => select(card.previousCardId)}>{label('Previous card', '上一期卡片')}</button>}
      {card.nextCardId && <button type="button" onClick={() => select(card.nextCardId)}>{label('Next card', '下一期卡片')}</button>}
      {card.repeat && <button type="button" onClick={stop} disabled={saving}>{label('Stop repeating', '停止重复')}</button>}
    </div>
  </section>
}
