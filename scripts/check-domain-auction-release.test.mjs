import assert from 'node:assert/strict'
import { test } from 'node:test'

import { verifyRelease } from './check-domain-auction-release.mjs'

const sha = 'a'.repeat(40)
const entry = { version: '0.3.24' }
const input = { sha, pin: sha, manifest: entry, workspace: entry }

test('принимает совпадающие SHA и версии', () => {
  assert.equal(verifyRelease(input), entry.version)
})

test('отклоняет старый gitlink даже при одинаковых версиях и при согласованном старом lock', () => {
  for (const workspace of [entry, { version: '0.3.10' }]) {
    assert.throws(() => verifyRelease({ ...input, workspace, pin: 'b'.repeat(40) }), /gitlink/)
  }
})

test('останавливает проверку при неполном SHA, отсутствии приложения или дрейфе lock', () => {
  assert.throws(() => verifyRelease({ ...input, sha: 'abc' }), /SHA/)
  assert.throws(() => verifyRelease({ ...input, pin: undefined }), /gitlink/)
  for (const workspace of [undefined, { version: '0.3.10' }]) {
    assert.throws(() => verifyRelease({ ...input, workspace }), /bun.lock/)
  }
})
