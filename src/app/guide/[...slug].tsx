import {router,useLocalSearchParams} from 'expo-router';
import {ScrollView,Text} from 'react-native';
import {useTheme} from '../../contexts/ThemeContext';
import {makeHomeStyles} from '../../styles/home';
import {Button} from '../../components/Button';
const content:Record<string,{title:string;text:string}>={
 catatan:{title:'Mencatat tidur',text:'Masukkan tanggal, jam tidur dan bangun. Isi kualitas, mood, dan catatan bila dibutuhkan. Simpan, lalu buka detail dari riwayat.'},
 'catatan/penyimpanan':{title:'Penyimpanan',text:'Mode lokal menyimpan catatan pada perangkat. Mode akun menyimpan catatan di Supabase. Keduanya terpisah dan tidak tersinkronisasi otomatis.'},
 'pengingat/jadwal':{title:'Pengingat',text:'Buka Notifikasi & pengingat, izinkan notifikasi, pilih tujuan Tidur atau Bangun, lalu jadwalkan. Ketuk notifikasi untuk membuka halaman tujuan.'}
};
export default function GuideDetail(){
 const {slug}=useLocalSearchParams<{slug:string[]}>();
 const path=Array.isArray(slug)?slug.join('/'):String(slug??'');
 const {palette}=useTheme();const s=makeHomeStyles(palette);const item=content[path];
 return <ScrollView contentContainerStyle={s.page}><Text style={s.title}>{item?.title??'Panduan tidak ditemukan'}</Text>
 <Text style={s.text}>{item?.text??'Pilih salah satu topik yang tersedia.'}</Text>
 <Button label="Kembali" onPress={()=>router.canGoBack()?router.back():router.replace('/guide')}/></ScrollView>;
}
