import {neon} from '@neondatabase/serverless';
import {readFile} from 'node:fs/promises';
const url=process.env.DATABASE_URL_UNPOOLED||process.env.DATABASE_URL;
if(!url)throw Error('Set DATABASE_URL for the dedicated Shagird Neon project.');
const sql=neon(url);
// Source is a committed, reviewed migration, never user input.
const migration=await readFile(new URL('../db/001_initial.sql',import.meta.url),'utf8');
const statements=migration.split(';').map(s=>s.trim()).filter(Boolean);
await sql.transaction(statements.map(s=>sql.query(s,[])));
console.log('Shagird schema ready.');
