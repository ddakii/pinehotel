const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),L=location.pathname==='/admin'?0:(['0','1','2'].includes(localStorage.lang)?Number(localStorage.lang):1),t=s=>s.split('|')[L]||s.split('|')[0],lang=['en','sq','de'][L],money=n=>'€'+Number(n).toLocaleString(lang,{maximumFractionDigits:2}),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),pic=i=>'/'+i+(isNaN(i)?'.jpg':'.webp'),img=i=>`<img loading="lazy" alt="Pine Hotel" src="${pic(i)}">`,logo='<a href="/" class="logo"><img src="/logo.png" alt="Pine Hotel"></a>',btn=(s,fn,cl='solid')=>`<button type="button" class="${cl}" onclick="${fn}">${t(s)}</button>`,reserve='Reserve your stay|Rezervo qëndrimin|Aufenthalt buchen',room='Rooms & suites|Dhoma dhe suita|Zimmer & Suiten',checkin='Check-in|Mbërritja|Anreise',checkout='Check-out|Largimi|Abreise',guests='Guests|Mysafirë|Gäste',rooms='Rooms|Dhoma|Zimmer',searchLabel='Check availability|Kontrollo disponueshmërinë|Verfügbarkeit prüfen',reduce=matchMedia('(prefers-reduced-motion:reduce)').matches,day=86400000,iso=d=>new Date(d).toISOString().slice(0,10),today=iso(Date.now()),add=(s,n)=>iso(Date.parse(s)+n*day),fmt=s=>new Date(s).toLocaleDateString(lang,{day:'numeric',month:'short',timeZone:'UTC'}),b={start:add(today,1),end:add(today,3),adults:2,count:1,children:0,lang:L},links={welcome:'The hotel|Hoteli|Hotel',stay:room,mountain:'Experiences|Përvoja|Erlebnisse',dining:'Dining|Restoranti|Restaurant',gallery:'Gallery|Galeria|Galerie',location:'Location|Vendndodhja|Anfahrt'},photos=[7,0,4,2,3,5,1,6,8]
document.documentElement.lang=lang
if(location.pathname!=='/admin'){
 document.title='Pine Hotel — '+t('Mountain Retreat|Pushime në mal|Auszeit in den Bergen')
 document.querySelector('meta[name="description"]').content='Pine Hotel · '+defaultCopy.subtitle[L]
}
let c,index=0,preferred=-1,offset=0,selection,details={},gallery=[],current=0
async function api(op,b,id,password,signal){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,b,id,password}),signal})
 if(!r.ok){
  const body=await r.json().catch(()=>null)
  const error=new Error(body?.message||'Check your entries or sign in again.')
  error.status=r.status
  throw error
 }
 return r.json()
}
function inlineNotice(host,text){
 let el=host.querySelector('.booking-notice')
 if(!el){el=document.createElement('p');el.className='booking-notice';el.role='alert';host.append(el)}
 el.textContent=text
 el.scrollIntoView({block:'nearest'})
}
function pop(html,cl=''){modal.className=cl;modal.innerHTML=btn('×','modal.close()','close')+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
function nav(){return Object.entries(links).map(([id,s],i)=>`<a href="/#${id}" onclick="modal.close()" onfocus="preview.src=pic(${[0,4,7,8,2,3][i]})" onmouseover="this.focus()">${t(s)}</a>`).join('')}
const myBooking='My booking|Rezervimi im|Meine Buchung'
function menu(){pop('<img id="preview" src="/0.webp"><nav>'+nav()+btn(myBooking,'lookupForm()','lookup-menu')+btn(reserve,'book()')+'</nav>','menu')}
const paths={date:'M3 5H21V21H3Z M7 3V7 M17 3V7 M3 10H21',people:'M11 8a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M1 20v-2q6-9 13 0v2 M15 5q6 3 0 7 M17 14q6 2 5 6',bed:'M2 20V6 M2 16H22V20 M2 12H22V16 M5 12V8H11V12 M13 12V8H19V12',arrow:'M2 12H22 M15 5L22 12L15 19'}
const icon=k=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="${paths[k]}"/></svg>`
function header(){return `<header>${btn('<span class="burger"></span>'+t('Menu|Menu|Menü'),'menu()','plain')}${logo}<div><select aria-label="${t('Language|Gjuha|Sprache')}" onchange="localStorage.lang=this.value;location.reload()">${[1,0,2].map(i=>'<option value="'+i+'" '+(L===i?'selected':'')+'>'+['EN','SQ','DE'][i]+'</option>').join('')}</select>${btn('Reserve|Rezervo|Buchen','book()','ivory')}</div></header>`}
function bar(){return [[checkin,fmt(b.start),'date'],[checkout,fmt(b.end),'date'],[guests,b.adults+b.children,'people'],[rooms,b.count,'bed']].map(([s,v,k])=>btn(icon(k)+'<span><small>'+t(s)+'</small>'+v+'</span>⌄','book()','field')).join('')+btn(t(searchLabel)+icon('arrow'),'search()')}
function demo(){return c.demo?'<small>Demo · '+t('Property photos & sample rates|Foto të hotelit dhe tarifa shembull|Hotelbilder und Beispielpreise')+'</small>':''}
function info(r,rate=r.price){return `<h2>${esc(r.name)}</h2><p>${r.size} m² &nbsp; · &nbsp; ${r.capacity} ${t(+r.capacity===1?'Guest|Mysafir|Gast':guests)} &nbsp; · &nbsp; ${r.beds} ${t(+r.beds===1?'bed|shtrat|Bett':'beds|shtretër|Betten')}<br>${esc(r.extras[L])}</p>${r.description?.[L]?"<p>"+esc(r.description[L])+"</p>":""}<p>${money(rate)} / ${t('night|natë|Nacht')}</p>`}
function direction(step){
 const label=step<0?t('Prev|Para|Zurück'):t('Next|Pas|Weiter')
 return '<span class="desktop-arrow">'+(step<0?'←':'→')+'</span><span class="mobile-label">'+label+'</span>'
}
function showcase(delta=0){
 const live=c.rooms.map((r,i)=>r.archived?-1:i).filter(i=>i>=0)
 if(!live.length)return
 index=live[(Math.max(0,live.indexOf(index))+delta+live.length)%live.length]
 const r=c.rooms[index]
 $('#stay').innerHTML=`<button class="room-photo" onclick="light(c.rooms[index].photos,0)" aria-label="${esc(r.name)}">${img(r.photos[0])}</button>
 <article><small>${t(room)} · ${live.indexOf(index)+1}/${live.length}</small>${info(r)}
 <div class="room-actions"><a class="under" href="/room/${index}">${t('Discover room|Shiko dhomën|Zimmer ansehen')}<span class="desktop-arrow"> ↗</span></a>
 ${btn('Reserve room|Rezervo dhomën|Zimmer buchen','book(index)')}</div>
 <p class="room-nav">${btn(direction(-1),'showcase(-1)','circle')} ${btn(direction(1),'showcase(1)','circle')}</p>${demo()}</article>`
}
function backgroundFilm(name){
 const mobile=name==='retreat'&&matchMedia('(max-aspect-ratio: 4/5)').matches
 const clip=mobile?'retreat-mobile':name
 const source=reduce?'':'autoplay src="/'+clip+'.mp4"'
 return '<video class="ambient" aria-hidden="true" tabindex="-1" muted loop playsinline disablepictureinpicture disableremoteplayback poster="/'+clip+'.jpg" '+source+'></video>'
}
function home(){
if(c.gallery)photos.splice(0,photos.length,...c.gallery)
let address=encodeURIComponent(c.address)
main.innerHTML=header()+`<section class="hero">${backgroundFilm('retreat')}<div class="copy"><small class="orn">Pine Hotel &nbsp; ◆ &nbsp; Est. 2015</small><h1>${esc(c.headline[L]).replace('|','<br><em>')}</em></h1><p>${copyText('subtitle')}</p><div>${btn(reserve,'book()','ivory')}<a href="#welcome" class="under">${t('Discover Pine|Zbulo Pine|Pine entdecken')}<span class="desktop-arrow"> &nbsp; ↓</span></a></div></div>
<div id="bar">${bar()}</div></section>
<section id="welcome" class="split"><article><small>Pine Hotel ◆ Est. 2015</small><h2>${copyText('intro')}</h2><p>${copyText('welcome')}</p></article><div>${img(c.welcomePhotos?.[0]??2)}${img(c.welcomePhotos?.[1]??1)}</div></section><section id="stay" class="split"></section>
<section class="banner" id="mountain">${backgroundFilm('slopes')}<h2>${copyText('mountain')}</h2></section>
<section class="split" id="dining"><article><small>${t(links.dining)}</small><h2>${copyText('dining')}</h2><p>${copyText('food')}</p></article>${backgroundFilm('table')}</section>
<section class="split" id="day"><img id="moment" src="${pic(c.moments?.[0]??6)}" alt="Pine"><article><h2>${copyText('day')}</h2>${['morning','slopes','afternoon','evening','night'].map((s,i)=>btn(['08','11','15','19','22'][i]+':00 &nbsp; '+copyText(s).replaceAll('|','&#124;'),'moment.src=pic('+('c.moments?.['+i+']??'+[6,7,4,8,1][i])+')','row')).join('')}</article></section><section id="gallery"><h2>${t(links.gallery)}</h2>${photos.map((p,i)=>btn(img(p),'light(photos,'+i+')','tile')).join('')}</section>
<section id="location"><h2>${t(links.location)}</h2>${address?`<iframe title="Map" loading="lazy" src="https://maps.google.com/maps?q=${address}&output=embed"></iframe><a href="https://www.google.com/maps/dir/?api=1&destination=${address}">${esc(c.address)}<span class="desktop-arrow"> ↗</span></a>`:copyText('directions')}</section>
<section class="banner end" style="background-image:url(${pic(c.finalPhoto??3)})"><h2>${copyText('escape')}</h2>${btn(reserve,'book()','ivory')}</section><footer>
 ${logo}
 <nav aria-label="${t('Footer|Lidhje në fund të faqes|Fußnavigation')}">${Object.entries(links).map(([id,label])=>'<a href="/#'+id+'">'+t(label)+'</a>').join('')}</nav>
 ${c.email||c.phone||c.instagram||c.whatsapp?'<div class="footer-contact">'+
 (c.email?'<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a>':'')+
 (c.phone?'<a href="tel:'+esc(c.phone.replace(/[^+0-9]/g,''))+'">'+esc(c.phone)+'</a>':'')+
 (c.instagram?'<a href="https://instagram.com/'+encodeURIComponent(c.instagram)+'">Instagram</a>':'')+
 (c.whatsapp?'<a class="wa" href="https://wa.me/'+encodeURIComponent(c.whatsapp)+'">WhatsApp</a>':'')+'</div>':''}
 ${btn(myBooking,'lookupForm()','under lookup-link')}
 <div class="footer-legal">
  ${btn('Privacy|Privatësia|Datenschutz','policy(0)','plain')}
  ${btn('Cancellation|Anulimi|Stornierung','policy(1)','plain')}
 </div>
 <div class="copyright">© Pine Hotel ${new Date().getFullYear()}</div>
</footer>${btn(reserve,'book()','mobile solid')}`
if(!localStorage.intro){$('header').classList.add('intro');localStorage.intro=1}showcase();onscroll=()=>$('header').classList.toggle('dark',scrollY>60);onscroll();if(location.hash&&!location.hash.includes('/'))document.getElementById(location.hash.slice(1))?.scrollIntoView()}
function policy(i){pop('<p>'+copyText(i?'cancellation':'privacy')+'</p>')}
function swipe(el,fn){let x;el.ontouchstart=e=>x=e.touches[0].clientX;el.ontouchend=e=>{let d=x-e.changedTouches[0].clientX;if(Math.abs(d)>45)fn(Math.sign(d))}}
function light(arr,i){gallery=arr;current=(i+arr.length)%arr.length;pop(img(arr[current])+btn(direction(-1),'light(gallery,current-1)','circle')+btn(direction(1),'light(gallery,current+1)','circle'),'light');swipe(modal,d=>light(arr,current+d))}
modal.onkeydown=e=>{if(modal.className=='light'&&['ArrowLeft','ArrowRight'].includes(e.key))light(gallery,current+(e.key=='ArrowLeft'?-1:1))}
modal.onclose=()=>{modal.ontouchstart=modal.ontouchend=null}


