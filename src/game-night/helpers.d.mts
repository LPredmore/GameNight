import type {Rules} from './types'
export function familyDate(timezone:string,instant?:Date):string
export function periodDates(period:string,timezone:string,instant?:Date):{from:string;to:string}
export function describeRules(rules:Rules):string
export function championshipPoints(place:number,playerCount:number,tied?:number):number

import type {Game,Participant} from './types'
export function winnerOnly(key:string|null|undefined):boolean
export function playFormat(game:Game|string|null|undefined):'individual'|'optional'|'teams'
export function teamCapable(game:Game|string|null|undefined):boolean
export function teamOptions(game:Game|string|null|undefined,count:number):number[]
export function individualAllowed(game:Game,count:number):boolean
export function validTeams(ids:string[],assignments:Record<string,number>,teamCount:number):boolean
export function competingSides(players:Participant[]):{id:string;label:string;players:Participant[]}[]
export function expandSideScores(players:Participant[],scores:Record<string,number>):Record<string,number>
export function stockDescription(game:Game):string
