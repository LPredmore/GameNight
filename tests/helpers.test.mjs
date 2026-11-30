import assert from 'node:assert/strict'
import {familyDate,periodDates,championshipPoints} from '../src/game-night/helpers.mjs'
assert.equal(familyDate('America/Chicago',new Date('2026-12-01T02:00:00Z')),'2026-11-30')
assert.deepEqual(periodDates('month','America/Chicago',new Date('2026-12-01T02:00:00Z')),{from:'2026-11-01',to:'2026-11-30'})
assert.equal(championshipPoints(3,3),100)
assert.equal(championshipPoints(3,6),40)
assert.equal(championshipPoints(1,3,2),25)
assert.throws(()=>championshipPoints(3,2))

import {teamOptions,individualAllowed,validTeams,competingSides,expandSideScores,winnerOnly} from '../src/game-night/helpers.mjs'
assert.deepEqual(teamOptions('sequence',6),[2,3])
assert.deepEqual(teamOptions('sequence',5),[])
assert.deepEqual(teamOptions('trio',6),[3])
assert.equal(individualAllowed({stock_key:'sequence',min_players:2,max_players:12},4),false)
assert.equal(validTeams(['a','b','c','d'],{a:1,b:2,c:1,d:2},2),true)
assert.equal(validTeams(['a','b','c','d'],{a:1,b:1,c:1,d:2},2),false)
const teamPlayers=[{id:'a',name:'A',team:1},{id:'b',name:'B',team:2},{id:'c',name:'C',team:1},{id:'d',name:'D',team:2}]
assert.equal(competingSides(teamPlayers).length,2)
assert.deepEqual(expandSideScores(teamPlayers,{'team:1':1,'team:2':0}),{a:1,b:0,c:1,d:0})
assert.equal(winnerOnly('trio'),true)

const optional={stock_key:null,play_format:'optional',min_players:2,max_players:20}
assert.deepEqual(teamOptions(optional,8),[2,4])
assert.deepEqual(teamOptions(optional,12),[2,3,4,6])
assert.deepEqual(teamOptions({...optional,play_format:'individual'},8),[])
assert.equal(individualAllowed({...optional,play_format:'teams'},4),false)
