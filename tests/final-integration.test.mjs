import test from 'node:test';
import assert from 'node:assert/strict';
import {chunkedStorage} from '../src/lib/secure-chunks.ts';
import {validDate,qualityLabel} from '../src/lib/entries.ts';
function storage(){
 const map=new Map();let fail=false;
 return {map,failNext(){fail=true},adapter:{
  async getItem(k){return map.get(k)??null},
  async setItem(k,v){if(fail){fail=false;throw Error('simulated storage failure')}map.set(k,v)},
  async removeItem(k){map.delete(k)}
 }};
}
test('secure chunks roundtrip long Unicode sessions, replace and remove',async()=>{
 const backend=storage();const secure=chunkedStorage(backend.adapter);
 const long='token-🔐'.repeat(1500);
 await secure.setItem('session',long);assert.equal(await secure.getItem('session'),long);
 assert.ok([...backend.map.values()].every(v=>Buffer.byteLength(v,'utf8')<=1600));
 await secure.setItem('session','new');assert.equal(await secure.getItem('session'),'new');
 assert.equal(backend.map.size,2);
 await secure.removeItem('session');assert.equal(await secure.getItem('session'),null);assert.equal(backend.map.size,0);
});
test('failed secure update retains last valid manifest',async()=>{
 const backend=storage(); const secure=chunkedStorage(backend.adapter);
 await secure.setItem('session','previous');backend.failNext();
 await assert.rejects(secure.setItem('session','next'),/simulated/);
 assert.equal(await secure.getItem('session'),'previous');
});
test('dates and labels validate data without inventing missing quality',()=>{
 assert.equal(validDate('2026-02-29'),false);assert.equal(validDate('2024-02-29'),true);
 assert.equal(validDate('2026-12-27'),true);assert.equal(validDate('abc'),false);
 assert.equal(qualityLabel(5),'Baik');assert.equal(qualityLabel(3),'Cukup');assert.equal(qualityLabel(undefined),'Tidak diisi');
});
