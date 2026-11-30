// Compile-only negative contract tests.
import {db} from '../supabase'
function check(){
 // @ts-expect-error invalid table
 db.from('gn_nonexistent_table')
 // @ts-expect-error invalid column
 db.from('gn_games').update({nonexistent_column:42})
 // @ts-expect-error invalid RPC
 db.rpc('gn_nonexistent_rpc',{})
 // @ts-expect-error invalid argument
 db.rpc('gn_start_game',{p_family_id:42,p_game_id:'x',p_player_ids:[]})
}
void check
