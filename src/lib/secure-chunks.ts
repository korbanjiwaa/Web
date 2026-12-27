type Store = {getItem(key:string):Promise<string|null>;setItem(key:string,value:string):Promise<void>;removeItem(key:string):Promise<void>};
type Manifest = {generation:string;count:number};
const manifestKey = (key:string) => key+'.manifest';
const partKey = (key:string,m:Manifest,i:number) => key+'.'+m.generation+'.'+i;
function parse(value:string|null):Manifest|null {
 if(!value) return null;
 try { const data=JSON.parse(value) as Manifest; return /^[a-z0-9]+$/.test(data.generation)&&Number.isInteger(data.count)&&data.count>0&&data.count<=256?data:null; } catch {return null;}
}
// Keep chunks below common platform keychain payload size limits; commit manifest last.
export function chunkedStorage(store:Store):Store {
 async function cleanup(key:string,m:Manifest|null) {
  if(m) await Promise.allSettled(Array.from({length:m.count},(_,i)=>store.removeItem(partKey(key,m,i))));
 }
 return {
  async getItem(key) {
   const m=parse(await store.getItem(manifestKey(key)));
   if(!m) return null;
   const parts=await Promise.all(Array.from({length:m.count},(_,i)=>store.getItem(partKey(key,m,i))));
   return parts.some(v=>v===null)?null:parts.join('');
  },
  async setItem(key,value) {
   const old=parse(await store.getItem(manifestKey(key)));
   const chars=Array.from(value);const chunks:string[]=[];
   for(let i=0;i<chars.length;i+=400) chunks.push(chars.slice(i,i+400).join(''));
   if(!chunks.length)chunks.push('');
   if(chunks.length>256)throw Error('Sesi terlalu besar untuk penyimpanan aman.');
   const m={generation:Date.now().toString(36)+Math.random().toString(36).slice(2),count:chunks.length};
   try {
    for(let i=0;i<chunks.length;i++) await store.setItem(partKey(key,m,i),chunks[i]);
    await store.setItem(manifestKey(key),JSON.stringify(m));
   } catch(error){await cleanup(key,m);throw error;}
   await cleanup(key,old);
  },
  async removeItem(key) {
   const old=parse(await store.getItem(manifestKey(key)));
   await store.removeItem(manifestKey(key));
   await cleanup(key,old);
  }
 };
}
