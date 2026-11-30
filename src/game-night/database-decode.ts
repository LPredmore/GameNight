import type {Database,Json} from '../lib/database.types'
import type {Scorecard,Rules,Round,Participant,Game,Standing} from './types'
type Tables=Database['public']['Tables']
const obj=(x:Json|undefined):{[key:string]:Json|undefined}=>{if(!x||typeof x!=='object'||Array.isArray(x))throw Error('Invalid scorecard data');return x}
const str=(x:Json|undefined):string=>{if(typeof x!=='string')throw Error('Invalid scorecard text');return x}
const num=(x:Json|undefined):number=>{if(typeof x!=='number'||!Number.isFinite(x))throw Error('Invalid scorecard number');return x}
function choice<T extends string>(x:unknown,values:readonly T[]):T{const v=values.find(v=>v===x);if(v===undefined)throw Error('Invalid game configuration');return v}
const scores=(x:Json|undefined)=>Object.fromEntries(Object.entries(obj(x)).map(([k,v])=>[k,num(v)]))
const array=(x:Json):Json[]=>{if(!Array.isArray(x))throw Error('Invalid scorecard list');return x}
export function decodeRules(x:Json):Rules{const r=obj(x);return {name:str(r.name),kind:choice(r.kind,['skyjo','custom'] as const),win_direction:choice(r.win_direction,['low','high'] as const),end_mode:choice(r.end_mode,['target','rounds','manual'] as const),target:r.target===null?null:num(r.target),min_players:num(r.min_players),max_players:num(r.max_players),...(r.play_format===undefined?{}:{play_format:choice(r.play_format,['individual','optional','teams'] as const)})}}
export function decodeGame(r:Tables['gn_games']['Row']):Game{return {...r,...decodeRules(r),play_format:choice(r.play_format,['individual','optional','teams'] as const)}}
export function decodeCard(r:Tables['gn_sessions']['Row']):Scorecard{
 const players:Participant[]=array(r.players).map(x=>{const p=obj(x);return {id:str(p.id),name:str(p.name),...(p.team===undefined?{}:{team:num(p.team)})}})
 const rounds:Round[]=array(r.rounds).map(x=>{const v=obj(x);return {raw:scores(v.raw),adjusted:scores(v.adjusted),finisher:v.finisher===null||v.finisher===undefined?null:str(v.finisher),recorded_at:typeof v.recorded_at==='string'?v.recorded_at:r.created_at}})
 return {...r,players,rounds,rules:decodeRules(r.rules),status:choice(r.status,['active','completed'] as const)}
}
type StandingRow=Database['public']['Functions']['gn_leaderboard_by_format']['Returns'][number]
export function decodeStanding(r:StandingRow):Standing{return {...r,win_direction:r.win_direction==null?null:choice(r.win_direction,['low','high'] as const),rank_basis:choice(r.rank_basis,['raw','placement'] as const)}}
