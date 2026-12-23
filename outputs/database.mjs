import pg from 'pg'
const connectionString=process.env.DATABASE_URL
if(!connectionString)throw Error('Set DATABASE_URL to the PostgreSQL connection string before starting Pine Hotel.')
let url
try{url=new URL(connectionString)}catch{throw Error('Invalid DATABASE_URL')}
const local=['127.0.0.1','localhost','[::1]'].includes(url.hostname)
if(!local)url.searchParams.set('sslmode','verify-full')
if(process.argv[1]?.endsWith('migrate.mjs') && url.hostname.endsWith('.neon.tech')){
 url.hostname=url.hostname.replace('-pooler.', '.')
}
export const pool=new pg.Pool({connectionString:url.href,enableChannelBinding:!local,max:4,idleTimeoutMillis:10000,connectionTimeoutMillis:15000,allowExitOnIdle:true})
pool.on('error',err=>console.error('Postgres pool error',err.code))
export async function transaction(fn,read=false){
 const client=await pool.connect()
 let broken=false
 try{
  await client.query(read?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY':'BEGIN ISOLATION LEVEL READ COMMITTED')
  const data=await fn(client)
  await client.query('COMMIT')
  return data
 }catch(e){
  try{await client.query('ROLLBACK')}catch{broken=true}
  throw e
 }finally{client.release(broken)}
}
export async function state(db,write=false){
 // Serialize every inventory change on one hotel row. Read reservations after obtaining the lock.
 const result=await db.query('SELECT body FROM pine.settings WHERE id=1'+(write?' FOR UPDATE':''))
 if(!result.rowCount)throw Error('Initialize Pine Hotel first')
 return result.rows[0].body
}
export async function save(db,id,body){
 if(id==='config')return db.query('UPDATE pine.settings SET body=$1 WHERE id=1',[body])
 return db.query('INSERT INTO pine.reservations(id,body) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET body=EXCLUDED.body',[id,body])
}
export async function photos(db){
 return (await db.query('SELECT id FROM pine.photos ORDER BY created DESC')).rows.map(x=>x.id)
}
