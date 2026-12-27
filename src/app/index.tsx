import {Redirect,router} from 'expo-router';
import {useState} from 'react';
import {ScrollView,Text,TextInput,View} from 'react-native';
import {useAuth} from '../contexts/AuthContext';
import {useTheme} from '../contexts/ThemeContext';
import {makeHomeStyles} from '../styles/home';
import {Button} from '../components/Button';
import {supabase} from '../lib/supabase';
export default function Login(){
 const {loading,hasAccess,enterLocal,authError}=useAuth();
 const {palette,darkMode,toggle}=useTheme();const s=makeHomeStyles(palette);
 const [email,setEmail]=useState('');const [password,setPassword]=useState('');
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 async function auth(register:boolean){
  if(!supabase||busy)return;
  if(!email.trim()||password.length<6){setMessage('Masukkan email dan password minimal 6 karakter.');return;}
  setBusy(true);setMessage('');
  try {
   if(register){const {data,error}=await supabase.auth.signUp({email:email.trim(),password});if(error)throw error;setMessage(data.session?'Registrasi berhasil.':'Periksa email konfirmasi sebelum login.');}
   else {const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(error)throw error;}
  }catch(error){setMessage(error instanceof Error?error.message:String(error));}finally{setBusy(false);}
 }
 if(loading)return <View style={s.page}><Text style={s.text}>Memuat sesi...</Text></View>;
 if(hasAccess)return <Redirect href="/dashboard"/>;
 return <ScrollView contentContainerStyle={s.page}>
  <Text style={s.kicker}>SLEEP WELL · LIVE WELL</Text><Text style={s.title}>SleepTrack</Text><Text style={s.text}>Catat istirahatmu setiap hari.</Text>
  <View style={s.card}><Text style={s.heading}>Masuk akun</Text>
   <TextInput style={s.input} placeholder="Email" placeholderTextColor={palette.muted} autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail}/>
   <TextInput style={s.input} placeholder="Password" placeholderTextColor={palette.muted} secureTextEntry value={password} onChangeText={setPassword}/>
   <Button label={busy?'Memproses...':'Login'} disabled={!supabase||busy} onPress={()=>void auth(false)}/>
   <Button label="Register" disabled={!supabase||busy} onPress={()=>void auth(true)}/>
   {!!(message||authError)&&<Text style={s.text}>{message||authError}</Text>}
   {!supabase&&<Text style={s.text}>Supabase belum dikonfigurasi. Isi .env untuk mode akun.</Text>}
   <Button label="Coba mode lokal (tanpa akun)" disabled={busy} onPress={enterLocal}/>
   <Button label="Notifikasi & pengingat" onPress={()=>router.push('/notifications')}/>
   <Button label={darkMode?'Tema terang':'Tema gelap'} onPress={toggle}/>
  </View>
 </ScrollView>;
}
