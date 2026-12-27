import test from 'node:test';
import assert from 'node:assert/strict';
import {duration, averageMinutes} from '../src/lib/sleep-stats.ts';
import {getWeatherWithPromise} from '../src/lib/weather.ts';
test('duration crosses midnight and validates input',()=>{
 assert.equal(duration('22:00','06:00'),480);
 assert.equal(duration('25:00','06:00'),0);
 assert.equal(duration('06:00','06:00'),0);
 assert.equal(averageMinutes([{minutes:480},{minutes:420}]),450);
 assert.equal(averageMinutes([]),0);
});
test('external response is mapped and failures rejected', async()=>{
 const fake=async()=>new Response(JSON.stringify({current:{time:'2026-12-27T20:00',temperature_2m:25,relative_humidity_2m:80,weather_code:2}}));
 assert.deepEqual(await getWeatherWithPromise(fake),{time:'2026-12-27T20:00',temperature:25,humidity:80,code:2});
 await assert.rejects(getWeatherWithPromise(async()=>new Response('',{status:503})),/HTTP 503/);
 await assert.rejects(getWeatherWithPromise(async()=>new Response('{}')),/Format/);
});
