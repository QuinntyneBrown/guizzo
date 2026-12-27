import test from 'node:test'
import assert from 'node:assert/strict'
import { gaps } from '../scripts/coverage.mjs'

test('L2-073 incomplete or skipped proof cannot satisfy the completion gate',()=>{
 const spec='## L2-001: Goal\n**Status:** Done\n1. Save\n2. Read'
 assert.deepEqual(gaps(spec, [{title:'L2-001#1',ok:true,tests:[{results:[{status:"passed"}]}]},{title:'L2-001#2',ok:true,tests:[{results:[{status:"skipped"}]}]}]),['L2-001#2'])
})
