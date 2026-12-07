import { appendFileSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/

function compareVersions(first, second) {
  const firstParts = first.split('.').map(Number)
  const secondParts = second.split('.').map(Number)
  for (let index = 0; index < firstParts.length; index++) {
    const difference = firstParts[index] - secondParts[index]
    if (difference !== 0) return difference
  }
  return 0
}

export async function planRelease(manifest, githubRepository, request = fetch) {
  const { name, version, repository } = manifest
  if (!stableVersion.test(version)) return { publish: false, reason: `Skipping non-stable version ${version}.` }
  if (!repository?.url) {
    return { publish: false, reason: 'Set package.json repository.url before enabling trusted publishing.' }
  }
  const repositoryUrl = repository.url.replace(/^git\+/, '').replace(/\/$/, '').replace(/\.git$/, '')
  if (repositoryUrl !== `https://github.com/${githubRepository}`) {
    return { publish: false, reason: 'Skipping publish outside the GitHub repository declared in package.json.' }
  }

  const response = await request(`https://registry.npmjs.org/${encodeURIComponent(name)}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
    signal: AbortSignal.timeout(15_000),
  })
  if (response.status === 404) {
    return { publish: false, reason: `Publish the first version of ${name} and configure its trusted publisher on npm.` }
  }
  if (!response.ok) throw new Error(`npm registry lookup failed for ${name}: HTTP ${response.status}`)

  const { versions } = await response.json()
  if (!versions || typeof versions !== 'object') throw new Error(`npm returned no version metadata for ${name}.`)
  const currentOrNewer = Object.keys(versions).find(published =>
    stableVersion.test(published) && compareVersions(published, version) >= 0,
  )
  if (currentOrNewer) {
    return { publish: false, reason: `${name}@${currentOrNewer} is already published. Skipping ${version}.` }
  }
  return { publish: true, reason: `${name}@${version} is ready to publish.` }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const { publish, reason } = await planRelease(manifest, process.env.GITHUB_REPOSITORY)
  console.log(reason)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `publish=${publish}\n`)
}
