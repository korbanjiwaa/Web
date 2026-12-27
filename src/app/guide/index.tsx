import {router} from 'expo-router';
import {ScrollView,Text} from 'react-native';
import {useTheme} from '../../contexts/ThemeContext';
import {makeHomeStyles} from '../../styles/home';
import {Button} from '../../components/Button';
export default function Guide(){
 const {palette}=useTheme();const s=makeHomeStyles(palette);
 return <ScrollView contentContainerStyle={s.page}>
  <Text style={s.title}>Panduan SleepTrack</Text>
  <Button label="Mencatat tidur" onPress={()=>router.push('/guide/catatan')}/>
  <Button label="Catatan / Penyimpanan" onPress={()=>router.push('/guide/catatan/penyimpanan')}/>
  <Button label="Pengingat / Jadwal" onPress={()=>router.push('/guide/pengingat/jadwal')}/>
  <Button label="Kembali" onPress={()=>router.canGoBack()?router.back():router.replace('/')}/>
 </ScrollView>;
}
