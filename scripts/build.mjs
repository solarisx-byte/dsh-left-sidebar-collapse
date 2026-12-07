import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build, transform } from 'esbuild'

const base = new URL('../', import.meta.url)
const { name } = JSON.parse(await readFile(new URL('package.json', base), 'utf8'))
const { outputFiles: [client] } = await build({
  entryPoints: ['src/client/index.ts'],
  absWorkingDir: fileURLToPath(base),
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'chrome130',
  external: ['react', '@deepseek-ai/dsh-client-ui-primitives'],
  write: false,
})
const host = await transform(await readFile(new URL('src/host.ts', base), 'utf8'), {
  loader: 'ts',
  sourcefile: 'src/host.ts',
  target: 'node22',
})

// DSH loads browser plugins as named factories with shared React and UI modules.
await mkdir(new URL('lib/', base), { recursive: true })
await writeFile(new URL('lib/host.js', base), host.code)
await writeFile(new URL('lib/client.js', base), `window.__ModuleLoader__.load({
  id: ${JSON.stringify(name)},
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
${client.text}
    return module.exports;
  },
});
`)
