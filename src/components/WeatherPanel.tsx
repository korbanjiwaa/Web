import {useTheme,type Palette} from '../contexts/ThemeContext';
import {useEffect,useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {getWeatherAsync,getWeatherWithPromise, weatherDescription, type WeatherInfo} from '../lib/weather';
export function WeatherPanel() {
  const {palette}=useTheme();const s=makeStyles(palette);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(()=>{
    let active=true;
    getWeatherAsync().then(value=>{if(active)setWeather(value);})
      .catch(e=>{if(active)setError(e instanceof Error?e.message:String(e));})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[]);
  async function refresh() {
    setLoading(true); setError(''); setWeather(null);
    try { setWeather(await getWeatherWithPromise()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Jaringan tidak tersedia.'); }
    finally { setLoading(false); }
  }
  return <View style={s.card}>
    <Text style={s.heading}>Cuaca Malang</Text>
    <Text style={s.text}>Informasi cuaca sekitar kota, dari Open-Meteo.</Text>
    {weather && <><Text style={s.value}>{weather.temperature}°C</Text>
      <Text style={s.text}>{weatherDescription(weather.code)} · Kelembapan {weather.humidity}%</Text>
      {weather.apparentTemperature!==undefined&&<Text style={s.text}>Terasa {weather.apparentTemperature}°C</Text>}
      {weather.precipitation!==undefined&&<Text style={s.text}>Presipitasi {weather.precipitation} mm</Text>}
      <Text style={s.text}>Waktu data: {weather.time.replace('T',' ')}</Text></>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>Gagal memuat: {error}. Catatan tidur tetap bisa digunakan.</Text>}
    <Pressable accessibilityRole="button" disabled={loading} onPress={()=>void refresh()} style={[s.button,loading && {opacity:0.5}]}>
      <Text style={s.buttonText}>{loading ? 'Memuat...' : 'Ambil cuaca terbaru'}</Text>
    </Pressable>
  </View>;
}
const makeStyles = (p:Palette) => StyleSheet.create({
  card:{backgroundColor:p.card,padding:16,borderRadius:18,gap:10},
  heading:{color:p.title,fontWeight:'700',fontSize:18},
  text:{color:p.text,lineHeight:22},
  value:{color:p.accent,fontSize:32,fontWeight:'800'},
  error:{color:p.error,lineHeight:22},
  button:{backgroundColor:p.button,padding:13,borderRadius:10},
  buttonText:{color:'#fff',fontWeight:'700',textAlign:'center'},
});
