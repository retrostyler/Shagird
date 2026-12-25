import test from 'node:test';
import assert from 'node:assert/strict';
import {GET,POST} from '../app/api/[action]/route.js';
const params=action=>({params:Promise.resolve({action})});
test('status returns no key or secrets',async()=>{const data=await (await GET(new Request('https://example.test/api/status'),params('status'))).json();assert.equal(data.ok,true);assert.equal(typeof data.data.live,'boolean');assert.deepEqual(Object.keys(data.data),['live']);});
test('POST rejects unsupported language and malformed step before contacting Sarvam',async()=>{const req=(data)=>new Request('https://example.test/api/assess',{method:'POST',body:JSON.stringify(data),headers:{'content-type':'application/json'}});let r=await POST(req({language:'xx-XX',step:{},answer:'hi'}),params('assess'));assert.equal(r.status,400);r=await POST(req({language:'en-IN',step:{},answer:'hi'}),params('assess'));assert.equal(r.status,400);});
