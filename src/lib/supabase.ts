import 'react-native-url-polyfill/auto';
import {Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {createClient} from '@supabase/supabase-js';
import {chunkedStorage} from './secure-chunks';

const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const key=process.env.EXPO_PUBLIC_SUPABASE_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const webMemory=new Map<string,string>();
const secure=chunkedStorage({
 getItem: key=>SecureStore.getItemAsync(key),
 setItem:(key,value)=>SecureStore.setItemAsync(key,value),
 removeItem:key=>SecureStore.deleteItemAsync(key),
});
export const authStorage={
 async getItem(key:string) {
  if(Platform.OS==='web')return webMemory.get(key)??null;
  const value=await secure.getItem(key);
  if(value!==null)return value;
  // A prior Module 5/6 session used plaintext AsyncStorage. Do not reuse it.
  await AsyncStorage.removeItem(key);
  return null;
 },
 async setItem(key:string,value:string){
  if(Platform.OS==='web'){webMemory.set(key,value);return;}
  await secure.setItem(key,value);
  await AsyncStorage.removeItem(key);
 },
 async removeItem(key:string){
  if(Platform.OS==='web'){webMemory.delete(key);return;}
  await secure.removeItem(key);
  await AsyncStorage.removeItem(key);
 },
};
export const supabase=url && key ? createClient(url,key,{auth:{storage:authStorage,autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}}):null;
