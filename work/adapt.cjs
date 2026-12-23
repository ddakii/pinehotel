const fs=require('fs'),dir='../outputs/public/'
let app=fs.readFileSync(dir+'app.js','utf8'),book=fs.readFileSync(dir+'booking.js','utf8'),html=fs.readFileSync(dir+'index.html','utf8')
let defaults={}
for(const [key,start] of Object.entries({subtitle:'An intimate',intro:'A slower',welcome:'Snow gathers',mountain:'Beyond the Slopes',dining:'Warmth, served',food:'A table by',day:'A Day at',escape:'Your mountain',directions:'Directions and',privacy:'Demo · Contact',cancellation:'Demo · Request',morning:'A quiet morning',slopes:'Above the slopes',afternoon:'Back to warmth',evening:'An evening to remember',night:'Stillness in the mountains'})){
 let j=app.indexOf("'"+start),s=app.slice(j+1,app.indexOf("'",j+1))
 if(j<0)throw Error(key)
 defaults[key]=s.replaceAll('<br>','\n').replace(/<\/?em>/g,'').split('|')
 if(app.includes("t('"+s+"')"))app=app.replace("t('"+s+"')","copyText('"+key+"')")
 else app=app.replace("'"+s+"'","'"+key+"'")
}
fs.writeFileSync(dir+'site.js','const defaultCopy = '+JSON.stringify(defaults,null,2)+'\nfunction copyText(key){return esc(c.copy?.[key]?.[L]||defaultCopy[key][L]).replaceAll("\\n","<br>")}\n')
app=app.replace("t(i?'cancellation':'privacy')","copyText(i?'cancellation':'privacy')").replace("':00 &nbsp; '+t(s)","':00 &nbsp; '+copyText(s)").replace("'+[6,7,4,8,1][i]+'","'+JSON.stringify((c.moments||[6,7,4,8,1])[i]).replaceAll('' + String.fromCharCode(34),'&quot;')+'")
.replace('src="/6.webp"','src="${pic(c.moments?.[0]??6)}"').replace('${img(2)}${img(1)}','${img(c.welcomePhotos?.[0]??2)}${img(c.welcomePhotos?.[1]??1)}')
.replace('class="banner end"','class="banner end" style="background-image:url(${pic(c.finalPhoto??3)})"')
.replace('function home(){','function home(){\nif(c.gallery)photos.splice(0,photos.length,...c.gallery)')
.replace("if(!r.ok)throw Error();","if(!r.ok){let err=await r.json().catch(()=>null);throw Error(err?.message||'Check your entries or sign in again.')}").replace("index=(index+delta+c.rooms.length)%c.rooms.length;","let live=c.rooms.map((r,i)=>r.archived?-1:i).filter(i=>i>=0);index=live[(Math.max(0,live.indexOf(index))+delta+live.length)%live.length];")
.replace("0${index+1}","0${live.indexOf(index)+1}").replace('<p>${money(r.price)}','${r.description?.[L]?"<p>"+esc(r.description[L])+"</p>":""}<p>${money(r.price)}')
.replace("const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),L=+(localStorage.lang||0)","const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),L=location.pathname==='/admin'?0:+(localStorage.lang||0)")
book=book.replace('r=c.rooms[i];if(r){','r=c.rooms[i];if(r&&!r.archived){').replace('modal.close();await adminPage();return','modal.close();details={};await adminPage();toast("Reservation saved");return')
html=html.replace('<script src="/app.js">','<script src="/site.js"></script><script src="/app.js">')
fs.writeFileSync(dir+'index.html',html.replace('<script src="/admin.js"></script>',''))
fs.writeFileSync(dir+'admin.html',html.replace('<title>Pine Hotel — Mountain Retreat</title>','<title>Pine Hotel · Management</title><meta name="robots" content="noindex">').replace('<body>','<link rel="stylesheet" href="/admin.css"><body class="staff">'))
fs.writeFileSync(dir+'app.js',app)
fs.writeFileSync(dir+'booking.js',book)
