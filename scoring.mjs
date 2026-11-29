export const SKYJO=Object.freeze({"id":"skyjo","name":"Skyjo","win_direction":"low","end_mode":"target","target":100,"min_players":2,"max_players":8,"kind":"skyjo"});
export function totals(session){return Object.fromEntries(session.players.map(p=>[p.id,session.rounds.reduce((sum,r)=>sum+r.adjusted[p.id],0)]))}
export function scoreRound(session,raw,finisher=null){
 if(session.status!=="active")throw Error("This game is finished.");
 const ids=session.players.map(p=>p.id);
 if(ids.length<session.rules.min_players||ids.length>session.rules.max_players)throw Error("Invalid number of players.");
 if(Object.keys(raw).length!==ids.length||ids.some(id=>!Number.isSafeInteger(raw[id])||Math.abs(raw[id])>1000000))throw Error("Enter a whole-number score for every player.");
 const adjusted={...raw};
 if(session.rules.kind==="skyjo"){
  if(!ids.includes(finisher))throw Error("Choose who ended the round.");
  if(ids.some(id=>raw[id]<-24||raw[id]>144))throw Error("Skyjo scores must be between -24 and 144 before penalties.");
  if(raw[finisher]>0&&ids.some(id=>id!==finisher&&raw[id]<=raw[finisher]))adjusted[finisher]*=2;
 }else if(finisher!==null)throw Error("Unexpected round finisher.");
 return {raw:{...raw},adjusted,finisher,recorded_at:new Date().toISOString()};
}
export function isComplete(session){const rules=session.rules, scores=Object.values(totals(session));return session.rounds.length>0&&(rules.end_mode==="target"&&scores.some(n=>n>=rules.target)||rules.end_mode==="rounds"&&session.rounds.length>=rules.target)}
export function leaders(session){if(!session.rounds.length)return [];const scores=totals(session), values=Object.values(scores);if(!values.length)return [];const best=session.rules.win_direction==="low"?Math.min(...values):Math.max(...values);return session.players.filter(p=>scores[p.id]===best)}

export function withTarget(rules,value){
 if(rules.end_mode!=="target")throw Error("This game does not use a target score.");
 if((typeof value!=="number"&&typeof value!=="string")||String(value).trim()==="")throw Error("Enter a target score.");
 const target=Number(value);
 if(!Number.isSafeInteger(target)||target<1||target>1000000)throw Error("Target score must be a whole number from 1 to 1,000,000.");
 return {...rules,target};
}

export function validateGameTemplate(draft){
 const name=String(draft.name??"").trim();
 if(!name||name.length>80)throw Error("Enter a game name of 1–80 characters.");
 const {win_direction,end_mode}=draft;
 if(!["low","high"].includes(win_direction)||!["manual","target","rounds"].includes(end_mode))throw Error("Choose valid game rules.");
 function whole(v,min,max,message){
  if(v===null||v===undefined||typeof v==="boolean"||String(v).trim()==="")throw Error(message);
  const n=Number(v);if(!Number.isSafeInteger(n)||n<min||n>max)throw Error(message);return n;
 }
 const min_players=whole(draft.min_players,1,20,"Minimum players must be a whole number from 1 to 20.");
 const max_players=whole(draft.max_players,min_players,20,"Maximum players must be at least the minimum and no more than 20.");
 const target=end_mode==="manual"?null:whole(draft.target,1,end_mode==="rounds"?1000:1000000,end_mode==="rounds"?"Enter 1–1,000 rounds.":"Enter a target score from 1 to 1,000,000.");
 return {name,win_direction,end_mode,target,min_players,max_players};
}
