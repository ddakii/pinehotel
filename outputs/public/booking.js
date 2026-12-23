const nights=()=>Math.round((Date.parse(b.end)-Date.parse(b.start))/day),nightText=()=>nights()+' '+t('nights|net|Nächte'),summary=()=>fmt(b.start)+' — '+fmt(b.end)+' · '+nightText()+' · '+(b.adults+b.children)+' '+t(guests)+' · '+b.count+' '+t(rooms)
function book(i=-1){preferred=i;offset=0;calendar()}
let first,inventory
async function calendar(){
let d=new Date(today);d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+offset);first=iso(d);inventory=await api('calendar',{start:first})
draw()}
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
let r=await api('search',b);results=r.options;alt=r.alt
if($('#bar'))$('#bar').innerHTML=bar()
pop('<small>'+summary()+'</small> '+btn(change,'calendar()','under')+'<h2>'+t(room)+'</h2>'+demo()+(results.length?results.sort((a,z)=>(z.room===preferred)-(a.room===preferred)).map(({room:i,total,sum})=>`<section class="result"><div><img id="pic${i}" data-n="0" src="${pic(c.rooms[i].photos[0])}" alt="Pine">${btn(direction(-1),'carousel('+i+',-1)','circle')}${btn(direction(1),'carousel('+i+',1)','circle')}</div><article>${info(c.rooms[i],sum/(nights()*b.count))}<p>${t(cancel)}<br><strong>${money(total)} · ${t('Total|Gjithsej|Gesamt')}</strong></p>${btn('Select room|Zgjidh dhomën|Auswählen','guest('+i+')')}</article></section>`).join(''):t('No matching availability.|Nuk ka dhoma të lira.|Keine passenden Zimmer verfügbar.')+(alt?btn(fmt(alt.start)+' — '+fmt(alt.end),'Object.assign(b,alt);search()'):'')))
results.forEach(({room:i})=>swipe($('#pic'+i),d=>carousel(i,d)))}
function guest(i){selection=results.find(x=>x.room===i);let {sum,total}=selection
pop(`<div class="summary">${esc(c.rooms[i].name)} · ${summary()} ${btn(change,'calendar()','under')}<br>${money(sum)} + ${money(total-sum)} ${t('tax|taksë|Steuer')} = <strong>${money(total)}</strong> · ${t(pay)}</div><h2>${t('Your details|Të dhënat tuaja|Ihre Daten')}</h2>${demo()}<form id="guestform">${[['name','Full name|Emri i plotë|Vollständiger Name'],['email','Email','email'],['phone','Phone (+…) |Telefon (+…)|Telefon (+…)','tel'],['country','Country|Shteti|Land'],['arrival','Arrival|Mbërritja|Ankunft','time'],['notes','Requests|Kërkesa|Wünsche']].map(([k,s,type],j)=>`<label>${t(s)}${j>=4?' ('+t('optional|opsionale|optional')+')':''}<input type="${type||'text'}" name="${k}" maxlength="500" ${j<4?'required':''} ${j==2?'pattern="[+].{6,24}"':''} value="${esc(details[k])}"></label>`).join('')}<button class="solid">${t('Confirm reservation|Konfirmo rezervimin|Verbindlich buchen')}</button></form>`)
let form=$('#guestform');form.oninput=()=>details=Object.fromEntries(new FormData(form));form.onsubmit=async e=>{e.preventDefault();form.oninput();e.submitter.disabled=true;try{let x=await api('book',{...b,...selection,...details});if(location.pathname=='/admin'){modal.close();details={};await adminPage();toast("Reservation saved");return}history.replaceState(null,'','/#manage/'+x.id);confirmation(x)}catch{e.submitter.disabled=false;alert(t('Booking unconfirmed. Recheck dates and details.|Rezervimi nuk është konfirmuar. Kontrollo të dhënat.|Buchung unbestätigt. Bitte Daten prüfen.'))}}}
function confirmation(x){let ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Pine//Hotel//EN','BEGIN:VEVENT','UID:'+x.ref+'@pine','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART;VALUE=DATE:'+x.start.replaceAll('-',''),'DTEND;VALUE=DATE:'+x.end.replaceAll('-',''),'SUMMARY:Pine Hotel '+x.ref,'END:VEVENT','END:VCALENDAR'].join('\r\n')
pop(`<small>${c.demo?'Demo · ':''}${x.ref}</small><h2>${t('Your reservation|Rezervimi juaj|Ihre Reservierung')}</h2><p>${x.status=='Confirmed'?t('Confirmed|Konfirmuar|Bestätigt'):esc(x.status)} · ${esc(c.rooms[x.room].name)} · ${money(x.total)}<br>${x.start} – ${x.end} · ${t(pay)}</p><a class="under" download="pine.ics" href="data:text/calendar,${encodeURIComponent(ics)}">${t('Add to calendar|Shto në kalendar|Zum Kalender hinzufügen')}</a><p>${t('Save this private link|Ruaj lidhjen private|Privaten Link speichern')}</p><input readonly onclick="this.select()" value="${esc(location.href)}"><p>${t('Change or cancellation request|Kërkesë për ndryshim ose anulim|Änderungs- oder Stornierungsanfrage')}</p><textarea id="request" maxlength="1000">${esc(x.request)}</textarea>${btn('Send request|Dërgo kërkesën|Anfrage senden','sendRequest()')}`)
$('#request').dataset.id=x.id}
async function sendRequest(){let el=$('#request');if(el.value.trim()){await api('request',el.value,el.dataset.id);alert(t('Request saved|Kërkesa u ruajt|Anfrage gespeichert'))}}
async function init(){c=await api('config',{staffLogin:location.pathname==='/admin'});if(location.pathname=='/admin')return adminPage()
if(location.pathname.startsWith('/room/')){let i=+location.pathname.split('/')[2],r=c.rooms[i];if(r&&!r.archived){main.innerHTML=header()+'<section class="detail">'+info(r)+demo()+btn(reserve,'book('+i+')')+'<div>'+r.photos.map((p,j)=>btn(img(p),'light(c.rooms['+i+'].photos,'+j+')','tile')).join('')+'</div></section>';$('header').className='dark';return}}
home();if(location.hash.startsWith('#manage/'))confirmation(await api('manage',{},location.hash.split('/')[1]))}
init()

