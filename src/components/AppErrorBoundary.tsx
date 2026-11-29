import {Component,type ErrorInfo,type ReactNode} from 'react'
import {AlertTriangle,RefreshCw} from 'lucide-react'

type Props={children:ReactNode}
type State={failed:boolean}
export default class AppErrorBoundary extends Component<Props,State>{
 state:State={failed:false}
 static getDerivedStateFromError():State{return {failed:true}}
 componentDidCatch(error:Error,info:ErrorInfo){
  // Do not report error stacks or personal task data to third parties.
  if(import.meta.env.DEV)console.error('HomeOps HQ UI error',error,info)
 }
 render(){
  if(!this.state.failed)return this.props.children
  return <main role="alert" style={{minHeight:'90vh',display:'flex',alignItems:'center',justifyContent:'center',padding:24,background:'#f7faf5',color:'#385c43'}}>
   <div style={{maxWidth:440,padding:30,background:'white',border:'1px solid #e3ece0',borderRadius:17,textAlign:'center'}}>
    <AlertTriangle size={35} style={{color:'#b58c59',marginBottom:12}} aria-hidden="true"/>
    <h1 style={{fontSize:23,fontWeight:900,margin:'8px 0'}}>HomeOps HQ couldn't display this page.</h1>
    <p style={{lineHeight:1.7,fontSize:14,color:'#718e78',marginBottom:20}}>Your information is still stored in your account. Reload to try again. If this keeps happening, contact the site administrator.</p>
    <button type="button" onClick={()=>window.location.reload()} style={{display:'inline-flex',gap:8,alignItems:'center',padding:'12px 19px',background:'#347653',border:0,borderRadius:9,color:'white',fontWeight:800}}><RefreshCw size={17}/> Reload HomeOps HQ</button>
   </div>
  </main>
 }
}
