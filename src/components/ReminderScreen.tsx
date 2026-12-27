import {useTheme,type Palette} from '../contexts/ThemeContext';
import {router} from 'expo-router';
import {Pressable, StyleSheet, Text, View} from 'react-native';

export function ReminderScreen({kind}: {kind: 'bedtime' | 'wake-up'}) {
  const {palette}=useTheme();const s=makeStyles(palette);
  const bedtime = kind === 'bedtime';
  return (
    <View style={s.page}>
      <Text style={s.kicker}>SLEEPTRACK · PENGINGAT</Text>
      <Text style={s.title}>{bedtime ? 'Selamat beristirahat' : 'Selamat pagi!'}</Text>
      <View style={s.card}>
        <Text style={s.heading}>{bedtime ? 'Persiapan tidur' : 'Catatan setelah bangun'}</Text>
        <Text style={s.text}>{bedtime ? 'Pengingat tidur telah dibuka. Kamu dapat membuka catatan tidur untuk mengisi jam tidur.' : 'Pengingat bangun telah dibuka. Catat jam tidur, jam bangun, dan catatan istirahatmu di beranda.'}</Text>
        <Pressable style={s.button} onPress={() => router.navigate('/')}>
          <Text style={s.buttonText}>Buka catatan tidur</Text>
        </Pressable>
        <Pressable style={s.secondary} onPress={() => router.navigate('/notifications')}>
          <Text style={s.buttonText}>Kelola notifikasi</Text>
        </Pressable>
      </View>
    </View>
  );
}
const makeStyles = (p:Palette) => StyleSheet.create({
  page:{flex:1,padding:20,gap:16,backgroundColor:p.background},
  kicker:{color:p.muted,fontWeight:'700',fontSize:12},
  title:{fontSize:30,fontWeight:'800',color:p.title},
  card:{backgroundColor:p.card,padding:20,borderRadius:18,gap:16},
  heading:{fontSize:20,fontWeight:'700',color:p.title},
  text:{color:p.text,lineHeight:24},
  button:{backgroundColor:p.button,padding:14,borderRadius:10},
  secondary:{borderWidth:1,borderColor:p.button,padding:14,borderRadius:10},
  buttonText:{color:'#fff',textAlign:'center',fontWeight:'700'},
});
