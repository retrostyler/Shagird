import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
test('Postgres schema migration is idempotent and RLS prevents cross-user reads/writes',async()=>{
 const pg=new PGlite();
 try{
  const migration=await readFile(new URL('../db/001_initial.sql',import.meta.url),'utf8');
  await pg.exec(migration);await pg.exec(migration);
  await pg.exec('CREATE ROLE shagird_test; GRANT SELECT,INSERT,UPDATE,DELETE ON shagird_profiles,shagird_records,shagird_ai_cache TO shagird_test; SET ROLE shagird_test;');
  const id='12345678-1234-4234-8234-123456789abc',key='a'.repeat(64);
  await pg.transaction(async tx=>{
   await tx.query("SELECT set_config('app.shagird_uid',$1,true)",['learner-a']);
   await tx.query("INSERT INTO shagird_profiles(user_id,language) VALUES($1,$2)",['learner-a','hi-IN']);
   await tx.query("INSERT INTO shagird_records(user_id,id,session) VALUES($1,$2::uuid,$3::jsonb)",['learner-a',id,JSON.stringify({title:'private skill'})]);
   await tx.query("INSERT INTO shagird_ai_cache(user_id,cache_key,response,expires_at) VALUES($1,$2,$3::jsonb,now()+interval '24 hours')",['learner-a',key,JSON.stringify({answer:'private response'})]);
   assert.equal((await tx.query('SELECT * FROM shagird_records')).rows.length,1)
  });
  assert.equal((await pg.query('SELECT * FROM shagird_records')).rows.length,0);
  await pg.transaction(async tx=>{
   await tx.query("SELECT set_config('app.shagird_uid',$1,true)",['learner-b']);
   for(const table of ['shagird_profiles','shagird_records','shagird_ai_cache'])assert.equal((await tx.query('SELECT * FROM '+table)).rows.length,0);
   await tx.query("DELETE FROM shagird_records WHERE id=$1::uuid",[id]);
   await tx.query("INSERT INTO shagird_records(user_id,id,session) VALUES($1,$2::uuid,$3::jsonb)",['learner-b',id,JSON.stringify({title:'different skill'})]);
   assert.equal((await tx.query('SELECT * FROM shagird_records')).rows.length,1);
  });
  await assert.rejects(pg.transaction(async tx=>{await tx.query("SELECT set_config('app.shagird_uid',$1,true)",['learner-b']);await tx.query("INSERT INTO shagird_profiles(user_id) VALUES($1)",['learner-a'])}),/row-level security/i);
  await pg.transaction(async tx=>{await tx.query("SELECT set_config('app.shagird_uid',$1,true)",['learner-a']);const r=await tx.query<{session:{title:string}}>('SELECT session FROM shagird_records');assert.equal(r.rows[0]?.session.title,'private skill')});
 }finally{await pg.close()}
});
