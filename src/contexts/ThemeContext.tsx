import {createContext,useContext,useState,type PropsWithChildren} from 'react';
const dark={background:'#10162b',card:'#1c2744',title:'#f4f5ff',text:'#cbd5e1',accent:'#c4b5fd',button:'#7262c9',border:'#485576',error:'#fda4af',header:'#151d38',muted:'#a5b4fc'};
const light={background:'#f0f2f9',card:'#ffffff',title:'#18233d',text:'#334155',accent:'#514398',button:'#6250b7',border:'#aeb8d1',error:'#9f1239',header:'#e0e5f5',muted:'#514398'};
type Palette=typeof dark;
const ThemeContext=createContext<{darkMode:boolean;palette:Palette;toggle:()=>void}|null>(null);
export function ThemeProvider({children}:PropsWithChildren){
 const [darkMode,setDarkMode]=useState(true);
 return <ThemeContext.Provider value={{darkMode,palette:darkMode?dark:light,toggle:()=>setDarkMode(v=>!v)}}>{children}</ThemeContext.Provider>;
}
export function useTheme(){const ctx=useContext(ThemeContext);if(!ctx)throw Error('ThemeProvider diperlukan.');return ctx;}
export type {Palette};
