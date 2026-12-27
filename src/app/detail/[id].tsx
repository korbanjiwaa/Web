import {useEffect,useState} from 'react';
import {router,useLocalSearchParams} from 'expo-router';
import {ScrollView,View,Text,Image} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAuth} from '../../contexts/AuthContext';
import {useTheme} from '../../contexts/ThemeContext';
import {makeHomeStyles} from '../../styles/home';
import {Button} from '../../components/Button';
import {supabase} from '../../lib/supabase';
import {getRemotePhotoUrl} from '../../lib/photo-storage';
import {ENTRY_FIELDS,qualityLabel,type Entry} from '../../lib/entries';

export default function Detail(){
 const {id}=useLocalSearchParams<{id:string}>();
 const {session,local}=useAuth();const uid=session?.user.id;
 const key=String(id)+'|'+(local?'local':uid??'none');
 const {palette}=useTheme();const s=makeHomeStyles(palette);
 const [result,setResult]=useState<{key:string;entry:Entry|null;error:string}|null>(null);
 useEffect(()=>{
  let active=true;
  async function read(){
   try {
    if(typeof id!=='string'||!id)throw Error('ID catatan tidak valid.');
    let entry:Entry|null=null;
    if(local){
     const all=JSON.parse(await AsyncStorage.getItem('sleeptrack-local-v1')??'[]') as Entry[];
     entry=all.find(x=>x.id===id)??null;
    }else if(uid&&supabase){
     const {data,error}=await supabase.from('sleep_logs').select(ENTRY_FIELDS).eq('user_id',uid).eq('id',id).maybeSingle();
     if(error)throw error;
     entry=data?{...data,photo_url:data.photo_path?await getRemotePhotoUrl(data.photo_path):null}:null;
    }
    if(active)setResult({key,entry,error:entry?'':'Catatan tidak ditemukan atau tidak dapat diakses.'});
   }catch(error){if(active)setResult({key,entry:null,error:error instanceof Error?error.message:String(error)});}
  }
  void read();return()=>{active=false;};
 },[id,key,local,uid]);
 const current=result?.key===key?result:null;
 const e=current?.entry;
 const uri=local?e?.photo_path:e?.photo_url;
 return <ScrollView contentContainerStyle={s.page}>
  {!current?<Text style={s.text}>Memuat catatan...</Text>:!e?<Text style={s.text}>{current.error}</Text>:
   <View style={s.card}><Text style={s.title}>{e.display_name||'Catatan tidur'}</Text>
   <Text style={s.text}>{e.sleep_date||new Date(e.created_at).toLocaleDateString()}</Text>
   <Text style={s.big}>{Math.floor(e.minutes/60)}j {e.minutes%60}m</Text><Text style={s.heading}>{e.sleep} – {e.wake}</Text>
   <Text style={s.text}>Kualitas: {qualityLabel(e.quality)}</Text><Text style={s.text}>Mood: {e.mood||'Tidak diisi'}</Text>
   <Text style={s.text}>Catatan: {e.note||'Tidak diisi'}</Text>
   {!!e.location&&<Text style={s.text}>GPS: {e.location}</Text>}{!!e.document&&<Text style={s.text}>Dokumen: {e.document}</Text>}{!!uri&&<Image source={{uri}} style={s.photo}/>}</View>}
  <Button label="Kembali" onPress={()=>router.canGoBack()?router.back():router.replace('/dashboard')}/>
 </ScrollView>;
}
