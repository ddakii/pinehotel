const nights=()=>Math.round((Date.parse(b.end)-Date.parse(b.start))/day),nightText=()=>nights()+' '+t('nights|net|Nächte'),summary=()=>fmt(b.start)+' — '+fmt(b.end)+' · '+nightText()+' · '+(b.adults+b.children)+' '+t(guests)+' · '+b.count+' '+t(rooms)
function book(i=-1){preferred=i;offset=0;return calendar()}
let first,inventory
const retryLabel='Try again|Provo përsëri|Erneut versuchen'
async function readStay(op,payload,again){
 const loading=t('Checking availability…|Po kontrollojmë disponueshmërinë…|Verfügbarkeit wird geprüft…')
 pop('<div class="stay-load" role="status"><small>Pine Hotel</small><h2>'+t(reserve)+'</h2><p>'+loading+'</p></div>')
 const panel=modal.querySelector('.stay-load')
 const current=()=>modal.open&&panel.isConnected
 for(let attempt=0;attempt<2&&current();attempt++){
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  const cancel=()=>{if(!modal.open)controller.abort()}
  modal.addEventListener('close',cancel)
  try{
   const data=await api(op,payload,undefined,undefined,controller.signal)
   if(!current())return
   if(op==='calendar'?(!Array.isArray(data)||data.length<62||!data.every(Array.isArray)):!Array.isArray(data?.options))throw Error('Incomplete availability response')
   return data
  }catch(error){
   if(!current())return
   if(!attempt&&(!error.status||error.status>=500)){
    await new Promise(resolve=>setTimeout(resolve,350))
    continue
   }
   const message=error.status===429?t('Please wait a minute and try again.|Prit një minutë dhe provo përsëri.|Bitte in einer Minute erneut versuchen.'):
    error.status===400?t('Please check your dates.|Kontrollo datat e qëndrimit.|Bitte Reisedaten prüfen.'):
    t('Availability could not be loaded. Please try again.|Nuk mund të kontrollonim disponueshmërinë. Provo përsëri.|Die Verfügbarkeit konnte nicht geladen werden. Bitte erneut versuchen.')
   panel.innerHTML='<h2>'+t(reserve)+'</h2><p role="alert">'+message+'</p>'+btn(retryLabel,again)+(op==='search'?' '+btn(change,'calendar()','under'):'')
   return
  }finally{
   clearTimeout(timer)
   modal.removeEventListener('close',cancel)
  }
 }
}
async function calendar(){
 const d=new Date(today)
 d.setUTCDate(1)
 d.setUTCMonth(d.getUTCMonth()+offset)
 const start=iso(d)
 const data=await readStay('calendar',{start},'calendar()')
 if(!data)return
 first=start
 inventory=data
 draw()
}
function draw(){
let blocked=i=>!inventory[i].some((n,j)=>n>=b.count&&(preferred<0||preferred===j))
function month(k){let d=new Date(first);d.setUTCMonth(d.getUTCMonth()+k);let s=iso(d),h='<h3>'+d.toLocaleDateString(lang,{month:'long',year:'numeric',timeZone:'UTC'})+'</h3><div class="grid">'
for(let j=0;j<7;j++)h+='<span>'+new Date(add('2024-01-01',j)).toLocaleDateString(lang,{weekday:'short',timeZone:'UTC'})+'</span>'
h+='<span></span>'.repeat((d.getUTCDay()+6)%7)
for(let j=0;add(s,j).slice(0,7)==s.slice(0,7);j++){let x=add(s,j),off=x<today||blocked((Date.parse(x)-Date.parse(first))/day)&&(!b.start||b.end||x<=b.start);h+=`<button ${off?'disabled':''} aria-label="${x}" class="${x==b.start||x==b.end?'solid':x>b.start&&x<b.end?'range':''}" onclick="pick('${x}')">${j+1}</button>`}
return '<div>'+h+'</div></div>'}
pop(`<small>Pine Hotel ◆ ${c.demo?'Demo':''}</small><h2>${t(reserve)}</h2><div class="between">${btn(direction(-1),'if(offset){offset--;calendar()}','circle')}${fmt(b.start)} — ${b.end?fmt(b.end)+' · '+nightText():t(checkout)}${btn(direction(1),'offset++;calendar()','circle')}</div><div class="months">${month(0)}${innerWidth>=760?month(1):''}</div><div class="counts">${['adults','children','count'].map((k,i)=>'<div>'+t(['Adults|Të rritur|Erwachsene','Children|Fëmijë|Kinder',rooms][i])+btn('−',"step('"+k+"',-1)",'')+b[k]+btn('+',"step('"+k+"',1)",'')+'</div>').join('')}</div>${b.end?btn(searchLabel,'search()'):t(checkout)}`)
}
function pick(x){if(b.end||x<=b.start){b.start=x;b.end=''}else b.end=x;draw()}
function step(k,n){b[k]=Math.max(k=='children'?0:1,Math.min(20,b[k]+n));b.adults=Math.max(b.adults,b.count);draw()}
function carousel(i,d){let el=$('#pic'+i),a=c.rooms[i].photos;el.dataset.n=(+el.dataset.n+d+a.length)%a.length;el.src=pic(a[el.dataset.n])}
const change='Change dates|Ndrysho datat|Daten ändern',cancel='Cancellation on request|Anulim me kërkesë|Stornierung auf Anfrage',pay='Pay at the hotel|Paguaj në hotel|Zahlung im Hotel'
let results,alt
async function search(){
if(!b.end||b.start<iso(Date.now())||b.end<=b.start)return book(preferred)
const r=await readStay('search',{...b},'search()')
if(!r)return
results=r.options;alt=r.alt
if($('#bar'))$('#bar').innerHTML=bar()
pop('<small>'+summary()+'</small> '+btn(change,'calendar()','under')+'<h2>'+t(room)+'</h2>'+demo()+(results.length?results.sort((a,z)=>(z.room===preferred)-(a.room===preferred)).map(({room:i,total,sum})=>`<section class="result"><div><img id="pic${i}" data-n="0" src="${pic(c.rooms[i].photos[0])}" alt="Pine">${btn(direction(-1),'carousel('+i+',-1)','circle')}${btn(direction(1),'carousel('+i+',1)','circle')}</div><article>${info(c.rooms[i],sum/(nights()*b.count))}<p>${t(cancel)}<br><strong>${money(total)} · ${t('Total|Gjithsej|Gesamt')}</strong></p>${btn('Select room|Zgjidh dhomën|Auswählen','guest('+i+')')}</article></section>`).join(''):t('No matching availability.|Nuk ka dhoma të lira.|Keine passenden Zimmer verfügbar.')+(alt?btn(fmt(alt.start)+' — '+fmt(alt.end),'Object.assign(b,alt);search()'):'')))
results.forEach(({room:i})=>swipe($('#pic'+i),d=>carousel(i,d)))}
function guest(i){
 selection=results.find(x=>x.room===i)
 const {sum,total}=selection
 const labels=[['name','Full name|Emri i plotë|Vollständiger Name','text','name'],['email','Email|Email|E-Mail','email','email'],['phone','Phone|Telefoni|Telefon','tel','tel'],['country','Country|Shteti|Land','text','country-name'],['arrival','Estimated arrival|Ora e mbërritjes|Ankunftszeit','time','off'],['notes','Requests|Kërkesa|Wünsche','text','off']]
 const input=([key,label,type,autocomplete],j)=>`<label>${t(label)}<input type="${type}" name="${key}" autocomplete="${autocomplete}" maxlength="${key==='phone'?26:key==='email'?320:500}" ${j<3?'required':''} value="${esc(details[key])}"></label>`
 pop(`<div class="summary">${esc(c.rooms[i].name)} · ${summary()} ${btn(change,'calendar()','under')}<br>${money(sum)} + ${money(total-sum)} ${t('tax|taksë|Steuer')} = <strong>${money(total)}</strong> · ${t(pay)}</div>
 <h2>${t('Your details|Të dhënat tuaja|Ihre Daten')}</h2>${demo()}
 <form id="guestform">${labels.slice(0,3).map(input).join('')}
 <details ${details.country||details.arrival||details.notes?'open':''}><summary>${t('Additional details (optional)|Të dhëna shtesë (opsionale)|Weitere Angaben (optional)')}</summary>
 ${labels.slice(3).map((x,j)=>input(x,j+3)).join('')}</details>
 <button class="solid">${t('Confirm reservation|Konfirmo rezervimin|Verbindlich buchen')}</button></form>`)
 const form=$('#guestform')
 const phone=form.elements.phone
 phone.oninput=()=>phone.setCustomValidity('')
 form.oninput=()=>details=Object.fromEntries(new FormData(form))
 form.onsubmit=async e=>{
  e.preventDefault()
  const value=phone.value.trim()
  if(!/^\+?[\d ().-]{6,26}$/.test(value)||!/^\d{6,18}$/.test(value.replace(/\D/g,''))){
   phone.setCustomValidity(t('Enter a phone number with 6–18 digits.|Shkruaj një numër telefoni me 6–18 shifra.|Bitte eine Telefonnummer mit 6–18 Ziffern eingeben.'))
   phone.reportValidity()
   return
  }
  form.oninput()
  const submit=form.querySelector('button')
  if(submit.disabled)return
  submit.disabled=true
  let x
  try{x=await api('book',{...b,...selection,...details})}
  catch{
   submit.disabled=false
   inlineNotice(form,t('Booking unconfirmed. Recheck dates and details.|Rezervimi nuk është konfirmuar. Kontrollo të dhënat.|Buchung unbestätigt. Bitte Daten prüfen.'))
   return
  }
  details={}
  if(location.pathname==='/admin'){modal.close();await adminPage();toast('Reservation saved');return}
  if(location.hash.startsWith('#manage/'))history.replaceState(null,'',location.pathname)
  confirmation(x)
 }
}
const refTitle='Booking code|Kodi i rezervimit|Buchungscode'
function lookupForm(){
 pop(`<small>Pine Hotel</small><h2>${t(myBooking)}</h2><form id="lookup">
 <label>Email<input name="email" autocomplete="email" type="email" maxlength="320" required></label>
 <label>${t(refTitle)}<input name="ref" placeholder="PH-XXXXXXXXXX" autocapitalize="characters" autocomplete="off" required maxlength="24"></label>
 <button class="solid">${t('Find booking|Gjej rezervimin|Buchung finden')}</button></form>`)
 const f=$('#lookup')
 f.onsubmit=async e=>{
  e.preventDefault()
  const button=f.querySelector('button')
  button.disabled=true
  try{
   const booking=await api('lookup',Object.fromEntries(new FormData(f)))
   if(f.isConnected&&modal.open)confirmation(booking)
  }catch(error){
   inlineNotice(f,error.status===400?t('Check your email and booking code.|Kontrollo emailin dhe kodin e rezervimit.|Bitte E-Mail und Buchungscode prüfen.'):t('Please try again in a minute.|Provo përsëri pas një minute.|Bitte in einer Minute erneut versuchen.'))
  }finally{button.disabled=false}
 }
}

function confirmation(x){let ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pine//Hotel//EN','BEGIN:VEVENT','UID:'+x.ref+'@pine','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+x.start.replaceAll('-',''),'DTEND;VALUE=DATE:'+x.end.replaceAll('-',''),'SUMMARY:Pine Hotel '+x.ref,'END:VEVENT','END:VCALENDAR'].join('\r\n')
 const statusText={'Confirmed':'Confirmed|Konfirmuar|Bestätigt','Pending':'Pending|Në pritje|Ausstehend','Cancelled':'Cancelled|Anuluar|Storniert','Checked In':'Checked in|Regjistruar|Eingecheckt','Checked Out':'Checked out|Larguar|Ausgecheckt','No Show':'No show|Nuk u paraqit|Nicht angereist'}
 const status=t(statusText[x.status]||'')
 const heading=t('Your reservation|Rezervimi juaj|Ihre Reservierung')
 const guide=t('Use your email and this code under My booking.|Te Rezervimi im, vendos emailin dhe këtë kod.|Öffnen Sie Meine Buchung mit Ihrer E-Mail-Adresse und diesem Code.')
 const receipt=[c.demo?'PINE HOTEL · DEMO':'PINE HOTEL',heading+' · '+status,x.ref,c.rooms[x.room].name,x.start+' – '+x.end,`${x.count} ${t(rooms)} · ${x.adults+x.children} ${t(guests)}`,money(x.total)+' · '+t(pay),guide].join('\r\n')
 const mail=x.emailAccepted===true?t('Confirmation sent to|Konfirmimi u dërgua te|Bestätigung gesendet an')+' '+esc(x.email):x.emailAccepted===false?t('Automatic email is unavailable. Save the code or open an email draft and press Send.|Dërgimi automatik nuk është i disponueshëm. Ruaj kodin ose hap emailin dhe shtyp Dërgo.|Automatischer Versand nicht verfügbar. Speichern Sie den Code oder öffnen Sie den Entwurf und tippen Sie auf Senden.'):''
 const draft=x.emailAccepted===false&&x.email?'mailto:'+encodeURIComponent(x.email).replace('%40','@')+'?subject='+encodeURIComponent('Pine Hotel · '+x.ref)+'&body='+encodeURIComponent(receipt):''
 pop(`<small>${c.demo?'Demo · ':''}Pine Hotel</small><h2>${heading}</h2>
 <p><strong>${esc(status)}</strong> · ${esc(c.rooms[x.room].name)}<br>${esc(x.start)} – ${esc(x.end)} · ${money(x.total)} · ${t(pay)}</p>
 ${mail?`<p role="status">${mail}</p>`:''}
 <div class="booking-code"><small>${t(refTitle)}</small><strong>${esc(x.ref)}</strong>${guide}</div>
 <div class="receipt-actions">${draft?'<a class="under" href="'+esc(draft)+'">'+t('Open email draft|Hap emailin|E-Mail-Entwurf öffnen')+'</a>':''}
 <a class="under" download="${esc(x.ref)}.txt" href="data:text/plain;charset=utf-8,${encodeURIComponent(receipt)}">${t('Save confirmation|Ruaj konfirmimin|Bestätigung speichern')}</a>
 <a class="under" download="pine.ics" href="data:text/calendar,${encodeURIComponent(ics)}">${t('Add to calendar|Shto në kalendar|Zum Kalender hinzufügen')}</a></div>
 <label>${t('Change or cancellation request|Kërkesë për ndryshim ose anulim|Änderungs- oder Stornierungsanfrage')}<textarea id="request" maxlength="1000">${esc(x.request)}</textarea></label>
 ${btn('Send request|Dërgo kërkesën|Anfrage senden','sendRequest()')}`)
 $('#request').dataset.id=x.id
}
async function sendRequest(){
 const el=$('#request')
 if(!el.value.trim())return
 try{await api('request',el.value,el.dataset.id);inlineNotice(modal,t('Request saved|Kërkesa u ruajt|Anfrage gespeichert'))}
 catch{inlineNotice(modal,t('Request could not be sent.|Kërkesa nuk u dërgua.|Anfrage konnte nicht gesendet werden.'))}
}
async function init(){
try{c=await api('config',{staffLogin:location.pathname==='/admin'})}
catch{main.innerHTML='<section class="detail"><h2>Pine Hotel</h2><p>'+t('Unable to load this page.|Faqja nuk u ngarkua.|Die Seite konnte nicht geladen werden.')+'</p>'+btn(retryLabel,'location.reload()')+'</section>';return}
if(location.pathname=='/admin')return adminPage()
if(location.pathname.startsWith('/room/')){let i=+location.pathname.split('/')[2],r=c.rooms[i];if(r&&!r.archived){main.innerHTML=header()+'<section class="detail">'+info(r)+demo()+btn(reserve,'book('+i+')')+'<div>'+r.photos.map((p,j)=>btn(img(p),'light(c.rooms['+i+'].photos,'+j+')','tile')).join('')+'</div></section>';$('header').className='dark';return}}
home();if(location.hash.startsWith('#manage/')){
 try{const reservation=await api('manage',{},location.hash.split('/')[1]);history.replaceState(null,'','/');confirmation(reservation)}
 catch{pop('<p role="alert">'+t('Could not open this booking.|Nuk u hap rezervimi.|Buchung konnte nicht geöffnet werden.')+'</p>'+btn(retryLabel,'location.reload()'))}
}}
init()

