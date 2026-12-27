import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sameOrigin,accountsConfigured} from '../lib/account';
import {GET as accountGet,POST as accountPost} from '../app/api/account/route';
import {GET as workspaceGet} from '../app/api/workspace/route';
process.env.DEMO_MODE='true';
test('demo account status disallows live account service',async()=>{assert.equal(accountsConfigured(),false);const r=await accountGet();assert.deepEqual((await r.json()).data,{configured:false,account:null,offline:true,workspace:null})});
test('cookie mutation rejects cross-origin or missing origin',()=>{assert.throws(()=>sameOrigin(new Request('https://shagird.example/api/account',{method:'POST',headers:{origin:'https://other.example'}})),{code:'AUTH_007'});assert.throws(()=>sameOrigin(new Request('https://shagird.example/api/account',{method:'POST'})),{code:'AUTH_007'});assert.doesNotThrow(()=>sameOrigin(new Request('https://shagird.example/api/account',{method:'POST',headers:{origin:'https://shagird.example'}})))});
test('unauthenticated cloud workspace is protected',async()=>{const r=await workspaceGet();assert.equal(r.status,401);assert.equal((await r.json()).code,'AUTH_002')});
test('account requests never call Neon in demo mode',async()=>{const r=await accountPost(new Request('http://localhost/api/account',{method:'POST',headers:{origin:'http://localhost','content-type':'application/json'},body:JSON.stringify({action:'login',email:'learner@example.com',password:'password123'})}));assert.equal(r.status,503);assert.equal((await r.json()).code,'AUTH_001')});

test('auth failure mapping distinguishes managed verification, configuration and rate limits without raw messages',async()=>{
 const {authFailure}=await import('../lib/account');
 assert.equal(authFailure({status:403,code:'EMAIL_NOT_VERIFIED'}).code,'AUTH_011');
 assert.equal(authFailure({status:403,code:'INVALID_ORIGIN'},true).code,'AUTH_012');
 assert.equal(authFailure({status:429},true).status,429);
 assert.equal(authFailure({status:503},true).code,'AUTH_006');
 assert.equal(authFailure({status:400,code:'private_data'},true).code,'AUTH_005');
 assert.doesNotMatch(authFailure({status:400,code:'private_data'},true).message,/private_data/);
});
