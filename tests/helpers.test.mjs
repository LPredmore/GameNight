import assert from 'node:assert/strict'
import {familyDate,periodDates,championshipPoints} from '../src/game-night/helpers.mjs'
assert.equal(familyDate('America/Chicago',new Date('2026-12-01T02:00:00Z')),'2026-11-30')
assert.deepEqual(periodDates('month','America/Chicago',new Date('2026-12-01T02:00:00Z')),{from:'2026-11-01',to:'2026-11-30'})
assert.equal(championshipPoints(3,3),100)
assert.equal(championshipPoints(3,6),40)
assert.equal(championshipPoints(1,3,2),25)
assert.throws(()=>championshipPoints(3,2))
