import assert from 'node:assert/strict'
import { test } from 'node:test'
import { planRelease } from '../scripts/plan-release.mjs'

const githubRepository = 'owner/dsh-left-sidebar-collapse'
const manifest = {
  name: 'dsh-left-sidebar-collapse',
  version: '0.1.10',
  repository: { url: `git+https://github.com/${githubRepository}.git` },
}

function registryResponse(...versions) {
  return async () => Response.json({
    versions: Object.fromEntries(versions.map(version => [version, { version }])),
  })
}

test('publishes a stable version newer than the versions on npm', async () => {
  const versions = registryResponse('0.1.9', '0.2.0-beta.1')
  assert.equal((await planRelease(manifest, githubRepository, versions)).publish, true)
  const httpsRepository = { ...manifest, repository: { url: `https://github.com/${githubRepository}` } }
  assert.equal((await planRelease(httpsRepository, githubRepository, versions)).publish, true)
})

test('skips an already published version or a version superseded by a newer stable release', async () => {
  for (const existing of ['0.1.10', '0.1.11']) {
    const result = await planRelease(manifest, githubRepository, registryResponse(existing))
    assert.equal(result.publish, false)
  }
})

test('skips prereleases, an unset repository URL and forks before querying npm', async () => {
  const unexpectedRequest = () => assert.fail('The registry should not have been queried')
  const prerelease = { ...manifest, version: '0.2.0-beta.1' }
  const unconfigured = { ...manifest, repository: undefined }
  for (const [candidate, repository] of [
    [prerelease, githubRepository],
    [unconfigured, githubRepository],
    [manifest, 'fork/dsh-left-sidebar-collapse'],
  ]) {
    assert.equal((await planRelease(candidate, repository, unexpectedRequest)).publish, false)
  }
})

test('requires a first npm release and surfaces other registry errors', async () => {
  const lookup = status => async () => new Response(null, { status })
  assert.equal((await planRelease(manifest, githubRepository, lookup(404))).publish, false)
  await assert.rejects(planRelease(manifest, githubRepository, lookup(503)), /HTTP 503/)
})
