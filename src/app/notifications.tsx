import {useTheme,type Palette} from '../contexts/ThemeContext';
import {router} from 'expo-router';
import {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Clipboard from 'expo-clipboard';
import {ensurePermission, isNative, registerForPushNotificationsAsync, scheduleSleepNotification} from '../lib/notifications';
import {useNotificationStatus} from '../lib/notification-context';
import {routeToMissionScreen, type SleepScreen} from '../lib/notification-routing';

const destinations: {value: SleepScreen; label: string}[] = [
  {value:'bedtime',label:'Tidur'},
  {value:'wake-up',label:'Bangun'},
  {value:'home',label:'Beranda'},
];

function Button({label, onPress, disabled=false, secondary=false}: {label:string;onPress:()=>void;disabled?:boolean;secondary?:boolean}) {
  const {palette}=useTheme();const s=makeStyles(palette);
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,secondary && s.secondary,disabled && {opacity:0.45}]}><Text style={s.buttonText}>{label}</Text></Pressable>;
}

export default function NotificationScreen() {
  const {palette}=useTheme();const s=makeStyles(palette);
  const {received,response} = useNotificationStatus();
  const [target,setTarget] = useState<SleepScreen>('bedtime');
  const [seconds,setSeconds] = useState('10');
  const [scheduled,setScheduled] = useState<Notifications.NotificationRequest[]>([]);
  const [token,setToken] = useState('');
  const [busy,setBusy] = useState(false);
  const [status,setStatus] = useState('Siap untuk pengujian.');
  const running = useRef(false);

  const refresh = useCallback(async () => {
    if (!isNative) return;
    const all = await Notifications.getAllScheduledNotificationsAsync();
    setScheduled(all.filter(item => item.content.data?.source === 'sleeptrack-local'));
  }, []);
  useEffect(() => {
    const update = () => { void refresh().catch(e => setStatus(String(e))); };
    update();
    const sub = AppState.addEventListener('change',state => { if(state === 'active') update(); });
    return () => sub.remove();
  }, [refresh,received,response]);

  async function run(action:()=>Promise<string>) {
    if (running.current) return;
    running.current=true; setBusy(true);
    try { setStatus(await action()); }
    catch (e) { setStatus('Gagal: '+(e instanceof Error ? e.message : String(e))); }
    finally { running.current=false; setBusy(false); }
  }

  async function schedule(delayed:boolean) {
    const delay = delayed ? Number(seconds) : 0;
    if (delayed && (!Number.isInteger(delay) || delay < 1 || delay > 3600)) {
      setStatus('Masukkan waktu 1–3600 detik.'); return;
    }
    await run(async () => {
      const id = await scheduleSleepNotification(target, delay);
      await refresh();
      return delayed ? 'Terjadwal '+delay+' detik. ID: '+id : 'Notifikasi instan dipicu. ID: '+id;
    });
  }

  const payload = JSON.stringify({screen:target},null,2);
  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.kicker}>SLEEPTRACK · MODUL 6</Text>
      <Text style={s.title}>Notifikasi & pengingat</Text>
      <Button label="Kembali" secondary onPress={()=>router.canGoBack()?router.back():router.replace('/')} />
      <Text style={s.text}>Atur pengingat tidur dan uji navigasi saat notifikasi diketuk.</Text>
      {!isNative && <Text style={s.warning}>Buka di Android/iOS. Browser tidak mendukung demo notifikasi native.</Text>}

      <View style={s.card}>
        <Text style={s.heading}>Izin notifikasi</Text>
        <Button label="Periksa / minta izin" disabled={!isNative||busy} onPress={()=>void run(async()=>{await ensurePermission();return 'Izin notifikasi diberikan.';})} />
        {isNative && <Button label="Buka pengaturan HP" secondary onPress={()=>void Linking.openSettings().catch(e=>setStatus(String(e)))} />}
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Notifikasi lokal</Text>
        <Text style={s.text}>Tujuan ketika notifikasi diketuk</Text>
        <View style={s.row}>{destinations.map(item=>(
          <Pressable key={item.value} accessibilityRole="button" accessibilityState={{selected:target===item.value}} onPress={()=>setTarget(item.value)} style={[s.choice,target===item.value && s.selected]}>
            <Text style={s.buttonText}>{item.label}</Text>
          </Pressable>
        ))}</View>
        <Button label="Kirim sekarang" disabled={!isNative||busy} onPress={()=>void schedule(false)}/>
        <Text style={s.text}>Tunda (detik)</Text>
        <TextInput style={s.input} keyboardType="number-pad" value={seconds} onChangeText={setSeconds} />
        <Button label="Jadwalkan notifikasi" disabled={!isNative||busy} onPress={()=>void schedule(true)}/>
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Jadwal aktif ({scheduled.length})</Text>
        {!scheduled.length && <Text style={s.text}>Belum ada notifikasi terjadwal.</Text>}
        {scheduled.map(item=><View key={item.identifier} style={s.item}>
          <Text style={s.heading}>{item.content.title}</Text>
          <Text style={s.text} selectable>ID: {item.identifier}</Text>
          <Text style={s.text}>Tujuan: {routeToMissionScreen(item.content.data)}</Text>
          <Button label="Batalkan jadwal ini" secondary disabled={busy} onPress={()=>void run(async()=>{
            await Notifications.cancelScheduledNotificationAsync(item.identifier);
            await refresh(); return 'Jadwal dibatalkan: '+item.identifier;
          })}/>
        </View>)}
        <Button label="Refresh daftar jadwal" secondary disabled={!isNative||busy} onPress={()=>void run(async()=>{await refresh();return 'Daftar jadwal diperbarui.';})}/>
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Remote push notification</Text>
        <Text style={s.text}>Gunakan development build di HP fisik dengan project ID dan konfigurasi FCM/APNs.</Text>
        <Button label="Dapatkan Expo Push Token" disabled={!isNative||busy} onPress={()=>void run(async()=>{
          setToken(''); const next=await registerForPushNotificationsAsync(); setToken(next); return 'Expo Push Token berhasil didapatkan.';
        })}/>
        {!!token && <>
          <Text style={s.token} selectable>{token}</Text>
          <Button label="Salin token" secondary onPress={()=>void run(async()=>{await Clipboard.setStringAsync(token);return 'Token disalin.';})}/>
        </>}
        <Text style={s.kicker}>DATA PAYLOAD</Text>
        <Text selectable style={s.token}>{payload}</Text>
        <Button label="Salin payload" secondary onPress={()=>void run(async()=>{await Clipboard.setStringAsync(payload);return 'Payload disalin.';})}/>
        <Button label="Buka Expo Push Tool" secondary onPress={()=>void Linking.openURL('https://expo.dev/notifications').catch(e=>setStatus(String(e)))}/>
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Penerima notifikasi</Text>
        <Text style={s.kicker}>TERAKHIR DITERIMA (FOREGROUND)</Text>
        <Text selectable style={s.text}>{received ? JSON.stringify({title:received.request.content.title,body:received.request.content.body,data:received.request.content.data},null,2) : 'Belum ada.'}</Text>
        <Text style={s.kicker}>TERAKHIR DIKETUK (RESPONSE)</Text>
        <Text selectable style={s.text}>{response ? JSON.stringify({data:response.notification.request.content.data,route:routeToMissionScreen(response.notification.request.content.data)},null,2) : 'Belum ada.'}</Text>
      </View>
      <View style={s.card}><Text style={s.heading}>Status</Text><Text accessibilityLiveRegion="polite" selectable style={s.text}>{busy?'Memproses...':status}</Text></View>
    </ScrollView>
  );
}

const makeStyles=(p:Palette)=>StyleSheet.create({
  page:{padding:20,gap:16,paddingBottom:48,backgroundColor:p.background,flexGrow:1},
  title:{fontSize:30,fontWeight:'800',color:p.title},
  kicker:{color:p.muted,fontSize:12,fontWeight:'700'},
  heading:{fontSize:18,fontWeight:'700',color:p.title},
  text:{color:p.text,lineHeight:22},
  warning:{color:p.error,lineHeight:22},
  card:{backgroundColor:p.card,padding:16,borderRadius:18,gap:12},
  button:{backgroundColor:p.button,padding:13,borderRadius:10},
  secondary:{backgroundColor:'#273457',borderColor:'#616e9c',borderWidth:1},
  buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'},
  row:{flexDirection:'row',gap:8},
  choice:{backgroundColor:'#273457',flex:1,borderRadius:10,borderWidth:1,borderColor:p.button,paddingVertical:12},
  selected:{backgroundColor:p.button,borderColor:'#b9adff'},
  input:{backgroundColor:p.background,color:p.title,padding:13,borderRadius:9,borderWidth:1,borderColor:p.border},
  item:{borderTopWidth:1,borderColor:p.border,paddingTop:12,gap:8},
  token:{backgroundColor:p.background,padding:12,borderRadius:10,color:p.accent,lineHeight:21},
});
