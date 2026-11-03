import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import type {Database,Statement} from '../lib/repository.ts';

export function openDatabase(filename:string){
 if(filename!==':memory:')fs.mkdirSync(path.dirname(path.resolve(filename)),{recursive:true});
 const sql=new DatabaseSync(filename);
 sql.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 sql.exec('CREATE TABLE IF NOT EXISTS app_migrations (name TEXT PRIMARY KEY NOT NULL)');
 for(const name of fs.readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort()){
  sql.exec('BEGIN IMMEDIATE');try{
   if(!sql.prepare('SELECT 1 FROM app_migrations WHERE name=?').get(name)){
    sql.exec(fs.readFileSync(path.join('drizzle',name),'utf8'));
    sql.prepare('INSERT INTO app_migrations(name) VALUES(?)').run(name);
   }
   sql.exec('COMMIT');
  }catch(e){sql.exec('ROLLBACK');sql.close();throw e;}
 }
 sql.exec(`
  CREATE TABLE IF NOT EXISTS auth_users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS auth_sessions_user ON auth_sessions(user_id);
  CREATE TABLE IF NOT EXISTS auth_invites (token_hash TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS auth_attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, started INTEGER NOT NULL);
  CREATE TRIGGER IF NOT EXISTS auth_revoke_on_suspend AFTER UPDATE OF active ON members WHEN NEW.active=0
  BEGIN
    DELETE FROM auth_sessions WHERE user_id=NEW.user_id;
    DELETE FROM auth_invites WHERE email=NEW.email;
  END;
 `);
 const runners=new WeakMap<Statement,()=>unknown>();
 const db:Database={
  prepare(query:string){
   let values:any[]=[];
   const s:Statement={
    bind(...v:any[]){values=v;return s;},
    async first<T>(){return (sql.prepare(query).get(...values)||null) as T|null;},
    async all<T>(){return {results:sql.prepare(query).all(...values) as T[]};},
    async run(){return runners.get(s)!();}
   };
   runners.set(s,()=>{const result=sql.prepare(query).run(...values);return {meta:{changes:Number(result.changes)}};});
   return s;
  },
  async batch(statements){
   // Do not await between BEGIN and COMMIT: another request must never enter this transaction.
   sql.exec('BEGIN IMMEDIATE');try{
    const result=statements.map(s=>{const run=runners.get(s);if(!run)throw Error('Foreign database statement');return run();});
    sql.exec('COMMIT');return result;
   }catch(e){sql.exec('ROLLBACK');throw e;}
  }
 };
 return {sql,db};
}
