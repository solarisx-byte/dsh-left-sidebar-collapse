import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const readJson = filename => JSON.parse(readFileSync(new URL(filename, root), 'utf8'))
const manifest = readJson('package.json')
const lock = readJson('package-lock.json')
const plugin = readJson('dsh.plugin.json')

assert.equal(plugin.id, manifest.name)
assert.equal(plugin.version, manifest.version)
assert.equal(lock.version, manifest.version)
assert.equal(lock.packages[''].version, manifest.version)
assert.equal(lock.packages[''].license, manifest.license)
assert.equal(plugin.engines.dsh, manifest.engines.dsh)
assert.equal(plugin.main, manifest.main)
assert.equal(manifest.main, manifest.exports['.'])
assert.equal(plugin.client.main, manifest.exports['./client'])

const [pack] = JSON.parse(execFileSync(process.execPath,
  [process.env.npm_execpath, 'pack', '--dry-run', '--ignore-scripts', '--json'],
  { cwd: root, encoding: 'utf8' },
))
assert.equal(pack.version, manifest.version)
assert.deepEqual(pack.files.map(file => file.path).sort(), [
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'cordis.patch.yml',
  'dsh.plugin.json',
  'lib/client.js',
  'lib/host.js',
  'package.json',
])
console.log(`Verified ${pack.filename} (${pack.files.length} files)`)
