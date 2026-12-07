import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

const root = new URL('../', import.meta.url)
mkdirSync(new URL('dist/', root), { recursive: true })

const [pack] = JSON.parse(execFileSync(process.execPath,
  [process.env.npm_execpath, 'pack', '--pack-destination', 'dist', '--json'],
  { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] },
))
console.log(`dist/${pack.filename}`)
