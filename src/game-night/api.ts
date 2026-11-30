import type {SupabaseClient} from '@supabase/supabase-js'
import type {Database} from '../lib/database.types'
import type {Game,Player,Scorecard,Standing,GameSettings} from './types'
import {decodeCard,decodeGame,decodeStanding} from './database-decode'
import {validateGameTemplate} from './scoring.mjs'
function checked<T>(r:{data:T;error:unknown}):T{if(r.error)throw r.error;return r.data}
export function errorText(error:unknown){return typeof error==='object'&&error!==null&&'message' in error?String(error.message):String(error||'Something went wrong.')}
export const HISTORY_PAGE=25
export function createGameNightApi(db:SupabaseClient<Database>,familyId:string){
 
 return {
 async load(){
  checked(await db.rpc('gn_sync_family_players',{p_family_id:familyId}))
  const [games,players,settings,active,history,members]=await Promise.all([
   db.from('gn_games').select('*').or('family_id.is.null,family_id.eq.'+familyId).order('name'),
   db.from('gn_players').select('*').eq('family_id',familyId).order('name'),db.from('gn_family_game_settings').select('*').eq('family_id',familyId),
   db.from('gn_sessions').select('*').eq('family_id',familyId).eq('status','active').order('created_at',{ascending:false}),
   db.from('gn_sessions').select('*',{count:'exact'}).eq('family_id',familyId).eq('status','completed').order('finished_at',{ascending:false}).order('id').range(0,HISTORY_PAGE-1),
   db.from('family_memberships').select('user_id').eq('family_id',familyId)
  ])
  const roster=checked(players)??[]
  const current=new Set((checked(members)??[]).map(m=>m.user_id))
  return {games:(checked(games)??[]).map(decodeGame),players:roster,settings:checked(settings)??[],active:(checked(active)??[]).map(decodeCard),history:(checked(history)??[]).map(decodeCard),historyCount:history.count??0,current}
 },
 async historyPage(page:number){const r=await db.from('gn_sessions').select('*',{count:'exact'}).eq('family_id',familyId).eq('status','completed').order('finished_at',{ascending:false}).order('id').range(page*HISTORY_PAGE,(page+1)*HISTORY_PAGE-1);return {rows:(checked(r)??[]).map(decodeCard),count:r.count??0}},
 async leaderboard(gameId:string,from:string,to:string,min:number,format:string){return (checked(await db.rpc('gn_leaderboard_by_format',{p_family_id:familyId,p_from:from||undefined,p_to:to||undefined,p_game_id:gameId||undefined,p_min_games:min,p_format:format}))??[]).map(decodeStanding)},
 async start(gameId:string,players:string[],target:number|null,teams?:Record<string,number>){const params={p_family_id:familyId,p_game_id:gameId,p_player_ids:players,p_target:target??undefined};return checked(await (teams?db.rpc('gn_start_team_game',{...params,p_teams:teams}):db.rpc('gn_start_game',params))) as string},
 async update(card:Scorecard,changes:Partial<Pick<Scorecard,'rounds'|'status'|'rules'>>){
  const result=checked(await db.from('gn_sessions').update({...changes,revision:card.revision+1}).eq('family_id',familyId).eq('id',card.id).eq('revision',card.revision).select('*').maybeSingle())
  if(!result)throw Error('This scorecard changed on another device. Refresh it before saving again.')
  return decodeCard(result)
 },
 async saveGame(draft:Record<string,unknown>,existing?:Game){
  const validated=validateGameTemplate(draft)
  const format=String(draft.play_format??'individual')
  if(!['individual','optional','teams'].includes(format))throw Error('Choose a valid play format.')
  const minimum=Math.max(4,validated.min_players)
  if(format==='teams'&&minimum+(minimum%2)>validated.max_players)throw Error('Team-only games need a player range that permits at least two equal teams.')
  const values={...validated,play_format:format}
  if(existing){
   const data=checked(await db.from('gn_games').update({...values,revision:existing.revision+1}).eq('family_id',familyId).eq('id',existing.id).eq('revision',existing.revision).select('id').maybeSingle())
   if(!data)throw Error('Game settings changed. Refresh and try again.')
  }else checked(await db.from('gn_games').insert({family_id:familyId,...values}))
 },
 async setDefault(gameId:string,target:number){checked(await db.from('gn_family_game_settings').upsert({family_id:familyId,game_id:gameId,default_target:target},{onConflict:'family_id,game_id'}))},
 async resetDefault(gameId:string){checked(await db.from('gn_family_game_settings').delete().eq('family_id',familyId).eq('game_id',gameId))},
 async addGuest(name:string){const clean=name.trim();if(!clean||clean.length>80)throw Error('Enter a guest name of 1–80 characters.');const guest=checked(await db.from('gn_players').insert({family_id:familyId,name:clean}).select('*').single());if(!guest)throw Error('Guest was not returned');return guest},
 async editPlayer(playerId:string,changes:Partial<Pick<Player,'name'|'archived'>>){const r=checked(await db.from('gn_players').update(changes).eq('family_id',familyId).eq('id',playerId).select('id').maybeSingle());if(!r)throw Error('Player not found.')}
 }
}
