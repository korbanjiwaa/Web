import {Pressable,Text} from 'react-native';
import {useTheme} from '../contexts/ThemeContext';
import {makeHomeStyles} from '../styles/home';
export function Button({label,onPress,disabled=false}:{label:string;onPress:()=>void;disabled?:boolean}){
 const {palette}=useTheme();const s=makeHomeStyles(palette);
 return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,disabled&&{opacity:0.5}]}><Text style={s.buttonText}>{label}</Text></Pressable>;
}
