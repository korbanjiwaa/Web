import {createContext,useContext,useEffect,useState,type PropsWithChildren} from 'react';
import {AppState,Platform} from 'react-native';
import type {Session} from '@supabase/supabase-js';
import {supabase} from '../lib/supabase';
type AuthValue={session:Session|null;loading:boolean;authError:string;local:boolean;hasAccess:boolean;enterLocal:()=>void;logout:()=>Promise<void>};
const AuthContext=createContext<AuthValue|null>(null);
export function AuthProvider({children}:PropsWithChildren){
 const [session,setSession]=useState<Session|null>(null);
 const [loading,setLoading]=useState(!!supabase);
 const [authError,setAuthError]=useState('');
 const [local,setLocal]=useState(false);
 useEffect(()=>{
  if(!supabase)return;
  const client=supabase;let active=true;let version=0;
  const {data:{subscription}}=client.auth.onAuthStateChange((_event,next)=>{
   version++;if(active){setSession(next);setLoading(false);if(next)setLocal(false);}
  });
  const initialVersion=version;
  client.auth.getSession().then(({data,error})=>{
   if(!active||version!==initialVersion)return;
   if(error)throw error;
   setSession(data.session);
  }).catch(error=>{if(active&&version===initialVersion)setAuthError(error instanceof Error?error.message:String(error));})
   .finally(()=>{if(active)setLoading(false);});
  const appState=Platform.OS==='web'?null:AppState.addEventListener('change',state=>{
   if(state==='active')client.auth.startAutoRefresh();else client.auth.stopAutoRefresh();
  });
  if(Platform.OS!=='web'&&AppState.currentState==='active')client.auth.startAutoRefresh();
  return()=>{active=false;subscription.unsubscribe();appState?.remove();if(Platform.OS!=='web')client.auth.stopAutoRefresh();};
 },[]);
 async function logout(){
  if(local){setLocal(false);return;}
  if(supabase){const {error}=await supabase.auth.signOut();if(error)throw error;}
  setSession(null);
 }
 return <AuthContext.Provider value={{session,loading,authError,local,hasAccess:!!session||local,enterLocal:()=>setLocal(true),logout}}>{children}</AuthContext.Provider>;
}
export function useAuth(){
 const ctx=useContext(AuthContext);if(!ctx)throw Error('AuthProvider diperlukan.');return ctx;
}
