import {test,expect} from '@playwright/test'
const family='family-qa',user='qa-user',player='p1'
const games=[{id:'sky',family_id:null,stock_key:'skyjo',name:'Skyjo',kind:'skyjo',win_direction:'low',end_mode:'target',target:100,min_players:2,max_players:8,revision:0},{id:'take',family_id:null,stock_key:'take-5',name:'Take 5',kind:'custom',win_direction:'low',end_mode:'manual',target:null,min_players:2,max_players:12,revision:0}]
for(const [key,name,mode,target,min,max] of [['qwirkle','Qwirkle','manual',null,2,4],['sequence','Sequence','rounds',1,2,12],['trio','Trio','rounds',1,3,6],['mille-bornes','Mille Bornes','target',1000,2,6],['blank-slate','Blank Slate','target',25,3,8],['drawful-2','Drawful 2 (Netflix)','rounds',1,3,8]])games.push({id:key,stock_key:key,name,family_id:null,kind:'custom',win_direction:'high',end_mode:mode,target,min_players:min,max_players:max,revision:0})
for(const game of games){game.play_format=['sequence','trio','mille-bornes'].includes(game.stock_key)?'optional':'individual';game.created_at='2026-01-01T00:00:00Z'}
const players=[{id:player,family_id:family,user_id:user,name:'Alex',archived:false},{id:'p2',family_id:family,user_id:null,name:'Taylor',archived:false}]
players.push({id:'p3',family_id:family,user_id:null,name:'Jordan',archived:false},{id:'p4',family_id:family,user_id:null,name:'Morgan',archived:false})
test('mobile family game workflow, manual ending and championship',async({page})=>{
 const sessionUser={id:user,aud:'authenticated',role:'authenticated',email:'qa@example.invalid',app_metadata:{},user_metadata:{homeops_theme:'original'},created_at:'2026-01-01T00:00:00Z'}
 const token='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.'+Buffer.from(JSON.stringify({sub:user,role:'authenticated',exp:Math.floor(Date.now()/1000)+3600})).toString('base64url')+'.signature'
 const session={access_token:token,refresh_token:'mock-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:sessionUser}
 let sessions=[],settings=[]
 const ok=(route,data,headers={})=>route.fulfill({status:200,contentType:'application/json',headers,body:JSON.stringify(data)})
 await page.route('https://lospezrjryokladczfoj.supabase.co/**',async route=>{
  const req=route.request(),url=new URL(req.url()),p=url.pathname,method=req.method()
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}
  if(method==='OPTIONS')return route.fulfill({status:204,headers})
  if(p==='/auth/v1/token')return ok(route,session,headers)
  if(p==='/auth/v1/user')return ok(route,sessionUser,headers)
  if(p.endsWith('/rpc/gn_sync_family_players'))return ok(route,1,headers)
  if(p.endsWith('/rpc/gn_start_game')||p.endsWith('/rpc/gn_start_team_game')){
   const b=req.postDataJSON(),g=games.find(g=>g.id===b.p_game_id)
   sessions.push({id:'session-'+sessions.length,family_id:family,game_id:g.id,rules:{...g,target:b.p_target??g.target},players:players.filter(p=>b.p_player_ids.includes(p.id)).map(({id,name})=>({...{id,name},...(b.p_teams?{team:b.p_teams[id]}:{})})),rounds:[],status:'active',revision:0,created_at:new Date().toISOString(),finished_at:null})
   return ok(route,sessions.at(-1).id,headers)
  }
  if(p.endsWith('/rpc/gn_leaderboard_by_format')){
   const b=req.postDataJSON();expect(b.p_family_id).toBe(family);return ok(route,[{player_id:'p1',player_name:'Alex',game_id:b.p_game_id,game_name:b.p_game_id?'Skyjo':null,win_direction:b.p_game_id?'low':null,games_played:1,total_score:10,average_score:10,average_championship_points:0,wins:1,game_types:1,rule_variants:1,eligible:b.p_min_games<=1,championship_rank:b.p_min_games<=1?1:null,individual_games:b.p_format==='teams'?0:1,team_games:b.p_format==='teams'?1:0,rank_basis:b.p_game_id&&b.p_format!=='teams'?'raw':'placement'}],headers)
  }
  if(p.endsWith('/family_memberships'))return ok(route,[{family_id:family,user_id:user,family_groups:{id:family,name:'QA Family',timezone:'America/Chicago'}}],headers)
  if(p.endsWith('/gn_games')){expect(url.searchParams.get('or')).toBe('(family_id.is.null,family_id.eq.'+family+')');return ok(route,games,headers)}
  if(p.endsWith('/gn_players')){if(method==='POST'){const b=req.postDataJSON();expect(b.family_id).toBe(family);const guest={id:'guest-'+players.length,user_id:null,archived:false,...b};players.push(guest);return ok(route,guest,headers)}return ok(route,players,headers)}
  if(p.endsWith('/gn_family_game_settings')){
   if(method==='POST'){settings=[req.postDataJSON()];return route.fulfill({status:201,headers})}
   return ok(route,settings,headers)
  }
  if(p.endsWith('/gn_sessions')){
   if(method==='PATCH'){
    const id=url.searchParams.get('id').slice(3),s=sessions.find(s=>s.id===id)
    Object.assign(s,req.postDataJSON());s.finished_at=s.status==='completed'?new Date().toISOString():null
    return ok(route,s,headers)
   }
   const rows=sessions.filter(s=>s.status===url.searchParams.get('status')?.slice(3))
   return ok(route,rows,{...headers,'content-range':rows.length?'0-'+(rows.length-1)+'/'+rows.length:'*/0'})
  }
  return route.fulfill({status:404,headers,body:'unexpected route '+p})
 })
 await page.goto('/')
 await page.getByLabel('Email',{exact:true}).fill('qa@example.invalid')
 await page.getByLabel('Password',{exact:true}).fill('password')
 await page.getByRole('button',{name:'Sign in',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Game Night',exact:true})).toBeVisible()
 await expect(page.getByLabel('Choose family')).toHaveValue(family)
 await page.getByRole('button',{name:'Manage games'}).click()
 await page.locator('.gn-game-tile').filter({has:page.getByRole('heading',{name:'Skyjo',exact:true})}).getByRole('button',{name:'Edit default'}).click()
 await page.getByLabel('Default target score').fill('150')
 await page.getByRole('button',{name:'Save changes'}).click()
 await expect(page.getByText(/Target 150/)).toBeVisible()
 await page.getByRole('navigation',{name:'Game Night sections'}).getByRole('button',{name:'Play',exact:true}).click()
 await page.locator('.gn-game-tile').filter({has:page.getByRole('heading',{name:'Skyjo',exact:true})}).getByRole('button',{name:'Play',exact:true}).click()
 await expect(page.getByLabel('Target score for this game')).toHaveValue('150')
 await page.getByLabel('Alex',{exact:true}).check()
 await page.getByLabel('Guest name',{exact:true}).fill('Casey')
 await page.getByRole('button',{name:'Add guest',exact:true}).click()
 await expect(page.getByLabel('Casey',{exact:true})).toBeChecked()
 await expect(page.getByLabel('Alex',{exact:true})).toBeChecked()
 await page.getByLabel('Casey',{exact:true}).uncheck()
 await page.getByLabel('Taylor',{exact:true}).check()
 await page.getByRole('button',{name:'Start game'}).click()
 await page.getByLabel('Alex score').fill('20')
 await page.getByLabel('Taylor score').fill('10')
 await page.getByLabel('Who ended this round?').selectOption('p1')
 await page.getByRole('button',{name:'Save round'}).click()
 await expect(page.getByText('40',{exact:true}).first()).toBeVisible()
 await page.getByRole('button',{name:'End Game Now'}).click()
 await page.getByRole('dialog').getByRole('button',{name:'Confirm'}).click()
 await expect(page.getByRole('heading',{name:'Taylor wins!'})).toBeVisible()
 await page.getByRole('navigation',{name:'Game Night sections'}).getByRole('button',{name:'Standings'}).click()
 await expect(page.getByText('Provisional',{exact:true})).toBeVisible()
 await page.getByLabel('Minimum games to qualify').fill('1')
 await expect(page.getByRole('heading',{name:'Alex leads'})).toBeVisible()
 await expect(page.locator('.gn-leader-table')).not.toContainText('Taylor')
 await expect(page.locator('.gn-leader-table')).not.toContainText('Casey')
 await page.getByLabel('Competition').selectOption('sky')
 await expect(page.getByRole('heading',{name:'Skyjo leaderboard'})).toBeVisible()
 await page.getByLabel('Play format',{exact:true}).selectOption('teams')
 await expect(page.getByRole('columnheader',{name:'Avg placement'})).toBeVisible()
 await page.getByRole('navigation',{name:'Game Night sections'}).getByRole('button',{name:'History'}).click()
 await expect(page.getByRole('button',{name:'View results'})).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
 await page.getByRole('navigation',{name:'Game Night sections'}).getByRole('button',{name:'Play',exact:true}).click()
 for(const g of games) await expect(page.getByRole('heading',{name:g.name,exact:true})).toBeVisible()
 await page.locator('.gn-game-tile').filter({has:page.getByRole('heading',{name:'Sequence',exact:true})}).getByRole('button',{name:'Play',exact:true}).click()
 for(const name of ['Alex','Taylor','Jordan','Morgan'])await page.getByLabel(name,{exact:true}).check()
 await expect(page.getByLabel('Play format')).toHaveValue('2')
 await page.getByLabel('Jordan team',{exact:true}).selectOption('2')
 await expect(page.getByRole('button',{name:'Start game'})).toBeDisabled()
 await page.getByLabel('Jordan team',{exact:true}).selectOption('1')
 await page.getByRole('button',{name:'Start game'}).click()
 await page.getByLabel('Winning team').selectOption('team:1')
 await page.getByRole('button',{name:'Save winner'}).click()
 await expect(page.getByRole('heading',{name:/Team 1.*wins!/})).toBeVisible()
 expect(sessions.at(-1).rounds[0].raw).toEqual({p1:1,p2:0,p3:1,p4:0})
 await page.getByRole('navigation',{name:'Game Night sections'}).getByRole('button',{name:'Play',exact:true}).click()
 await page.locator('.gn-game-tile').filter({has:page.getByRole('heading',{name:'Drawful 2 (Netflix)',exact:true})}).getByRole('button',{name:'Play',exact:true}).click()
 for(const name of ['Alex','Taylor','Jordan'])await page.getByLabel(name,{exact:true}).check()
 await page.getByRole('button',{name:'Start game'}).click()
 await page.getByLabel('Alex score').fill('1200')
 await page.getByLabel('Taylor score').fill('4500')
 await page.getByLabel('Jordan score').fill('2000')
 await page.getByRole('button',{name:'Save final scores'}).click()
 await expect(page.getByRole('heading',{name:'Taylor wins!'})).toBeVisible()
})
