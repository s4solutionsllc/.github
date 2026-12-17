const test = require('node:test')
const assert = require('node:assert/strict')
const { findUnjustifiedHosted } = require('./check-runs-on.cjs')

const labels = (text) => findUnjustifiedHosted(text).map((f) => f.label)

test('flags a hosted runs-on with its line number', () => {
  assert.deepEqual(findUnjustifiedHosted('jobs:\n  a:\n    runs-on: ubuntu-latest\n'), [{ line: 3, label: 'ubuntu-latest' }])
})

test('flags every hosted family and version', () => {
  for (const l of ['ubuntu-24.04', 'ubuntu-24.04-arm', 'ubuntu-slim', 'windows-latest', 'macos-15', 'macos-15-xlarge']) {
    assert.deepEqual(labels(`    runs-on: ${l}`), [l])
  }
})

test('flags labels from lists, matrices and expression fallbacks', () => {
  assert.equal(labels('    runs-on: [ubuntu-latest]').length, 1)
  assert.equal(labels('    runs-on:\n      - "ubuntu-latest"').length, 1)
  assert.equal(labels('        os: [ubuntu-latest, windows-latest]').length, 1)
  assert.equal(labels("    runs-on: ${{ vars.RUNNER || 'ubuntu-latest' }}").length, 1)
  assert.equal(labels('          - { runner: macos-15, arch: arm64 }').length, 1)
})

test('accepts a reason on the line or the comment line above', () => {
  assert.deepEqual(labels('    runs-on: windows-latest # hosted-ok: no Windows runner'), [])
  assert.deepEqual(labels('    # hosted-ok: no Windows runner\n    runs-on: windows-latest'), [])
})

test('rejects an empty reason, and a reason that belongs to another line', () => {
  assert.equal(labels('    runs-on: ubuntu-latest # hosted-ok:').length, 1)
  assert.equal(labels('    runs-on: ubuntu-latest # hosted-ok: a\n    runs-on: ubuntu-latest').length, 1)
})

test('ignores self-hosted labels, comments, names, cache keys and images', () => {
  assert.deepEqual(labels([
    '    runs-on: [self-hosted, linux, x64]',
    '    runs-on: ${{ fromJSON(needs.pick.outputs.labels) }}',
    '  # moved off ubuntu-latest',
    '    name: tests (ubuntu-latest)',
    '          key: playwright-ubuntu-24.04-x64',
    '      image: ghcr.io/acme/ubuntu-24.04:1',
  ].join('\n')), [])
})
