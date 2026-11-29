import type {Rules} from './types'
export function familyDate(timezone:string,instant?:Date):string
export function periodDates(period:string,timezone:string,instant?:Date):{from:string;to:string}
export function describeRules(rules:Rules):string
export function championshipPoints(place:number,playerCount:number,tied?:number):number
