import {validateSettings,InputError,requireInput} from './validate.mjs'
import {readdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {createReadStream,statSync,writeFileSync} from 'node:fs'
process.chdir(import.meta.dirname)
const db=new DatabaseSync(process.env.DB||'pine.sqlite'),uid=()=>randomBytes(24).toString('hex'),env=process.env
db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS data(id TEXT PRIMARY KEY,body TEXT)')
const save=(id,v)=>db.prepare('INSERT OR REPLACE INTO data VALUES (?,?)').run(id,JSON.stringify(v)),get=id=>JSON.parse(db.prepare('SELECT body FROM data WHERE id=?').get(id)?.body||'null'),all=()=>db.prepare("SELECT body FROM data WHERE id!='config'").all().map(x=>JSON.parse(x.body))
if(!get('config'))save('config',{demo:true,email:'',phone:'',address:'',instagram:'',whatsapp:'',tax:0,headline:['Where the Mountains|Feel Like Home.','Ku malet|bëhen shtëpi.','Wo sich die Berge|wie Zuhause anfühlen.'],rooms:['Pine Classic','Forest Suite','Alpine Residence'].map((name,i)=>({name,stock:3,capacity:2+i,size:30+i*15,price:180+i*70,weekend:20,photos:[[4,3,0],[7,4,2],[3,7,4]][i],beds:1+i,extras:['Breakfast · Wi-Fi','Mëngjes · Wi-Fi','Frühstück · WLAN']})),seasons:[],blocks:[]})
db.exec('CREATE TABLE IF NOT EXISTS history(revision INTEGER PRIMARY KEY,stamp TEXT,body TEXT)')
const sessions=new Map(),hits=new Map(),day=86400000,iso=t=>new Date(t).toISOString().slice(0,10),valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&iso(d)==d,active=b=>!['Cancelled','No Show'].includes(b.status)
function free(c,list,i,d){if(c.rooms[i].archived)return 0;return c.rooms[i].stock-list.filter(b=>active(b)&&b.room===i&&b.start<=d&&d<b.end).reduce((n,b)=>n+b.count,0)-c.blocks.filter(b=>b.room===i&&b.start<=d&&d<b.end).reduce((n,b)=>n+b.count,0)}
function quote(c,list,b,i){
let r=c.rooms[i],sum=0
if(!Number.isInteger(i)||!r||!valid(b.start)||!valid(b.end)||b.end<=b.start||Date.parse(b.end)-Date.parse(b.start)>90*day||![b.count,b.adults,b.children].every(Number.isSafeInteger)||b.count<1||b.children<0||b.adults<b.count||b.adults+b.children>r.capacity*b.count)return
for(let t=Date.parse(b.start);t<Date.parse(b.end);t+=day){let d=iso(t);if(free(c,list,i,d)<b.count)return
sum+=b.count*((c.seasons.find(s=>s.room===i&&s.start<=d&&d<s.end)?.price??r.price)+([5,6].includes(new Date(t).getUTCDay())?r.weekend:0))}
return {room:i,sum,total:Math.round(sum*(100+c.tax))/100}}
function notify(b,c){
if(!env.RESEND_KEY||!env.FROM||!env.ORIGIN)return
let subject=['Your reservation','Rezervimi juaj','Ihre Reservierung'][b.lang]||'Pine Hotel'
for(let to of [b.email,c.email].filter(Boolean))fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:env.FROM,to,subject:subject+' · '+b.ref,text:[c.demo?'DEMO':'',subject,b.status,b.name,c.rooms[b.room].name,b.start+' → '+b.end,'€'+b.total,['Pay at the hotel','Pagesa në hotel','Zahlung im Hotel'][b.lang],env.ORIGIN+'/#manage/'+b.id,b.request].join('\n')})}).then(r=>{if(!r.ok)console.error('Mail failed',r.status)}).catch(()=>console.error('Mail unavailable'))}
createServer(async(req,res)=>{
let send=(o,s=200)=>{res.writeHead(s,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(o))},check=x=>{if(!x)throw Error()}
try{
res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY')
let path=req.url.split('?')[0]
if(path=='/sitemap.xml'){res.setHeader('Content-Type','application/xml');return res.end('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...get('config').rooms.flatMap((r,i)=>r.archived?[]:['/room/'+i])].map(p=>'<url><loc>'+(env.ORIGIN||'http://127.0.0.1:43785')+p+'</loc></url>').join('')+'</urlset>')}
if(req.method=='GET'){
let file=path==='/admin'?'/admin.html':path==='/'||/^\/room\/\d+$/.test(path)?'/index.html':path
check(/^\/[\w-]+\.(html|css|js|webp|jpg|png|mp4)$/.test(file))
let size=statSync('public'+file).size,range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/),start=+(range?.[1]||0),end=Math.min(size-1,+(range?.[2]||size-1))
check(start<=end);res.setHeader('Content-Type',({html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mp4:'video/mp4',jpg:'image/jpeg'})[file.split('.')[1]]||'image/'+file.split('.')[1])
res.setHeader('Accept-Ranges','bytes');if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
res.setHeader('Content-Length',end-start+1);res.writeHead(range?206:200);return createReadStream('public'+file,{start,end}).pipe(res)}
check(path=='/api'&&req.headers['content-type']=='application/json'&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host))
let raw='';req.setEncoding('utf8');for await(let chunk of req){raw+=chunk;check(raw.length<7000000)}
let {op,b={},id,password}=JSON.parse(raw),key=req.socket.remoteAddress+op+Math.floor(Date.now()/60000),token=req.headers.cookie?.match(/pine=(\w+)/)?.[1],admin=sessions.get(token)>Date.now()
hits.set(key,(hits.get(key)||0)+1);check(hits.get(key)<(op=='login'?10:op=='book'?20:180))
const localPreview=env.LOCAL_PREVIEW==='1'&&!env.ORIGIN&&(env.HOST||'127.0.0.1')==='127.0.0.1'&&req.socket.remoteAddress==='127.0.0.1'&&['localhost','127.0.0.1'].includes(req.headers.host.split(':')[0]);
if(op=='login'){let a=Buffer.from(password),p=Buffer.from(env.ADMIN_PASSWORD||'');check((p.length>=12||(localPreview&&p.length>=5))&&p.length==a.length&&timingSafeEqual(a,p));let k=uid();sessions.set(k,Date.now()+28800000);res.setHeader('Set-Cookie','pine='+k+'; HttpOnly; SameSite=Strict; Path=/'+(env.ORIGIN?.startsWith('https')?'; Secure':''));return send(true)}
if(op=='logout'){sessions.delete(token);return send(true)}
db.exec('BEGIN IMMEDIATE')
let c=get('config'),list=all(),out,mail
if(op=='config')out={...c,blocks:undefined,seasons:undefined,previewHint:localPreview&&env.ADMIN_PASSWORD==='admin'}
else if(op=='dashboard'&&admin){
  out={c,list,photos:readdirSync('public').filter(f=>/^[a-f0-9]{48}\.jpg$/.test(f)).map(f=>f.slice(0,-4)),history:db.prepare('SELECT revision,stamp FROM history ORDER BY revision DESC').all()}
}
else if((op=='settings'||op=='restore')&&admin){
  if(op=='restore'){
    const saved=db.prepare('SELECT body FROM history WHERE revision=?').get(id)
    requireInput(saved,'This version is no longer available.')
    b={...JSON.parse(saved.body),revision:b.revision}
  }
  validateSettings(b,c,list,iso(Date.now()),valid)
  const rev=c.revision||0
  db.prepare('INSERT INTO history VALUES (?,?,?)').run(rev,new Date().toISOString(),JSON.stringify(c))
  db.prepare('DELETE FROM history WHERE revision<=?').run(rev-15)
  b.revision=rev+1
  save('config',b)
  out=true
}
else if(op=='photo'&&admin){let f=uid();let buf=Buffer.from(b,'base64');check(buf.toString('hex',0,3)=='ffd8ff');writeFileSync('public/'+f+'.jpg',buf);out=f}
else if(op=='calendar'){check(valid(b.start));out=Array.from({length:93},(_,i)=>{let d=iso(Date.parse(b.start)+day*i);return c.rooms.map((_,j)=>free(c,list,j,d))})}
else if(op=='search'){check(valid(b.start)&&valid(b.end)&&b.start>=iso(Date.now()));let find=x=>c.rooms.map((_,i)=>quote(c,list,x,i)).filter(Boolean);out={options:find(b)};for(let j=1;!out.options.length&&j<=60;j++){let start=iso(Date.parse(b.start)+j*day),end=iso(Date.parse(b.end)+j*day);if(find({...b,start,end}).length){out.alt={start,end};break}}}
else if(op=='manage'||op=='request'){out=list.find(x=>x.id===id);check(out);if(op=='request'){check(typeof b=='string'&&b.length<=1000);out.request=b;out.version=(out.version||0)+1;save(id,out);mail=out}}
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
save(out.id,out);mail=out
}else throw Error()
db.exec('COMMIT');send(out);if(mail)notify(mail,c)
}catch(e){if(db.isTransaction)db.exec('ROLLBACK');if(!res.headersSent)send(e instanceof InputError?{message:e.message}:false,400)}
}).listen(+env.PORT||43785,env.HOST||'127.0.0.1')



