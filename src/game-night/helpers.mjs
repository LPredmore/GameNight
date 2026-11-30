export function familyDate(timezone,instant=new Date()){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant);
 return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
export function periodDates(period,timezone,instant=new Date()){
 const day=familyDate(timezone,instant),year=day.slice(0,4),month=day.slice(0,7);
 return period==='month'?{from:month+'-01',to:day}:period==='year'?{from:year+'-01',to:day}:{from:'',to:''};
}
export function describeRules(rules){
 return (rules.win_direction==='low'?'Lowest score wins':'Highest score wins')+' · '+(rules.end_mode==='target'?'Target '+rules.target:rules.end_mode==='rounds'?rules.target+' rounds':'Manual finish');
}
export function championshipPoints(place,playerCount,tied=1){
 if(!Number.isInteger(place)||!Number.isInteger(playerCount)||!Number.isInteger(tied)||place<1||playerCount<2||tied<1||place+tied-1>playerCount)throw Error('Invalid placement');
 return 100*(place-1+(tied-1)/2)/(playerCount-1);
}

export const winnerOnly=key=>key==='sequence'||key==='trio'
const stockTeams=key=>['sequence','trio','mille-bornes'].includes(key)
export function playFormat(game){return typeof game==='object'&&game!==null?(game.play_format??(stockTeams(game.stock_key)?'optional':'individual')):stockTeams(game)?'optional':'individual'}
export const teamCapable=game=>playFormat(game)!=='individual'
export function teamOptions(game,count){
 const key=typeof game==='object'&&game!==null?game.stock_key:game
 if(!teamCapable(game)||typeof game==='object'&&game!==null&&(count<game.min_players||count>game.max_players))return []
 if(key==='sequence')return [2,3].filter(n=>count>n&&count%n===0&&[4,6,8,9,10,12].includes(count))
 if(key==='trio'||key==='mille-bornes')return [4,6].includes(count)?[count/2]:[]
 return Array.from({length:Math.max(0,Math.min(10,Math.floor(count/2))-1)},(_,i)=>i+2).filter(n=>count%n===0)
}
export function individualAllowed(game,count){
 if(playFormat(game)==='teams'||count<game.min_players||count>game.max_players)return false
 if(game.stock_key==='sequence'||game.stock_key==='mille-bornes')return count===2||count===3
 return true
}
export function validTeams(ids,assignments,teamCount){
 if(teamCount<2||ids.length<=teamCount||ids.length%teamCount!==0)return false
 return Array.from({length:teamCount},(_,i)=>i+1).every(t=>ids.filter(id=>assignments[id]===t).length===ids.length/teamCount)
}
export function competingSides(players){
 const map=new Map()
 for(const p of players){const id=p.team===undefined?p.id:'team:'+p.team;let side=map.get(id);if(!side){side={id,label:p.team===undefined?p.name:'Team '+p.team,players:[]};map.set(id,side)}side.players.push(p)}
 return [...map.values()].map(s=>({...s,label:s.players[0].team===undefined?s.label:s.label+' · '+s.players.map(p=>p.name).join(' & ')}))
}
export function expandSideScores(players,scores){return Object.fromEntries(competingSides(players).flatMap(s=>s.players.map(p=>[p.id,scores[s.id]])))}
export function stockDescription(game){
 if(winnerOnly(game.stock_key))return 'Record the winner · '+(teamCapable(game.stock_key)?'Individual or team play':'Individual play')
 if(game.stock_key==='drawful-2')return 'Enter the final Netflix scoreboard · Highest score wins'
 if(game.stock_key==='mille-bornes')return 'Highest mileage · Target '+game.target+' miles · Individual or team play'
 return describeRules(game)+(playFormat(game)==='teams'?' · Teams only':playFormat(game)==='optional'?' · Individual or team play':'')
}
