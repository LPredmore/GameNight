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
