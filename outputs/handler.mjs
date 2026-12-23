import {pool,transaction,state,save,photos} from './database.mjs'
import {validateSettings,InputError,requireInput} from './validate.mjs'
import {randomBytes,timingSafeEqual,createHash} from 'node:crypto'
const uid=()=>randomBytes(24).toString('hex'),env=process.env
const digest=x=>createHash('sha256').update(x).digest('hex')
const day=86400000,iso=t=>new Date(t).toISOString().slice(0,10),valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&iso(d)==d,active=b=>!['Cancelled','No Show'].includes(b.status)

function free(c,list,i,d){if(c.rooms[i].archived)return 0;return c.rooms[i].stock-list.filter(b=>active(b)&&b.room===i&&b.start<=d&&d<b.end).reduce((n,b)=>n+b.count,0)-c.blocks.filter(b=>b.room===i&&b.start<=d&&d<b.end).reduce((n,b)=>n+b.count,0)}
function quote(c,list,b,i){
let r=c.rooms[i],sum=0
if(!Number.isInteger(i)||!r||!valid(b.start)||!valid(b.end)||b.end<=b.start||Date.parse(b.end)-Date.parse(b.start)>90*day||![b.count,b.adults,b.children].every(Number.isSafeInteger)||b.count<1||b.children<0||b.adults<b.count||b.adults+b.children>r.capacity*b.count)return
for(let t=Date.parse(b.start);t<Date.parse(b.end);t+=day){let d=iso(t);if(free(c,list,i,d)<b.count)return
sum+=b.count*((c.seasons.find(s=>s.room===i&&s.start<=d&&d<s.end)?.price??r.price)+([5,6].includes(new Date(t).getUTCDay())?r.weekend:0))}
return {room:i,sum,total:Math.round(sum*(100+c.tax))/100}}
async function notify(b,c){
if(!env.RESEND_KEY||!env.FROM||!env.ORIGIN)return
let subject=['Your reservation','Rezervimi juaj','Ihre Reservierung'][b.lang]||'Pine Hotel'
for(let to of [b.email,c.email].filter(Boolean))await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.FROM,to,subject:subject+' · '+b.ref,text:[c.demo?'DEMO':'',subject,b.status,b.name,c.rooms[b.room].name,b.start+' → '+b.end,'€'+b.total,['Pay at the hotel','Pagesa në hotel','Zahlung im Hotel'][b.lang],env.ORIGIN+'/#manage/'+b.id,b.request].join('\n')})}).then(r=>{if(!r.ok)console.error('Mail failed',r.status)}).catch(()=>console.error('Mail unavailable'))}

export default async function handle(req,res){
 const send=(o,s=200)=>{res.writeHead(s,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))},check=x=>{if(!x)throw new InputError('Check your entries or sign in again.')}
 try{
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY')
 const url=new URL(req.url,'http://localhost')
 const path=url.pathname
 const photo=url.searchParams.get('photo')||path.match(/^\/([a-f0-9]{48})\.jpg$/)?.[1]
 if(req.method==='GET'&&photo&&/^[a-f0-9]{48}$/.test(photo)){
  const row=(await pool.query('SELECT jpeg FROM pine.photos WHERE id=$1',[photo])).rows[0]
  if(!row)return send(false,404)
  res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=31536000,immutable'})
  return res.end(row.jpeg)
 }
 if(req.method==='GET'&&(path==='/sitemap.xml'||url.searchParams.has('sitemap'))){
  const c=await state(pool)
  res.setHeader('Content-Type','application/xml')
  return res.end('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...c.rooms.flatMap((r,i)=>r.archived?[]:['/room/'+i])].map(p=>'<url><loc>'+(env.ORIGIN||'http://127.0.0.1:43785')+p+'</loc></url>').join('')+'</urlset>')
 }
 check(req.method==='POST'&&req.headers['content-type']?.split(';')[0]==='application/json'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host))
 let raw=req.body
 if(raw===undefined){raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;check(raw.length<=4300000)}}
 let {op,b={},id,password}=typeof raw==='string'||Buffer.isBuffer(raw)?JSON.parse(raw):raw
 check(typeof op==='string'&&op.length<25)
 const ip=env.VERCEL?req.headers['x-real-ip']||req.socket.remoteAddress:req.socket.remoteAddress
 const bucket=digest(ip+':'+op+':'+Math.floor(Date.now()/60000))
 const count=(await pool.query("INSERT INTO pine.limits(bucket,hits,expires) VALUES($1,1,now()+interval '2 minutes') ON CONFLICT(bucket) DO UPDATE SET hits=pine.limits.hits+1 RETURNING hits",[bucket])).rows[0].hits
 if(count===1)await pool.query('DELETE FROM pine.limits WHERE expires<now()')
 if(count>(op==='login'?10:op==='book'?20:180))return send({message:'Please wait a minute and retry.'},429)
 const token=req.headers.cookie?.match(/(?:^|;\s*)pine=([a-f0-9]{48})(?:;|$)/)?.[1]
 const localPreview=!env.VERCEL&&env.LOCAL_PREVIEW==='1'&&!env.ORIGIN&&(env.HOST||'127.0.0.1')==='127.0.0.1'&&req.socket.remoteAddress==='127.0.0.1'&&['localhost','127.0.0.1'].includes(req.headers.host.split(':')[0])
 const cookie='; HttpOnly; SameSite=Strict; Path=/'+(env.VERCEL||env.ORIGIN?.startsWith('https')?'; Secure':'')
 const linkKey=env.ADMIN_LINK_KEY||''
 const sessionKey=k=>digest(k+':'+env.ADMIN_PASSWORD+':'+linkKey)
 if(op==='login'){
  check(typeof password==='string')
  const a=Buffer.from(password),p=Buffer.from(env.ADMIN_PASSWORD||'')
  if(linkKey){
   check(linkKey.length>=32&&typeof id==='string'&&id.length<=128&&
    timingSafeEqual(Buffer.from(digest(id)),Buffer.from(digest(linkKey))))
  }
  check((p.length>=12||((localPreview||linkKey.length>=32)&&p.length>=5))&&p.length===a.length&&timingSafeEqual(a,p))
  const k=uid()
  await pool.query('DELETE FROM pine.sessions WHERE expires<now()')
  await pool.query("INSERT INTO pine.sessions VALUES ($1,now()+interval '8 hours')",[sessionKey(k)])
  res.setHeader('Set-Cookie','pine='+k+cookie)
  return send(true)
 }
 if(op==='logout'){
  if(token)await pool.query('DELETE FROM pine.sessions WHERE token=$1',[sessionKey(token)])
  res.setHeader('Set-Cookie','pine=; Max-Age=0'+cookie)
  return send(true)
 }
 const needsAdmin=['dashboard','settings','restore','photo','edit'].includes(op)
 const admin=needsAdmin&&token&&(await pool.query('SELECT 1 FROM pine.sessions WHERE token=$1 AND expires>now()',[sessionKey(token)])).rowCount===1
 if(needsAdmin&&!admin)return send(false,401)
 const write=['settings','restore','photo','request','book','edit'].includes(op)
 const result=await transaction(async db=>{
 const c=await state(db,write)
 let out,mail,list=[]
 if(op==='manage'||op==='request'){
  check(typeof id==='string'&&/^[a-f0-9]{48}$/.test(id))
  list=(await db.query('SELECT body FROM pine.reservations WHERE id=$1',[id])).rows.map(x=>x.body)
 }else if(!['config','photo'].includes(op)){
  const sql=['search','calendar','book'].includes(op)?"SELECT body FROM pine.reservations WHERE body->>'end' > $1":'SELECT body FROM pine.reservations'
  list=(await db.query(sql,sql.includes('$1')?[b.start]:[])).rows.map(x=>x.body)
 }
 if(op=='config')out={...c,blocks:undefined,seasons:undefined,previewHint:localPreview&&env.ADMIN_PASSWORD==='admin',privateLogin:!!linkKey}
else if(op=='dashboard'&&admin){
  out={c,list,photos:await photos(db),history:(await db.query('SELECT revision,stamp FROM pine.history ORDER BY revision DESC')).rows}
}
else if((op=='settings'||op=='restore')&&admin){
  if(op=='restore'){
    const saved=(await db.query('SELECT body FROM pine.history WHERE revision=$1',[id])).rows[0]
    requireInput(saved,'This version is no longer available.')
    b={...saved.body,revision:b.revision}
  }
  validateSettings(b,c,list,iso(Date.now()),valid,await photos(db))
  const rev=c.revision||0
  await db.query('INSERT INTO pine.history VALUES ($1,now(),$2)',[rev,c])
  await db.query('DELETE FROM pine.history WHERE revision<=$1',[rev-15])
  b.revision=rev+1
  await save(db,'config',b)
  out=true
}
else if(op=='photo'&&admin){let f=uid();let buf=Buffer.from(b,'base64');check(buf.toString('hex',0,3)=='ffd8ff');check(buf.length<=3000000);await db.query('INSERT INTO pine.photos(id,jpeg) VALUES($1,$2)',[f,buf]);out=f}
else if(op=='calendar'){check(valid(b.start));out=Array.from({length:93},(_,i)=>{let d=iso(Date.parse(b.start)+day*i);return c.rooms.map((_,j)=>free(c,list,j,d))})}
else if(op=='search'){check(valid(b.start)&&valid(b.end)&&b.start>=iso(Date.now()));let find=x=>c.rooms.map((_,i)=>quote(c,list,x,i)).filter(Boolean);out={options:find(b)};for(let j=1;!out.options.length&&j<=60;j++){let start=iso(Date.parse(b.start)+j*day),end=iso(Date.parse(b.end)+j*day);if(find({...b,start,end}).length){out.alt={start,end};break}}}
else if(op=='manage'||op=='request'){out=list.find(x=>x.id===id);check(out);if(op=='request'){check(typeof b=='string'&&b.length<=1000);out.request=b;out.version=(out.version||0)+1;await save(db,id,out);mail=out}}
else if(op=='book'||(admin&&op=='edit')){
let old=op=='edit'&&list.find(x=>x.id===id);check(op=='book'||old)
check(Number.isInteger(b.room)&&c.rooms[b.room]&&typeof b.email=='string'&&typeof b.phone=='string'&&typeof b.name=='string'&&b.name.trim()&&/^\S+@\S+\.\S+$/.test(b.email)&&/^\+[\d ()-]{6,25}$/.test(b.phone)&&b.country&&JSON.stringify(b).length<5000&&(old||b.start>=iso(Date.now())))
if(old){
 requireInput(['Pending','Confirmed','Checked In','Checked Out','Cancelled','No Show'].includes(b.status)&&valid(b.start)&&valid(b.end)&&b.start<b.end,'Check the dates and reservation status.')
 requireInput((old.version||0)===(b.version||0),'This reservation has changed. Refresh before editing.')
}
let q=quote(c,old&&!active(b)?[]:list.filter(x=>x.id!==old?.id),b,b.room);requireInput(q||old&&!active(b),'Room unavailable. Check dates, room quantity and occupancy.')
out={...b,...q,version:(old?.version||0)+1,status:old?b.status:'Confirmed',id:old?old.id:uid(),ref:old?old.ref:'PH-'+uid().slice(0,10).toUpperCase()}
if(old){check(Number.isFinite(b.total)&&b.total>=0);out.total=b.total}
else{check(b.total===q.total);delete out.request}
await save(db,out.id,out);mail=out
}else throw Error()

 return {out,mail,c}
 },!write)
 if(result.mail)await notify(result.mail,result.c)
 send(result.out)
 }catch(e){
 if(!(e instanceof InputError))console.error('Request failed',e.code||e.name)
 if(!res.headersSent)send(e instanceof InputError?{message:e.message}:false,e instanceof InputError?400:500)
 }
}
