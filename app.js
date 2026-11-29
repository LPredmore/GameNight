import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { SKYJO, totals, scoreRound, isComplete, leaders, withTarget, validateGameTemplate } from "./scoring.mjs";

const db=createClient("https://tywgbfmykifcxadzizlw.supabase.co","sb_publishable_K1cjI8AwFYq6bDqkLc-7vA_NZWxRRt2",{auth:{persistSession:true,autoRefreshToken:true}});
const root=document.getElementById("app"), logout=document.getElementById("signout"), toast=document.getElementById("toast");
let account=null,groups=[],group=null,players=[],games=[],sessions=[],view="home",selected=null,template=null,editing=null,editDraft=null,busy=false,notice="",loadVersion=0;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const check=r=>{if(r.error)throw Error(r.error.message);return r.data};
const show=(message)=>{toast.textContent=message;toast.hidden=false;setTimeout(()=>{toast.hidden=true},5000)};
const fmtDate=v=>new Date(v).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
const int=v=>{if(v===null||String(v).trim()==="")throw Error("Enter every score.");let n=Number(v);if(!Number.isSafeInteger(n))throw Error("Use whole numbers only.");return n};
const button=(action,label,id="",cls="")=>'<button type="button" class="'+esc(cls)+'" data-action="'+esc(action)+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
function gameRules(g){return g.kind==="skyjo"?"Lowest total wins · "+g.target+"-point limit · automatic closing penalty":(g.win_direction==="low"?"Lowest":"Highest")+" total wins · "+(g.end_mode==="manual"?"Finish manually":g.end_mode==="rounds"?g.target+" rounds":g.target+"-point limit")}
function form(name,body,label){return '<form data-form="'+name+'">'+body+'<button type="submit">'+esc(label)+'</button></form>'}
function label(name,body){return '<label>'+esc(name)+body+'</label>'}
function inp(name,placeholder="",type="text",extra=""){return '<input name="'+esc(name)+'" type="'+type+'" placeholder="'+esc(placeholder)+'" required '+extra+'>'}
function card(title,content,cls=""){return '<section class="panel '+cls+'"><h2>'+esc(title)+'</h2>'+content+'</section>'}
function targetField(value){return label("Target score",'<input name="target" type="number" min="1" max="1000000" step="1" inputmode="numeric" required value="'+esc(value)+'">')}
function skyjoTemplate(){return withTarget(SKYJO,group?.skyjo_default_target??100)}
function gameFields(g={}){
 const options=(values,chosen)=>values.map(([v,t])=>'<option value="'+v+'" '+(v===chosen?'selected':'')+'>'+t+'</option>').join("");
 return label("Game name",'<input name="name" type="text" placeholder="Uno, Rummy, etc." maxlength="80" required value="'+esc(g.name??"")+'">')+
 label("Winner",'<select name="direction">'+options([["low","Lowest total"],["high","Highest total"]],g.win_direction??"low")+'</select>')+
 label("End condition",'<select name="mode">'+options([["manual","Manual finish"],["target","Any player reaches target"],["rounds","Fixed rounds"]],g.end_mode??"manual")+'</select>')+
 label("Default target points or rounds (ignored for manual)",'<input name="target" type="number" min="1" max="1000000" step="1" value="'+esc(g.target??100)+'">')+
 label("Minimum players",'<input name="min" type="number" min="1" max="20" step="1" required value="'+esc(g.min_players??2)+'">')+
 label("Maximum players",'<input name="max" type="number" min="1" max="20" step="1" required value="'+esc(g.max_players??12)+'">');
}
function gameLibrary(){
 return card("Manage games",'<p class="muted">Edit game templates and defaults. Changes apply to future games.</p><div class="game-card"><div><strong>Skyjo</strong><p class="rule">'+esc(gameRules(skyjoTemplate()))+'</p></div><div class="row">'+button("start","Play Skyjo","skyjo")+button("editGame","Edit Skyjo","skyjo","quiet")+'</div></div>'+games.map(g=>'<div class="game-card"><div><strong>'+esc(g.name)+'</strong><p class="rule">'+esc(gameRules(g))+'</p></div><div class="row">'+button("start","Play",g.id)+button("editGame","Edit game",g.id,"quiet")+'</div></div>').join("")+'<details><summary>Create custom game</summary>'+form("game",gameFields(),"Save custom game")+'</details>');
}
function render(){
 logout.hidden=!account;let out="";
 if(!account){
  out='<div class="auth"><h1>Bring the family together.</h1><p class="muted">Keep the score, remember the wins, and play again.</p>'+card("Sign in or create an account",form("login",label("Email",inp("email","you@example.com","email",'autocomplete="email"'))+label("Password",inp("password","At least 8 characters","password",'autocomplete="current-password" minlength="8"')),'Sign in')+'<details><summary>New here? Create an account</summary>'+form("register",label("Email",inp("email","","email",'autocomplete="email"'))+label("Password",inp("password","","password",'autocomplete="new-password" minlength="8"')),"Create account")+'</details>')+'</div>';
 }else{
  out='<div class="row between"><div><h1>'+esc(group?.name||"Your family game nights")+'</h1><p class="muted">Play together. Keep the memories.</p></div>'+'<div class="row">'+button("home","Dashboard","","quiet")+(group?button("manageGames","Manage games"):"")+'</div></div>';
  out+='<section class="panel"><div class="row between"><div><strong>Family group</strong></div><div class="row">'+button("groups","Manage groups","","quiet")+'</div></div>'+(groups.length?'<label>Switch group<select id="group-select">'+groups.map(g=>'<option value="'+esc(g.id)+'" '+(group?.id===g.id?"selected":"")+'>'+esc(g.name)+'</option>').join("")+'</select></label>':'<p class="muted">Create or join a family group to get started.</p>')+'</section>';
  if(view==="groups"||!group){out+='<div class="grid">'+card("Create a family group",form("createGroup",label("Family name",inp("name","The Smith family","text",'maxlength="80"')),"Create group"))+card("Join a family group",form("joinGroup",label("Invitation code",inp("code","Paste your invitation code")),"Join group"))+'</div>';
   if(group)out+=card("Invite your family",'<p>Share this private code with someone you trust. They can sign in and join this group.</p><input readonly value="'+esc(group.invite_code)+'" aria-label="Invitation code">'+button("copyInvite","Copy invite code","","quiet"));
  }else if(view==="manageGames"){out+=gameLibrary();
  }else if(view==="editGame"&&editing){
   const builtin=editing.id==="skyjo";
   out+=card("Edit "+editing.name,'<p class="rule">Changes apply to new games only. Existing scorecards keep their original rules.</p>'+form("editGame",builtin?targetField(editDraft?.target??editing.target)+'<p class="rule">Skyjo keeps its official scoring rules. This changes the default target for your family.</p>':gameFields(editDraft??editing),"Save changes")+button("manageGames","Cancel","","quiet"));
  }else if(view==="start"&&template){
   out+=card("Start "+template.name,'<p class="rule">'+esc(gameRules(template))+'</p>'+form("start",(template.end_mode==="target"?targetField(template.target)+'<p class="rule">Default: '+esc(template.target)+' points. Change it for this game only.</p>':"")+'<p>Select '+template.min_players+'–'+template.max_players+' players.</p>'+players.map(p=>'<label class="inline"><input type="checkbox" name="player" value="'+esc(p.id)+'">'+esc(p.name)+'</label>').join("")+"<p class=\"muted\">"+(players.length?"":"Add players on the dashboard first.")+"</p>","Start game")+button("home","Back","","quiet"));
  }else if(view==="session"){
   let s=sessions.find(x=>x.id===selected);if(!s){view="home";return render()}
   const sum=totals(s), best=leaders(s), done=s.status==="completed", names=best.map(p=>p.name).join(" & ");
   if(!done)out+='<div class="row" style="justify-content:flex-end;margin-bottom:12px">'+button("finish","End Game Now",s.id,"danger")+'</div>';
   out+=card(s.rules.name+' scorecard','<div class="row between"><span class="chip">'+(done?(isComplete(s)?"Completed":"Ended manually"):"In progress")+'</span><span class="rule">'+esc(gameRules(s.rules))+'</span></div><h3 class="leader">'+(s.rounds.length?(done?"Winner"+(best.length>1?"s":"")+": ":"Leading: ")+esc(names):(done?"No rounds played · No winner":"Ready for round one"))+'</h3><div class="scoreboard"><table><thead><tr><th>Round</th>'+s.players.map(p=>'<th>'+esc(p.name)+'</th>').join("")+'</tr></thead><tbody>'+s.rounds.map((r,i)=>'<tr><td>'+String(i+1)+'</td>'+s.players.map(p=>'<td>'+esc(r.adjusted[p.id])+(r.adjusted[p.id]!==r.raw[p.id]?' <small>(×2)</small>':'')+'</td>').join("")+'</tr>').join("")+'</tbody><tfoot><tr><td>Total</td>'+s.players.map(p=>'<td class="'+(best.some(b=>b.id===p.id)?"leader":"")+'">'+esc(sum[p.id])+'</td>').join("")+'</tr></tfoot></table></div>');
   if(!done&&s.rules.end_mode==="target")out+=card("Game settings",form("target",targetField(s.rules.target)+'<p class="rule">Applies to this scorecard only. Lowering the target to an already reached score ends the game.</p>',"Update target"));
   if(!done)out+=card("Round "+(s.rounds.length+1),form("round",'<div class="score-entry">'+s.players.map(p=>label(p.name,inp("score_"+p.id,"0","number",'step="1" inputmode="numeric" class="score-input"'))).join("")+'</div>'+(s.rules.kind==="skyjo"?label("Who ended the round?",'<select name="finisher" required><option value="">Choose player</option>'+s.players.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("")+'</select>')+'<p class="rule">Enter raw points before the closing penalty. Game Night calculates any doubling.</p>':""),"Save round"));
   out+='<div class="row">'+(s.rounds.length?button("undo","Undo last round","","quiet"):"")+(!done?button("finish","End Game Now",s.id,"danger"):"")+button("home","Back to dashboard","","quiet")+'</div>';
  }else{
   const active=sessions.filter(s=>s.status==="active"), completed=sessions.filter(s=>s.status==="completed");
   const wins={};for(const s of completed){for(const p of leaders(s))wins[p.id]=(wins[p.id]||0)+1}
   out+='<section class="panel hero"><span class="chip">Featured game</span><h1 style="margin-top:10px">Skyjo</h1><p>Track every round, calculate the closing penalty, and crown the lowest scorer.</p>'+'<p class="rule">'+esc(gameRules(skyjoTemplate()))+'</p><div class="row">'+button("start","Play Skyjo","skyjo")+button("editGame","Edit Skyjo","skyjo","quiet")+'</div></section>';
   out+='<div class="grid">'+card("Family players",players.map(p=>'<div class="player row between"><strong>'+esc(p.name)+'</strong><small>'+(wins[p.id]||0)+' win'+((wins[p.id]||0)===1?"":"s")+'</small></div>').join("")+form("player",label("Add player",inp("name","Player name","text",'maxlength="80"')),"Add player"))+card("Custom games",games.map(g=>'<div class="game-card"><div><strong>'+esc(g.name)+'</strong><p class="rule">'+esc(gameRules(g))+'</p></div>'+'<div class="row">'+button("start","Play",g.id)+button("editGame","Edit game",g.id,"quiet")+'</div></div>').join("")+'<details><summary>Create custom game</summary>'+form("game",gameFields(),"Save custom game")+'</details>')+'</div>';
   function gameRows(rows){return rows.length?rows.map(s=>'<div class="game-card"><div><strong>'+esc(s.rules.name)+'</strong><p class="rule">'+fmtDate(s.created_at)+' · '+s.players.length+' players · '+s.rounds.length+' rounds'+(s.status==="completed"?(isComplete(s)?"":" · Ended manually")+(s.rounds.length?" · Winner: "+esc(leaders(s).map(p=>p.name).join(" & ")):" · No winner"):"")+'</p></div>'+'<div class="row">'+button("open",s.status==="active"?"Resume":"View",s.id,"quiet")+(s.status==="active"?button("finish","End Game Now",s.id,"danger"):"")+'</div></div>').join(""):'<p class="empty">No games yet.</p>'}
   out+='<div class="stack" style="margin-top:16px">'+card("In progress",gameRows(active))+card("Game history",gameRows(completed))+'</div>';
  }
 }
 root.innerHTML=(notice?'<p class="error" role="alert">'+esc(notice)+'</p>':"")+out;
}
async function load(preferred=group?.id){
 const version=++loadVersion;
 if(!account){groups=[];group=null;players=[];games=[];sessions=[];view="home";render();return}
 const g=check(await db.from("gn_groups").select("*").order("created_at"));
 if(version!==loadVersion)return;
 groups=g;group=groups.find(x=>x.id===preferred)||groups[0]||null;
 if(group){
  const gid=group.id;
  const all=await Promise.all([db.from("gn_players").select("*").eq("group_id",gid).order("name"),db.from("gn_games").select("*").eq("group_id",gid).order("name"),db.from("gn_sessions").select("*").eq("group_id",gid).order("created_at",{ascending:false})]);
  if(version!==loadVersion)return;
  [players,games,sessions]=all.map(check);
 }else{players=[];games=[];sessions=[]}
 render();
}
async function updateScore(s,rounds,status,rules=null){
 const changes={rounds,status,revision:s.revision+1,finished_at:status==="completed"?new Date().toISOString():null};
 if(rules!==null)changes.rules=rules;
 const rows=check(await db.from("gn_sessions").update(changes).eq("id",s.id).eq("revision",s.revision).select("id"));
 if(rows.length!==1){await load();throw Error("Another device updated this scorecard. Review the current scores and try again.")}
 await load();
}
async function run(task){if(busy)return;busy=true;notice="";const controls=[...root.querySelectorAll("button")];controls.forEach(x=>x.disabled=true);try{await task()}catch(e){notice=e.message||String(e);render()}finally{busy=false;root.querySelectorAll("button").forEach(x=>x.disabled=false)}}
root.addEventListener("submit",e=>{e.preventDefault();const f=new FormData(e.target),type=e.target.dataset.form;run(async()=>{
 if(type==="login"){check(await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")}));return}
 if(type==="register"){const data=check(await db.auth.signUp({email:f.get("email"),password:f.get("password")}));if(!data.session)show("Check your email to confirm your account.");return}
 if(type==="createGroup"){const g=check(await db.from("gn_groups").insert({name:String(f.get("name")).trim()}).select().single());view="home";await load(g.id);return}
 if(type==="joinGroup"){const id=check(await db.rpc("gn_join_group",{code:String(f.get("code")).trim()}));view="home";await load(id);return}
 if(!group)throw Error("Select a family group.");
 if(type==="player"){check(await db.from("gn_players").insert({group_id:group.id,name:String(f.get("name")).trim()}));await load();return}
 if(type==="game"||type==="editGame"){
  if(type==="editGame"&&editing?.id==="skyjo"){
   editDraft={target:f.get("target")};
   const rules=withTarget(SKYJO,f.get("target"));
   const rows=check(await db.from("gn_groups").update({skyjo_default_target:rules.target}).eq("id",group.id).eq("skyjo_default_target",editing.target).select("id"));
   if(rows.length!==1){await load();editing=skyjoTemplate();throw Error("Skyjo settings changed on another device. Review your value and save again.")}
  }else{
   const draft={name:f.get("name"),win_direction:f.get("direction"),end_mode:f.get("mode"),target:f.get("target"),min_players:f.get("min"),max_players:f.get("max")};
   if(type==="editGame")editDraft=draft;
   const values=validateGameTemplate(draft);
   if(type==="game")check(await db.from("gn_games").insert({group_id:group.id,...values}));
   else{
    if(!editing)throw Error("No game selected.");
    const rows=check(await db.from("gn_games").update({...values,revision:editing.revision+1}).eq("id",editing.id).eq("group_id",group.id).eq("revision",editing.revision).select("id"));
    if(rows.length!==1){await load();editing=games.find(g=>g.id===editing.id)??null;throw Error("Game settings changed on another device. Review your values and save again.")}
   }
  }
  view=type==="editGame"?"manageGames":view;editing=null;editDraft=null;await load();show(type==="game"?"Custom game created.":"Game settings saved.");return;
 }
 if(type==="start"){const chosen=new Set(f.getAll("player")),p=players.filter(x=>chosen.has(x.id)).map(x=>({id:x.id,name:x.name}));if(p.length<template.min_players||p.length>template.max_players)throw Error("Select "+template.min_players+" to "+template.max_players+" players.");const {name,win_direction,end_mode,target,min_players,max_players}=template;let rules={name,win_direction,end_mode,target,min_players,max_players,kind:template.kind||"custom"};if(end_mode==="target")rules=withTarget(rules,f.get("target"));const s=check(await db.from("gn_sessions").insert({group_id:group.id,players:p,rules}).select().single());selected=s.id;view="session";await load();return}
 if(type==="target"){const s=sessions.find(x=>x.id===selected);if(!s||s.status!=="active")throw Error("Only active games can change target.");const rules=withTarget(s.rules,f.get("target"));if(rules.target===s.rules.target)return;const end=isComplete({...s,rules});if(end&&!confirm("A player has already reached this target. Finish the game now?"))return;await updateScore(s,s.rounds,end?"completed":"active",rules);show(end?"Game complete!":"Target updated for this game.");return}
 if(type==="round"){const s=sessions.find(x=>x.id===selected);if(!s)throw Error("Scorecard not found.");const raw=Object.fromEntries(s.players.map(p=>[p.id,int(f.get("score_"+p.id))]));const round=scoreRound(s,raw,s.rules.kind==="skyjo"?f.get("finisher"):null);const rounds=[...s.rounds,round];const end=isComplete({...s,rounds});await updateScore(s,rounds,end?"completed":"active");if(end)show("Game complete!");return}
})});
root.addEventListener("click",e=>{const b=e.target.closest("[data-action]");if(!b)return;const a=b.dataset.action,id=b.dataset.id;run(async()=>{
 if(a==="home"){view="home";await load();return}
 if(a==="groups"){view="groups";render();return}
 if(a==="copyInvite"){await navigator.clipboard.writeText(group.invite_code);show("Invitation copied.");return}
 if(a==="manageGames"){view="manageGames";editing=null;editDraft=null;await load();return}
 if(a==="editGame"){editing=id==="skyjo"?skyjoTemplate():games.find(x=>x.id===id);if(!editing)throw Error("Game not found.");editDraft=null;view="editGame";render();return}
 if(a==="start"){template=id==="skyjo"?skyjoTemplate():games.find(x=>x.id===id);if(!template)throw Error("Game not found.");view="start";render();return}
 if(a==="open"){selected=id;view="session";await load();return}
 if(a==="finish"){
  const game=sessions.find(x=>x.id===id);if(!game||game.status!=="active")throw Error("This game is no longer open.");
  const message=game.rounds.length?"End this game now? The current recorded scores will determine the winner. Unsaved scores will not be included.":"End this game now? No rounds have been recorded, so it will be saved in history without a winner.";
  if(!confirm(message))return;
  await updateScore(game,game.rounds,"completed");show("Game ended and saved to history.");return;
 }
 const s=sessions.find(x=>x.id===selected);if(!s)throw Error("Scorecard not found.");
 if(a==="undo"&&s.rounds.length&&confirm("Remove the most recent round?")){const rounds=s.rounds.slice(0,-1);await updateScore(s,rounds,isComplete({...s,rounds})?"completed":"active");}
})});
root.addEventListener("change",e=>{if(e.target.id==="group-select"){const id=e.target.value;view="home";run(()=>load(id))}});
logout.addEventListener("click",()=>run(async()=>{check(await db.auth.signOut());account=null;await load()}));
db.auth.onAuthStateChange((_event,session)=>{const next=session?.user||null;if(next?.id===account?.id&&_event!=="INITIAL_SESSION")return;account=next;view="home";setTimeout(()=>load().catch(e=>{notice=e.message;render()}),0)});
