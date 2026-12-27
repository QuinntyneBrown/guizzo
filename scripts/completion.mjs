import { readFileSync } from 'node:fs'
import { gaps } from './coverage.mjs'
const read = path => readFileSync(path,'utf8')
const collect = suite => [...(suite.specs ?? []), ...(suite.suites ?? []).flatMap(collect)]
const missing = gaps(read('docs/specs/L2.md'),collect(JSON.parse(read('test-results/results.json'))))
for (const row of read('docs/journeys.md').split('\n'))
  if (row.startsWith('| J') && !row.includes('| 100% |')) missing.push(row.slice(2,5))
console.log(missing.join(' '), '\nOpen checks:',missing.length)
if (missing.length) process.exitCode = 1
