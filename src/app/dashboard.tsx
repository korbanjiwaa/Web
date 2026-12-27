import {router} from 'expo-router';
import {useEffect, useRef, useState} from 'react';
import {Alert, Image, Linking, Modal, Platform, Pressable, ScrollView, Text, TextInput, View} from 'react-native';
import {CameraView, useCameraPermissions, type CameraType} from 'expo-camera';
import * as Location from 'expo-location';
import * as DocumentPicker from 'expo-document-picker';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {getRemotePhotoUrl, persistLocalPhoto, removeLocalPhoto, removeRemotePhoto, uploadRemotePhoto} from '../lib/photo-storage';
import {supabase} from '../lib/supabase';
import {duration, averageMinutes} from '../lib/sleep-stats';
import {WeatherPanel} from '../components/WeatherPanel';

import {useAuth} from '../contexts/AuthContext';
import {useTheme} from '../contexts/ThemeContext';
import {makeHomeStyles} from '../styles/home';
import {ENTRY_FIELDS,localDate,validDate,qualityLabel,type Entry} from '../lib/entries';
import {Button} from '../components/Button';
export default function Home() {
  const {session,local,logout:signOut}=useAuth();
  const {palette,darkMode,toggle}=useTheme(); const s=makeHomeStyles(palette);
  const [busy, setBusy] = useState(false);
  const [sleep, setSleep] = useState('22:00');
  const [wake, setWake] = useState('06:00');
  const [note, setNote] = useState('');
  const [displayName,setDisplayName]=useState('');
  const [date,setDate]=useState(localDate);
  const [quality,setQuality]=useState(3);
  const [mood,setMood]=useState('');
  const [entryState, setEntryState] = useState<{owner: string; entries: Entry[]}>({owner: '', entries: []});
  const [loadedOwner, setLoadedOwner] = useState('');
  const [loc, setLoc] = useState<Location.LocationObject | null>(null);
  const [doc, setDoc] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const [ready, setReady] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editMeta, setEditMeta] = useState<Pick<Entry, 'location' | 'document' | 'photo' | 'photo_path' | 'photo_url'> | null>(null);

  const uid = session?.user.id;
  const owner = local ? 'local' : uid ? `user:${uid}` : 'signed-out';
  const entries = entryState.owner === owner ? entryState.entries : [];
  const loaded = loadedOwner === owner;

  useEffect(() => {
    let active = true;
    if (owner === 'signed-out') return;

    (async () => {
      try {
        let result: Entry[];
        if (owner === 'local') {
          const raw = await AsyncStorage.getItem('sleeptrack-local-v1');
          result = raw
            ? (JSON.parse(raw) as Entry[]).map(entry => ({
                ...entry,
                photo_path: entry.photo_path ?? null,
              }))
            : [];
        } else {
          if (!supabase || !uid) throw Error('Supabase belum siap untuk memuat data.');
          const {data, error} = await supabase
            .from('sleep_logs')
            .select(ENTRY_FIELDS)
            .eq('user_id', uid)
            .order('created_at', {ascending: false});
          if (error) throw error;
          result = await Promise.all((data ?? []).map(async entry => ({
            ...entry,
            photo_url: entry.photo_path ? await getRemotePhotoUrl(entry.photo_path) : null,
          })));
        }
        if (active) {
          setEntryState({owner, entries: result});
          setLoadedOwner(owner);
        }
      } catch (error) {
        Alert.alert('Gagal memuat', error instanceof Error ? error.message : String(error));
      }
    })();

    return () => {
      active = false;
    };
  }, [owner, uid]);

  async function getLocation() {
    try {
      const {status} = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Izin lokasi ditolak');
        return;
      }
      if (!await Location.hasServicesEnabledAsync()) {
        Alert.alert('Aktifkan GPS terlebih dahulu');
        return;
      }
      setLoc(await Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Balanced}));
    } catch (error) {
      Alert.alert('GPS gagal', error instanceof Error ? error.message : String(error));
    }
  }

  async function pickDocument() {
    try {
      const result = await DocumentPicker.getDocumentAsync({multiple: false, copyToCacheDirectory: true});
      if (!result.canceled && result.assets[0]) setDoc(result.assets[0]);
    } catch (error) {
      Alert.alert('Dokumen gagal', error instanceof Error ? error.message : String(error));
    }
  }

  async function openCamera() {
    try {
      const result = permission?.granted ? permission : await requestPermission();
      if (!result.granted) {
        Alert.alert('Izin kamera ditolak', 'Izinkan kamera melalui pengaturan HP.', [
          {text: 'OK'},
          {text: 'Pengaturan', onPress: () => { void Linking.openSettings(); }},
        ]);
        return;
      }
      setReady(false);
      setCamera(true);
    } catch (error) {
      Alert.alert('Kamera gagal', error instanceof Error ? error.message : String(error));
    }
  }

  async function takePhoto() {
    if (!ready || busy || !cameraRef.current) return;
    setBusy(true);
    try {
      const result = await cameraRef.current.takePictureAsync({quality: 0.6, isImageMirror: false, mirror: false});
      if (result) {
        setPhoto(result.uri);
        setCamera(false);
      }
    } catch (error) {
      Alert.alert('Foto gagal', error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setEditId(null);
    setEditMeta(null);
    setNote('');
    setDisplayName('');setDate(localDate());setQuality(3);setMood('');
    setLoc(null);
    setDoc(null);
    setPhoto(null);
  }

  async function save() {
    const minutes = duration(sleep, wake);
    const userId = uid;
    if (!minutes) {
      Alert.alert('Jam tidak valid', 'Gunakan HH:MM dan jam tidur/bangun berbeda.');
      return;
    }
    if(!validDate(date)){Alert.alert('Tanggal tidak valid','Gunakan YYYY-MM-DD.');return;}
    if (!loaded || busy) return;
    if (!local && (!supabase || !userId)) {
      Alert.alert('Gagal menyimpan', 'Login diperlukan.');
      return;
    }

    setBusy(true);
    let localPhotoToCleanup: string | null = null;
    let remotePhotoToCleanup: string | null = null;
    let committed = false;
    const previousPhotoPath = editMeta?.photo_path ?? null;
    let photoPath = previousPhotoPath;
    let photoUrl = local ? photoPath : editMeta?.photo_url ?? null;

    try {
      const id = editId ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      if (photo) {
        const filename = `${id}-${Date.now()}`;
        if (local) {
          photoPath = await persistLocalPhoto(photo, filename);
          localPhotoToCleanup = photoPath;
          photoUrl = photoPath;
        } else {
          if (!userId) throw Error('Login diperlukan.');
          photoPath = await uploadRemotePhoto(photo, userId, filename);
          remotePhotoToCleanup = photoPath;
          photoUrl = await getRemotePhotoUrl(photoPath);
        }
      } else if (!local && photoPath) {
        photoUrl = await getRemotePhotoUrl(photoPath);
      }

      const fields = {
        sleep,
        wake,
        minutes,
        note: note.trim(),
        display_name:displayName.trim(),sleep_date:date,quality,mood:mood.trim(),
        location: loc
          ? `${loc.coords.latitude}, ${loc.coords.longitude} (akurasi ${loc.coords.accuracy ?? '?'} m)`
          : editMeta?.location ?? null,
        document: doc
          ? `${doc.name} | ${doc.size ?? '?'} bytes | ${doc.mimeType ?? '?'}`
          : editMeta?.document ?? null,
        photo: !!photoPath || !!editMeta?.photo,
        photo_path: photoPath,
      };
      const entry: Entry = {
        ...fields,
        id,
        created_at: entries.find(item => item.id === editId)?.created_at ?? new Date().toISOString(),
        ...(!local ? {photo_url: photoUrl} : {}),
      };

      let next: Entry[];
      if (local) {
        next = editId ? entries.map(item => item.id === editId ? entry : item) : [entry, ...entries];
        await AsyncStorage.setItem('sleeptrack-local-v1', JSON.stringify(next));
      } else {
        if (!supabase || !userId) throw Error('Login diperlukan.');
        const cloudFields={...fields,bedtime:sleep,wake_time:wake,duration_minutes:minutes,notes:note.trim().slice(0,500)};
        const query = editId
          ? supabase.from('sleep_logs').update(cloudFields).eq('id', editId).eq('user_id', userId)
          : supabase.from('sleep_logs').insert({...cloudFields, user_id: userId});
        const {data, error} = await query
          .select(ENTRY_FIELDS)
          .single();
        if (error) throw error;
        const savedEntry: Entry = {...data, photo_url: photoUrl};
        next = editId
          ? entries.map(item => item.id === editId ? savedEntry : item)
          : [savedEntry, ...entries];
      }

      committed = true;
      setEntryState({owner, entries: next});
      reset();

      if (previousPhotoPath && previousPhotoPath !== photoPath) {
        try {
          if (local) removeLocalPhoto(previousPhotoPath);
          else await removeRemotePhoto(previousPhotoPath);
        } catch (error) {
          Alert.alert(
            'Catatan tersimpan',
            `Foto lama tidak berhasil dibersihkan: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {}
      Alert.alert(
        'Berhasil',
        local
          ? 'Catatan dan foto tersimpan di perangkat.'
          : 'Catatan tersimpan dan foto berhasil diunggah ke Supabase Storage.',
      );
    } catch (error) {
      const cleanupErrors: string[] = [];
      if (!committed && localPhotoToCleanup) {
        try {
          removeLocalPhoto(localPhotoToCleanup);
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError instanceof Error ? cleanupError.message : String(cleanupError));
        }
      }
      if (!committed && remotePhotoToCleanup) {
        try {
          await removeRemotePhoto(remotePhotoToCleanup);
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError instanceof Error ? cleanupError.message : String(cleanupError));
        }
      }
      const message = error instanceof Error ? error.message : String(error);
      Alert.alert(
        'Gagal menyimpan',
        cleanupErrors.length ? `${message}\nFoto sementara gagal dibersihkan: ${cleanupErrors.join('; ')}` : message,
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (busy) return;
    const entry = entries.find(item => item.id === id);
    setBusy(true);
    try {
      const next = entries.filter(item => item.id !== id);
      if (local) {
        await AsyncStorage.setItem('sleeptrack-local-v1', JSON.stringify(next));
      } else {
        if (!supabase || !uid) throw Error('Login diperlukan.');
        const {error} = await supabase.from('sleep_logs').delete().eq('id', id).eq('user_id', uid);
        if (error) throw error;
      }
      setEntryState({owner, entries: next});
      if (editId === id) reset();

      if (entry?.photo_path) {
        try {
          if (local) removeLocalPhoto(entry.photo_path);
          else await removeRemotePhoto(entry.photo_path);
        } catch (error) {
          Alert.alert(
            'Catatan dihapus',
            `Foto gagal dibersihkan: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    } catch (error) {
      Alert.alert('Gagal menghapus', error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    if (busy) return;
    try {
      await signOut();
      reset();
    } catch (error) {
      Alert.alert('Logout gagal', error instanceof Error ? error.message : String(error));
    }
  }

  const average = averageMinutes(entries);
  const editPhotoUri = photo ?? (local ? editMeta?.photo_path : editMeta?.photo_url) ?? null;

  return (
    <ScrollView contentContainerStyle={s.page}>
      <Text style={s.kicker}>{local ? 'MODE LOKAL' : `SUPABASE · ${session?.user.email}`}</Text>
      <Text style={s.title}>Istirahat lebih baik.</Text>
      <Button label={darkMode?'Ubah ke tema terang':'Ubah ke tema gelap'} onPress={toggle}/>
      <Button label="Panduan SleepTrack" onPress={()=>router.push('/guide')}/>
      <Text style={s.text}>{local ? 'Akses tamu: catatan pada perangkat ini.' : 'Akses pengguna: catatan pribadi di Supabase.'}</Text>
      <Button label="Notifikasi & pengingat" onPress={() => router.push('/notifications')} />
      <View style={s.card}>
        <Text style={s.heading}>Rata-rata tidur</Text>
        <Text style={s.big}>{Math.floor(average / 60)}j {average % 60}m</Text>
        <Text style={s.text}>{entries.length} catatan tidur</Text>
      </View>

      <WeatherPanel />
      <View style={s.card}>
        <Text style={s.heading}>{editId ? 'Edit catatan' : 'Catatan tidur baru'}</Text>
        <Text style={s.text}>Nama (opsional)</Text>
        <TextInput style={s.input} value={displayName} onChangeText={setDisplayName} placeholder="Nama panggilan" placeholderTextColor={palette.muted} maxLength={80}/>
        <Text style={s.text}>Tanggal tidur (YYYY-MM-DD)</Text>
        <TextInput style={s.input} value={date} onChangeText={setDate}/>
        <Text style={s.text}>Kualitas tidur: {qualityLabel(quality)} ({quality}/5)</Text>
        <View style={{flexDirection:'row',gap:5}}>
        {[1,2,3,4,5].map(value=><Pressable accessibilityRole="button" accessibilityState={{selected:quality===value}} key={value} onPress={()=>setQuality(value)} style={{flex:1,padding:12,borderRadius:8,backgroundColor:quality===value?palette.button:palette.background}}><Text style={{textAlign:'center',color:quality===value?'white':palette.title}}>{value}</Text></Pressable>)}
        </View>
        <TextInput style={s.input} value={mood} onChangeText={setMood} placeholder="Mood (opsional)" placeholderTextColor={palette.muted} maxLength={100}/>
        <Text style={s.text}>Jam tidur (HH:MM)</Text>
        <TextInput style={s.input} value={sleep} onChangeText={setSleep} />
        <Text style={s.text}>Jam bangun (HH:MM)</Text>
        <TextInput style={s.input} value={wake} onChangeText={setWake} />
        <Text style={s.text}>Durasi: {Math.floor(duration(sleep, wake) / 60)}j {duration(sleep, wake) % 60}m</Text>
        <TextInput
          style={s.input}
          placeholder="Catatan kualitas tidur"
          placeholderTextColor={palette.muted}
          value={note}
          onChangeText={setNote}
          multiline
        />
        <Text style={s.heading}>Device Access</Text>
        <Button label="Ambil lokasi tidur" onPress={() => void getLocation()} />
        {loc && (
          <Text style={s.text}>
            Latitude: {loc.coords.latitude}{'\n'}
            Longitude: {loc.coords.longitude}{'\n'}
            Accuracy: {loc.coords.accuracy ?? '-'} m
          </Text>
        )}
        <Button label="Pilih dokumen" onPress={() => void pickDocument()} />
        {doc && (
          <Text selectable style={s.text}>
            {doc.name}{'\n'}
            {doc.size ?? '-'} bytes · {doc.mimeType ?? '-'}{'\n'}
            {doc.uri}
          </Text>
        )}
        <Button label="Foto kondisi tempat tidur" onPress={() => void openCamera()} />
        {editPhotoUri && <Image source={{uri: editPhotoUri}} style={s.photo} />}
        <Button label="Simpan catatan" disabled={!loaded || busy} onPress={() => void save()} />
        {editId && <Button label="Batal edit" onPress={reset} />}
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Riwayat tidur</Text>
        {!entries.length && <Text style={s.text}>Belum ada catatan.</Text>}
        {entries.map(entry => {
          const imageUri = local ? entry.photo_path : entry.photo_url;
          return (
            <View style={s.entry} key={entry.id}>
              <Text style={s.heading}>
                {entry.sleep} - {entry.wake} · {Math.floor(entry.minutes / 60)}j {entry.minutes % 60}m
              </Text>
              <Text style={s.text}>
                {entry.sleep_date || new Date(entry.created_at).toLocaleDateString()} · {entry.note || 'Tanpa catatan'}
              </Text>
              {entry.location && <Text style={s.text}>GPS: {entry.location}</Text>}
              {entry.document && <Text style={s.text}>Dokumen: {entry.document}</Text>}
              {imageUri
                ? <Image source={{uri: imageUri}} style={s.photo} />
                : entry.photo && <Text style={s.text}>Foto catatan lama belum memiliki file tersimpan.</Text>}
              <Button label="Lihat detail" onPress={()=>router.push({pathname:'/detail/[id]',params:{id:entry.id}})}/>
              <Button
                label="Edit"
                disabled={busy}
                onPress={() => {
                  reset();
                  setEditId(entry.id);
                  setEditMeta(entry);
                  setSleep(entry.sleep);
                  setWake(entry.wake);
                  setNote(entry.note);setDisplayName(entry.display_name??'');setDate(entry.sleep_date??localDate(new Date(entry.created_at)));setQuality(entry.quality??3);setMood(entry.mood??'');
                }}
              />
              <Button
                label="Hapus"
                disabled={busy}
                onPress={() => Alert.alert('Hapus catatan?', 'Tidak dapat dibatalkan.', [
                  {text: 'Batal'},
                  {text: 'Hapus', style: 'destructive', onPress: () => void remove(entry.id)},
                ])}
              />
            </View>
          );
        })}
      </View>
      <Button label="Keluar" onPress={() => void logout()} />

      <Modal visible={camera} animationType="slide" onRequestClose={() => setCamera(false)}>
        <View style={s.camera}>
          {camera && (
            <CameraView
              ref={cameraRef}
              style={[
                {flex: 1},
                Platform.OS === 'web' && facing === 'front' ? {transform: [{scaleX: -1}]} : null,
              ]}
              facing={facing}
              mirror={false}
              onCameraReady={() => setReady(true)}
              onMountError={error => Alert.alert('Kamera gagal', error.message)}
            />
          )}
          <Button label="Ganti kamera" disabled={busy} onPress={() => setFacing(value => value === 'back' ? 'front' : 'back')} />
          <Button label="Ambil foto" disabled={!ready || busy} onPress={() => void takePhoto()} />
          <Button label="Tutup kamera" onPress={() => setCamera(false)} />
        </View>
      </Modal>
    </ScrollView>
  );
}

