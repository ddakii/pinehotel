import {pool,transaction,state} from './database.mjs'
import {readFileSync,readdirSync} from 'node:fs'
import seed from './seed.mjs'
import {isDeepStrictEqual} from 'node:util'
process.chdir(import.meta.dirname)
const mode=process.argv[2]
async function snapshot(){
 const {DatabaseSync}=await import('node:sqlite')
 const source=new DatabaseSync(process.env.SQLITE_SOURCE||'pine.sqlite',{readOnly:true})
 try{
  source.exec('BEGIN')
  const rows=source.prepare('SELECT id,body FROM data').all().map(r=>({...r,body:JSON.parse(r.body)}))
  const history=source.prepare('SELECT * FROM history').all()
  const config=rows.find(x=>x.id==='config')?.body
  if(!config?.rooms?.length)throw new Error('Missing local hotel settings')
  const images=readdirSync('public').filter(f=>/^[a-f0-9]{48}\.jpg$/.test(f))
  return {config,bookings:rows.filter(x=>x.id!=='config'),history,images}
 }finally{source.close()}
}
try{
 if(!['check','init','import'].includes(mode))throw Error('Choose init, import or check')
 const data=mode==='import'?await snapshot():{config:seed,bookings:[],history:[],images:[]}
 await transaction(async db=>{
  if(mode!=='check'){
   await db.query('SELECT pg_advisory_xact_lock(20150121)')
   await db.query(readFileSync('schema.sql','utf8'))
   const used=(await db.query('SELECT 1 FROM pine.settings UNION ALL SELECT 1 FROM pine.reservations UNION ALL SELECT 1 FROM pine.history UNION ALL SELECT 1 FROM pine.photos LIMIT 1')).rowCount
   if(used&&mode==='import')throw Error('Destination already contains data. Choose an empty Neon branch.')
   if(!used){
    await db.query('INSERT INTO pine.settings VALUES(1,$1)',[data.config])
    for(const x of data.bookings)await db.query('INSERT INTO pine.reservations VALUES($1,$2)',[x.id,x.body])
    for(const x of data.history)await db.query('INSERT INTO pine.history VALUES($1,$2,$3)',[x.revision,x.stamp,x.body])
    for(const f of data.images)await db.query('INSERT INTO pine.photos(id,jpeg) VALUES($1,$2)',[f.slice(0,-4),readFileSync('public/'+f)])
   }
  }
  const config=await state(db)
  const counts=(await db.query('SELECT (SELECT count(*) FROM pine.reservations) bookings,(SELECT count(*) FROM pine.history) versions,(SELECT count(*) FROM pine.photos) photos')).rows[0]
  if(mode==='import'){
   const copied=(await db.query('SELECT id,body FROM pine.reservations')).rows
   const originals=new Map(data.bookings.map(r=>[r.id,r.body]))
   if(!isDeepStrictEqual(data.config,config)||copied.length!==data.bookings.length||copied.some(x=>!isDeepStrictEqual(originals.get(x.id),x.body))||+counts.versions!==data.history.length||+counts.photos!==data.images.length)throw Error('Verification failed. Import cancelled.')
  }
  console.log('Verified PostgreSQL data', {categories:config.rooms.length,...counts})
 },mode==='check')
 console.log('Done.')
}catch(e){
 console.error('Database setup failed.',e.code||(/^(Destination|Verification|Missing local)/.test(e.message)?e.message:'Check the source and DATABASE_URL.'))
 process.exitCode=1
}finally{await pool.end()}
