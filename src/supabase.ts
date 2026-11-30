import {createClient} from '@supabase/supabase-js'
import type {Database} from './lib/database.types'
export const db=createClient<Database>(import.meta.env.VITE_SUPABASE_URL||'https://lospezrjryokladczfoj.supabase.co',import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||'sb_publishable_h9PqK6uO262YZwUA3BGRtQ_5U8UkJ_y')
export const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export const addDays=(date:string,n:number)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export const nice=(date:string)=>date?new Date(date.substring(0,10)+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}):'—'
export const ratings=["I'd fight a raccoon for seconds",'Pretty good','Fills a hole','Could be better',"I'll pass, thanks"]
