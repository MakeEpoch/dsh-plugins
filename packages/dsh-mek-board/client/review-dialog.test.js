import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { test } from 'node:test'
import { build } from 'esbuild'
import { createDrafts } from './drafts.js'
import { configureLanguage } from './locale.js'
import { opensReviewDialog } from './review-dialog.js'

configureLanguage(() => 'zh-CN')

test('only an unarchived review card opens the acceptance dialog', () => {
  assert.equal(opensReviewDialog({ column: 'review' }), true)
  assert.equal(opensReviewDialog({ column: 'review', archivedAt: 1 }), false)
  assert.equal(opensReviewDialog({ column: 'todo' }), false)
  assert.equal(opensReviewDialog({ column: 'doing' }), false)
  assert.equal(opensReviewDialog(undefined), false)
})

const shim = `let cursor = 0
const slots = []
const cleanups = []
let tree = null
let draw = null
function remember(value) {
  const index = cursor++
  if (slots.length <= index) slots[index] = value
  return index
}
export function useState(initial) {
  const index = remember(typeof initial === 'function' ? initial() : initial)
  return [slots[index], value => {
    slots[index] = typeof value === 'function' ? value(slots[index]) : value
    flush()
  }]
}
export function useRef(initial) {
  const index = remember({ current: initial })
  return slots[index]
}
export function useLayoutEffect(effect) {
  const index = remember(null)
  cleanups.push(() => { slots[index]?.(); slots[index] = effect() })
}
export function createElement(type, props, ...extra) {
  const node = { type, props: { ...(props ?? {}), children: props?.children ?? extra } }
  const ref = props?.ref
  if (ref && type === 'dialog') ref.current = { open: false, showModal() { this.open = true }, close() { this.open = false } }
  return node
}
export const Fragment = Symbol.for('react.fragment')
export function jsx(type, props) { return createElement(type, props) }
export const jsxs = jsx
function flush() {
  cursor = 0
  tree = draw()
  const pending = cleanups.splice(0)
  for (const run of pending) run()
}
export function render(next) {
  draw = next
  slots.length = 0
  flush()
  return () => tree
}
export function update(next) {
  draw = next
  flush()
}
export default { createElement, useState, useRef, useLayoutEffect, Fragment }
`

function walk(node, visit) {
  if (!node || typeof node !== 'object') return
  if (Array.isArray(node)) { node.forEach(child => walk(child, visit)); return }
  visit(node)
  const children = node.props?.children
  for (const child of Array.isArray(children) ? children : [children]) walk(child, visit)
}

function elements(tree, type) {
  const found = []
  walk(tree, node => { if (node.type === type) found.push(node) })
  return found
}

const buttons = tree => elements(tree, 'button')
const submit = tree => elements(tree, 'form')[0].props.onSubmit({ preventDefault() {} })

function textOf(node) {
  const parts = []
  walk(node, item => {
    const children = item.props?.children
    for (const child of Array.isArray(children) ? children : [children]) if (typeof child === 'string') parts.push(child)
  })
  return parts.join('')
}

async function loadDialog() {
  const directory = mkdtempSync(join(tmpdir(), 'mek-board-review-'))
  const react = join(directory, 'react.js')
  writeFileSync(react, shim)
  writeFileSync(join(directory, 'jsx-runtime.js'), `export { jsx, jsxs, Fragment } from ${JSON.stringify(react)}\n`)
  const built = await build({
    stdin: {
      contents: "import { ReviewDialog } from './review-dialog.jsx'\nexport { render, update } from 'react'\nexport { ReviewDialog }\n",
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
      sourcefile: 'review-dialog-entry.js',
      loader: 'js',
    },
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    write: false,
    jsx: 'automatic',
    alias: {
      react,
      'react/jsx-runtime': join(directory, 'jsx-runtime.js'),
    },
  })
  const file = join(directory, 'review-dialog.js')
  writeFileSync(file, built.outputFiles[0].text)
  const loaded = await import(pathToFileURL(file))
  return { ...loaded, cleanup: () => rmSync(directory, { recursive: true, force: true }) }
}

const card = {
  id: 'card-1', revision: 4, botVersion: 7, column: 'review', title: '核对发布说明',
  instruction: '看最新说明是否可发', criteria: ['版本号一致'],
  report: { summary: '说明已核对', evidence: '对照了 v0.2.3' },
}

test('drafts are isolated by project, session, card, form, result version and plugin instance', () => {
  const draftFor = createDrafts()
  const create = () => draftFor('alpha', 'create', undefined, 'chat-1')
  const fields = { title: '草稿标题', dependencies: ['other'], repeatKind: 'weekly', repeatTime: '21:30' }
  create().save(fields)
  assert.deepEqual(create().read(), fields)
  assert.equal(draftFor('beta', 'create', undefined, 'chat-1').read(), undefined)
  assert.equal(draftFor('alpha', 'create', undefined, 'chat-2').read(), undefined)
  assert.equal(createDrafts()('alpha', 'create', undefined, 'chat-1').read(), undefined)
  const edit = draftFor('alpha', 'edit', card)
  edit.save(fields)
  assert.equal(draftFor('alpha', 'edit', { ...card, id: 'other' }).read(), undefined)
  assert.equal(draftFor('beta', 'edit', card).read(), undefined)
  assert.equal(draftFor('alpha', 'submit', card).read(), undefined)
  const newer = draftFor('alpha', 'edit', { ...card, revision: card.revision + 1 })
  assert.equal(newer.changed(), true)
  assert.equal(newer.read(), undefined)
  newer.save({ title: '新草稿' })
  edit.clear()
  assert.equal(newer.read().title, '新草稿')
  create().clear()
  assert.equal(create().read(), undefined)
})

test('approval is a single explicit owner decision with no editable checks or duplicate submit', async t => {
  const { ReviewDialog, render, update, cleanup } = await loadDialog()
  t.after(cleanup)
  const current = { ...card, criteria: ['Linux', 'Windows'] }
  const calls = []
  let closed = 0
  let success = false
  const props = {
    card: current, saving: false,
    execute: async (...args) => { calls.push(args); return success },
    close: () => { closed++ },
  }
  const view = render(() => ReviewDialog(props))
  const action = name => buttons(view()).find(button => button.props['data-review-action'] === name)
  assert.equal(view().type, 'dialog')
  assert.equal(view().props.ref.current.open, true)
  assert.match(textOf(view()), /核对发布说明/)
  assert.match(textOf(view()), /说明已核对/)
  assert.match(textOf(view()), /对照了 v0.2.3/)
  assert.match(textOf(view()), /LinuxWindows/)
  assert.equal(elements(view(), 'textarea').length, 0)
  await submit(view())
  assert.equal(calls.length, 0)
  await Promise.all([action('accept').props.onClick(), action('accept').props.onClick()])
  assert.deepEqual(calls, [['accept', { id: card.id, revision: 4, botVersion: 7, humanApproval: true }]])
  assert.equal(closed, 0)
  update(() => ReviewDialog({ ...props, error: '结果已变化，请重新查看' }))
  assert.match(textOf(view()), /结果已变化/)
  success = true
  await action('accept').props.onClick()
  assert.equal(closed, 1)
  assert.equal(calls.length, 2)

  render(() => ReviewDialog({ ...props, card: { ...card, report: undefined } }))
  assert.equal(action('accept').props.disabled, true)
  assert.equal(action('return').props.disabled, false)
  action('accept').props.onClick()
  assert.equal(calls.length, 2)
  action('cancel').props.onClick()
  assert.equal(closed, 2)

  render(() => ReviewDialog({ ...props, card: { ...card, external: true } }))
  assert.equal(action('accept'), undefined)
  assert.equal(action('return'), undefined)
})

test('only a reason is required for revision, Escape keeps it for this version, and Back does not submit', async t => {
  const { ReviewDialog, render, cleanup } = await loadDialog()
  t.after(cleanup)
  const draftFor = createDrafts()
  const calls = []
  let closed = 0
  const show = item => render(() => ReviewDialog({
    card: item, draft: draftFor('alpha', 'review', item), saving: false,
    close: () => { closed++ },
    execute: async (...args) => { calls.push(args); return true },
  }))
  const view = show(card)
  const revise = () => buttons(view()).find(button => button.props['data-review-action'] === 'return')
  const fields = () => elements(view(), 'textarea')
  revise().props.onClick()
  assert.equal(fields().length, 1)
  assert.equal(revise().props.type, 'submit')
  assert.equal(revise().props.disabled, true)
  fields()[0].props.onChange({ target: { value: '   ' } })
  await submit(view())
  assert.equal(calls.length, 0)
  fields()[0].props.onChange({ target: { value: ' 补上安装哈希 ' } })
  buttons(view()).find(button => button.props.type === 'button' && !button.props['data-review-action']).props.onClick()
  assert.equal(calls.length, 0)
  assert.equal(fields().length, 0)
  revise().props.onClick()
  assert.equal(fields()[0].props.value, ' 补上安装哈希 ')
  let prevented = false
  let stopped = false
  view().props.onCancel({ preventDefault() { prevented = true }, stopPropagation() { stopped = true } })
  assert.ok(prevented && stopped)
  assert.equal(closed, 1)
  show({ ...card, botVersion: 8 })
  assert.equal(fields().length, 0)
  revise().props.onClick()
  assert.equal(fields()[0].props.value, '')
  show(card)
  assert.equal(fields()[0].props.value, ' 补上安装哈希 ')
  assert.equal(revise().props.disabled, false)
  await submit(view())
  assert.deepEqual(calls, [['return', { id: card.id, revision: card.revision, botVersion: card.botVersion, feedback: '补上安装哈希' }]])
  assert.equal(closed, 2)
  assert.equal(draftFor('alpha', 'review', card).read(), undefined)
})
