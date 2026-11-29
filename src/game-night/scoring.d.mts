import type {Rules,Scorecard,Round,Participant,Direction,EndMode} from './types'
export const SKYJO: Readonly<Rules>
export function totals(session:Pick<Scorecard,'players'|'rounds'>):Record<string,number>
export function scoreRound(session:Scorecard,raw:Record<string,number>,finisher?:string|null):Round
export function isComplete(session:Scorecard):boolean
export function leaders(session:Pick<Scorecard,'players'|'rounds'|'rules'>):Participant[]
export function withTarget(rules:Rules,value:unknown):Rules
export function validateGameTemplate(draft:Record<string,unknown>):{name:string;win_direction:Direction;end_mode:EndMode;target:number|null;min_players:number;max_players:number}
