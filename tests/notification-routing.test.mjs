import test from 'node:test';
import assert from 'node:assert/strict';
import {routeToMissionScreen} from '../src/lib/notification-routing.ts';

test('routes bedtime and wake-up to dedicated screens',()=>{
  assert.equal(routeToMissionScreen({screen:'bedtime'}),'/bedtime');
  assert.equal(routeToMissionScreen({screen:'wake-up'}),'/wake-up');
});
test('home, missing, malformed and unknown screen values use home',()=>{
  for(const input of [{screen:'home'}, {}, null, undefined, 'bedtime', {screen:123}, {screen:'/bedtime'}, {screen:'https://example.com'}, {screen:'unknown'}]) {
    assert.equal(routeToMissionScreen(input),'/');
  }
});
