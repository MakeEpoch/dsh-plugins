import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const root = dirname(fileURLToPath(import.meta.url))
const result = await build({
  absWorkingDir: root,
  entryPoints: ['client/index.jsx'],
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  external: ['react'],
  write: false,
  charset: 'utf8',
})
const text = `// Generated from client/ by build-client.mjs.
window.__ModuleLoader__.load({
  id: 'dsh-mek-board',
  factory: (require) => {
const module = { exports: {} }
${result.outputFiles[0].text.trimEnd()}
return Object.defineProperty({ ...module.exports }, Symbol.toStringTag, { value: 'Module' })
  },
})
`
const output = join(root, 'client.js')
if (process.argv.includes('--check')) {
  if (await readFile(output, 'utf8').catch(() => '') !== text) {
    console.error('Generated client.js is stale. Run npm run build:client.')
    process.exitCode = 1
  }
} else await writeFile(output, text)
