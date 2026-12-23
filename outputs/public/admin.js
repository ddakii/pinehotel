let records=[],library=[],versions=[],page='Overview',week=today,filter='All',found=[],draft,albumKey,language=0,dirty=false,uploading=false
const languages=['English','Shqip','Deutsch'],statuses=['Pending','Confirmed','Checked In','Checked Out','Cancelled','No Show']
const pages=['Overview','Reservations','Availability','Rooms','Rates','Photos','Website','Settings']
Object.assign(paths,{
 Overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 Reservations:'M5 4h14v17H5z M9 2v5 M15 2v5 M8 11h8 M8 15h6',Availability:paths.date,Rooms:paths.bed,
 Rates:'M3 3h9l10 10-9 9L3 12Z M9 8a1 1 0 1 1-2 0a1 1 0 1 1 2 0',
 Photos:'M3 4h18v16H3z M3 17l5-5 4 4 4-6 5 6 M9 8a1 1 0 1 1-2 0a1 1 0 1 1 2 0',
 Website:'M2 4h20v14H2z M12 18v3 M7 21h10 M2 9h20',
 Settings:'M3 6h5m4 0h9 M3 12h12m4 0h2 M3 18h3m4 0h11 M8 4h4v4H8z M15 10h4v4h-4z M6 16h4v4H6z',
 exit:'M12 3H4v18h8 M9 12h13 M17 7l5 5-5 5',plus:'M12 4v16 M4 12h16',
 arrive:'M3 12h13M11 7l5 5-5 5M14 3h7v18h-7',depart:'M21 12H8m5-5-5 5 5 5M10 3H3v18h7',coin:'M19 5Q6 -2 6 12t13 7 M3 10h13 M3 14h11'
})
const action=(label,fn,cl='secondary')=>`<button type="button" class="${cl}" onclick="${fn}">${label}</button>`,
primary=(label,fn)=>action(label,fn,'primary'),badge=(s,kind='')=>`<span class="badge ${kind}">${esc(s)}</span>`,
activeStay=x=>!['Cancelled','No Show'].includes(x.status),
onDate=(x,d)=>x.start<=d&&d<x.end, totalOf=(a,key)=>a.reduce((n,x)=>n+x[key],0),
longDate=d=>new Date(d).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}),
sectionTitle=(name,commands='')=>`<div class="spread"><h3>${name}</h3><div class="tools">${commands}</div></div>`,
empty=s=>`<div class="empty">${s}</div>`,field=(name,title,value='',type='text',attrs='')=>`<label>${title}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`,
numberField=(name,label,value,min=0,max=1000000)=>field(name,label,value,'number',`required min="${min}" max="${max}"`),
memo=(name,title,value,lines=3)=>`<label class="wide">${title}<textarea name="${name}" rows="${lines}" maxlength="4000">${esc(value)}</textarea></label>`,
options=(arr,value)=>arr.map((v,i)=>`<option value="${i}" ${i==value?'selected':''}>${esc(v)}</option>`).join(''),
roomSelect=i=>`<label>Room category<select name="room">${options(c.rooms.map(r=>r.name),i)}</select></label>`,
newStay=()=>{Object.assign(b,{start:today,end:add(today,1),count:1,adults:2,children:0});details={};book()}
function toast(text){
 let el=document.createElement('div');el.className='toast';el.role='status';el.textContent=text;document.body.append(el);setTimeout(()=>el.remove(),3500)
}
function loginScreen(){
 const access=new URLSearchParams(location.hash.slice(1)).get('access')
 main.innerHTML=`<div class="login"><div class="signImage"><img src="/logo.png" alt="Pine Hotel"></div><div><form id="login"><small>Pine Hotel · Management</small><h1>Welcome back</h1><p>Sign in to manage your hotel.</p>${field('password','Administrator password','','password','required autocomplete="current-password"')}${c.previewHint?'<p class="hint">Password: <strong>admin</strong></p>':''}<p role="alert"></p><button class="primary">Sign in ${icon('arrow')}</button><a href="/">Return to website ↗</a></form></div></div>`
 if(c.privateLogin&&!access){
  $('#login').innerHTML='<small>Pine Hotel · Management</small><h1>Staff sign-in</h1><p>Open your private sign-in link to continue.</p><a href="/">Return to website ↗</a>'
  return
 }
 $('#login').onsubmit=async e=>{
  e.preventDefault()
  try{await api('login',{},access,e.target.password.value);if(access)history.replaceState(null,'','/admin');await adminPage()}catch{$('#login [role=alert]').textContent='Sign-in failed. Check your password and try again.'}
 }
}
async function adminPage(){
 document.documentElement.lang='en'
 let data
 try{data=await api('dashboard')}catch{return loginScreen()}
 c=data.c;records=data.list.sort((a,b)=>a.start.localeCompare(b.start))
 library=[...data.photos,...[7,0,4,2,3,5,1,6,8]];versions=data.history
 main.innerHTML=`<aside><a href="/" target="_blank"><img src="/logo.png" alt="Pine Hotel"></a><select id="mobilePage" aria-label="Dashboard section" onchange="showPage(pages[this.selectedIndex])">${options(pages,pages.indexOf(page))}</select><div class="navlist">${pages.map((p,i)=>([0,3,5].includes(i)?`<small>${i===0?'Front desk':i===3?'Inventory':'Property'}</small>`:'')+action(icon(p)+p,`showPage('${p}')`,'side')).join('')}</div>${action(icon('exit')+'<span>Sign out</span>',"api('logout').then(()=>location.reload())",'side logout')}</aside><div class="workspace"><div class="top"><span>${icon('date')} ${longDate(today)}</span><div class="tools">${action('Refresh','adminPage()','textBtn')}${c.demo?badge('Demo mode','gold'):''}<a href="/" target="_blank" rel="noopener">View website ↗</a></div></div><div id="desk"></div></div>`
 showPage(page)
}
function showPage(p){
 page=p
 $('#mobilePage').selectedIndex=pages.indexOf(page)
 document.querySelectorAll('.navlist button').forEach(el=>el.classList.toggle('selected',el.textContent===p))
 const tools={Overview:primary(icon('plus')+'New reservation','newStay()'),Reservations:action('Export CSV','exportCSV()')+primary('+ New reservation','newStay()'),Rooms:primary('+ Add room','roomForm()'),Availability:primary('+ Block dates',"period('blocks')"),Rates:primary('+ Seasonal rate',"period('seasons')"),Website:action('Version history','historyForm()'),Settings:action('Version history','historyForm()'),Photos:primary('Edit gallery',"photoForm('gallery')")}
 $('#desk').innerHTML=`<div class="spread title"><h1>${page}</h1><div class="tools">${tools[p]}</div></div><div id="panel"></div>`
 const render=[overview,reservationPage,availability,roomPage,ratePage,photoPage,websitePage,settingsPage][pages.indexOf(p)]
 $('#panel').innerHTML=render()
 if(p==='Reservations')filterRows()
 window.scrollTo({top:0,behavior:'instant'})
}
function overview(){
 const active=records.filter(activeStay),staying=active.filter(x=>onDate(x,today)),inUse=totalOf(staying,'count'),stock=totalOf(c.rooms.filter(r=>!r.archived),'stock'),arr=active.filter(x=>x.start===today),dep=active.filter(x=>x.end===today),month=active.filter(x=>x.start.slice(0,7)===today.slice(0,7))
 let stats=[['Occupancy',Math.round(inUse*100/(stock||1))+'%',`${inUse} of ${stock} rooms today`,'Rooms','In house'],['Arrivals',arr.length,'Checking in today','arrive','Arrivals'],['Departures',dep.length,'Checking out today','depart','Departures'],['Booking value',money(totalOf(month,'total')),'Arrivals this month','coin','This month']]
 let upcoming=active.filter(x=>x.start>=today).slice(0,5),requests=active.filter(x=>x.request).length
 return `<div class="stats">${stats.map(([name,value,hint,ico,f])=>action(`<span>${name}${icon(ico)}</span><b>${value}</b><em>${hint}</em>`,`toList('${f}')`,'stat')).join('')}</div>
 ${requests?action(requests+' guest change requests · Review →',"toList('Requests')",'notice'):''}
 ${calendarPanel(true)}
 <div class="card">${sectionTitle('Upcoming arrivals',action('View reservations →',"toList('All')",'textBtn'))}${tableRows(upcoming,'No upcoming arrivals. New bookings will appear here.')}</div>`
}
function toList(value){filter=value;showPage('Reservations')}
function rateFor(i,d){
 let r=c.rooms[i],season=c.seasons.find(x=>x.room===i&&onDate(x,d))
 return (season?.price??r.price)+([5,6].includes(new Date(d).getUTCDay())?r.weekend:0)
}
function available(i,d){return c.rooms[i].stock-totalOf([...records.filter(activeStay),...c.blocks].filter(x=>x.room===i&&onDate(x,d)),'count')}
function calendarPanel(compact=false){
 const start=compact?today:week,dates=Array.from({length:7},(_,j)=>add(start,j))
 const tools=compact?action('Manage availability →',"showPage('Availability')",'textBtn'):action('←',`changeWeek('${add(week,-7)}')`)+`<input aria-label="Start date" type="date" value="${week}" onchange="if(this.value)changeWeek(this.value)">`+action('→',`changeWeek('${add(week,7)}')`)+action('Today','changeWeek(today)')
 return `<div class="card">${sectionTitle('Room availability',tools)}<div class="scroll"><table class="week"><thead><tr><th>Room category</th>${dates.map(d=>`<th class="${d===today?'now':''}">${new Date(d).toLocaleDateString('en',{weekday:'short',timeZone:'UTC'})} ${+d.slice(-2)}</th>`).join('')}</tr></thead><tbody>${c.rooms.map((r,i)=>r.archived?'':`<tr><td><div class="roomtitle">${img(r.photos[0])}${esc(r.name)}</div></td>${dates.map(d=>{
 const n=available(i,d)
 return `<td>${action(`${n} <span>left</span>${compact?'':`<em>${money(rateFor(i,d))}</em>`}`,`dayInfo(${i},'${d}')`,'cell '+(!n?'zero':n===1?'low':''))}</td>`
 }).join('')}</tr>`).join('')}</tbody></table></div><div class="legend"><span>Available</span><span>Last room</span><span>Sold out or blocked</span></div></div>`
}
function changeWeek(d){week=d;showPage('Availability')}
function availability(){return calendarPanel()+periodList('blocks','Blocked dates')}
function dayInfo(i,d){
 const rows=records.filter(x=>x.room===i&&activeStay(x)&&onDate(x,d)),blocks=c.blocks.filter(x=>x.room===i&&onDate(x,d))
 pop(`<small>${longDate(d)}</small><h2>${esc(c.rooms[i].name)}</h2><p>${available(i,d)} available · ${money(rateFor(i,d))} per night</p><div class="tools">${primary('Block rooms',`period('blocks',-1,${i},'${d}')`)}${action('Set a rate',`period('seasons',-1,${i},'${d}')`)}</div>${blocks.map(x=>`<p>${x.count} closed · ${esc(x.label)} ${action('Edit',`period('blocks',${c.blocks.indexOf(x)})`)}</p>`).join('')}${tableRows(rows,'No reservations for this date.')}`,'editor')
}
function tableRows(rows,message='No matching reservations.'){
 return rows.length?`<div class="scroll"><table><thead><tr>${['Guest','Room','Stay','Status','Total',''].map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(x=>`<tr><td><strong>${esc(x.name)}</strong><em>${esc(x.ref)} ${x.request?' · Request':''}</em></td><td>${esc(c.rooms[x.room].name)} × ${x.count}</td><td>${fmt(x.start)} – ${fmt(x.end)}, ${x.end.slice(0,4)}</td><td>${badge(x.status,activeStay(x)?'':'red')}</td><td>${money(x.total)}</td><td>${action('Manage',`editStay(${records.indexOf(x)})`,'textBtn')}</td></tr>`).join('')}</tbody></table></div>`:empty(message)
}
function reservationPage(){
 const list=['All','Arrivals','Departures','In house','This month','Requests',...statuses]
 return `<div class="card"><div class="tools filters"><input type="search" placeholder="Search guest, reference or email" id="query" aria-label="Search reservations" oninput="filterRows()"><select aria-label="Reservation filter" onchange="filter=this.value;filterRows()">${list.map(s=>`<option ${s===filter?'selected':''}>${s}</option>`).join('')}</select><input id="stayDate" type="date" aria-label="Staying on" title="Staying on" onchange="filterRows()"></div><div id="rows"></div></div>`
}
function filterRows(){
 let q=$('#query').value.toLowerCase(),d=$('#stayDate').value
 found=records.filter(x=>{
  const tests={'All':true,'Arrivals':activeStay(x)&&x.start===today,'Departures':activeStay(x)&&x.end===today,'In house':activeStay(x)&&onDate(x,today),'This month':activeStay(x)&&x.start.slice(0,7)===today.slice(0,7),'Requests':!!x.request}
  return (tests[filter]??x.status===filter)&&(!d||onDate(x,d))&&[x.name,x.ref,x.phone,x.email,c.rooms[x.room].name].join(' ').toLowerCase().includes(q)
 })
 $('#rows').innerHTML=tableRows(found)+`<p>${found.length} reservations · ${money(totalOf(found.filter(activeStay),'total'))} excluding cancellations and no-shows</p>`
}
function exportCSV(){
 const rows=[['Reference','Guest','Room','Quantity','Arrival','Departure','Status','Total EUR'],...found.map(x=>[x.ref,x.name,c.rooms[x.room].name,x.count,x.start,x.end,x.status,x.total])]
 const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/^\s*[=+\-@]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.download='Pine-'+today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}

function leaveEditor(){if(uploading)return false;if(dirty&&!confirm('Discard unsaved changes?'))return false;dirty=false;modal.close();return true}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
modal.addEventListener('cancel',e=>{if(modal.classList.contains('editor')){e.preventDefault();leaveEditor()}})
function editor(title,fields,save,label='Save changes',extra=''){
 dirty=false;draft=structuredClone(c)
 pop(`<small>Pine Hotel · ${page}</small><h2>${title}</h2><form id="editorForm"><div class="fields">${fields}</div><div role="alert"></div><div class="foot">${extra}${action('Cancel','leaveEditor()')}<button class="primary" type="submit">${label}</button></div></form>`,'editor')
 modal.querySelector('.close').onclick=leaveEditor
 let form=$('#editorForm')
 form.oninput=()=>dirty=true
 form.onsubmit=async e=>{
  e.preventDefault();if(uploading)return
  let submit=form.querySelector('[type=submit]');submit.disabled=true
  try{
   await save(Object.fromEntries(new FormData(form)))
   dirty=false;modal.close();await adminPage();toast('Changes saved')
  }catch(error){let msg=form.querySelector('[role=alert]');msg.textContent=error.message;msg.scrollIntoView({block:'center'})}
  finally{submit.disabled=false}
 }
}
function editStay(i){
 const r=records[i]
 editor('Manage reservation',`<div class="wide">${badge(r.ref)}</div>`+roomSelect(r.room)+`<label>Status<select name="status">${options(statuses,statuses.indexOf(r.status))}</select></label>`+
 field('start','Check-in',r.start,'date','required')+field('end','Check-out',r.end,'date','required')+
 numberField('count','Rooms',r.count,1)+numberField('adults','Adults',r.adults,1)+numberField('children','Children',r.children)+field('arrival','Estimated arrival',r.arrival,'time')+
 field('name','Guest name',r.name,'text','required')+field('country','Country',r.country,'text','required')+field('email','Email',r.email,'email','required')+field('phone','Phone with country code',r.phone,'tel','required')+
 memo('notes','Guest notes',r.notes)+memo('request','Change request · clear when resolved',r.request)+field('total','Final total incl. tax (€)',r.total,'number','step="0.01" min="0" required')+`<div class="align">${action('Recalculate total','calculateStay()')}</div><p class="wide">Changing dates or room keeps the agreed total unless you recalculate it.</p>`,
 v=>api('edit',{...r,...v,status:statuses[v.status],room:+v.room,count:+v.count,adults:+v.adults,children:+v.children,total:+v.total},r.id))
}
function calculateStay(){
 let f=$('#editorForm'),v=Object.fromEntries(new FormData(f)),sum=0
 if(!v.start||!v.end||v.start>=v.end||Date.parse(v.end)-Date.parse(v.start)>90*day){f.querySelector('[role=alert]').textContent='Choose a stay of 1–90 nights.';return}
 for(let d=v.start;d<v.end;d=add(d,1))sum+=rateFor(+v.room,d)*v.count
 f.elements.total.value=(sum*(100+c.tax)/100).toFixed(2);dirty=true
}
function roomPage(){
 return `<div class="roomcards">${c.rooms.map((r,i)=>`<div class="card roomcard">${img(r.photos[0])}<article>${badge(r.archived?'Archived':r.stock+' in inventory',r.archived?'red':'')}<h3>${esc(r.name)}</h3><p>${r.capacity} guests · ${r.beds} beds · ${r.size} m²</p><div class="spread"><div><strong>${money(r.price)}</strong> / night</div>${action('Edit room',`roomForm(${i})`)}</div></article></div>`).join('')}</div>`
}
function roomForm(i=c.rooms.length){
 const r=c.rooms[i]||{name:'',stock:1,beds:1,capacity:2,price:0,weekend:0,size:25,photos:[],extras:['','','']}
 editor(c.rooms[i]?'Edit room':'Add a room category',`<div class="wide">${field('name','Room name',r.name,'text','maxlength="100" required')}</div>`+
 numberField('stock','Rooms in inventory',r.stock,0,1000)+numberField('size','Area (m²)',r.size,1,10000)+numberField('capacity','Maximum guests per room',r.capacity,1,100)+numberField('beds','Beds per room',r.beds,1,100)+
 numberField('price','Nightly rate (€)',r.price)+numberField('weekend','Friday & Saturday extra (€)',r.weekend)+
 `<div class="wide"><h3>Room photos</h3><div id="album"></div></div><div class="wide"><h3>Room details</h3>${languages.map((l,j)=>`<details ${j===0?'open':''}><summary>${l}</summary>${field('extra'+j,'Included amenities',r.extras[j])}${memo('desc'+j,'Description',r.description?.[j],2)}</details>`).join('')}</div>
 <label class="wide tick"><input type="checkbox" name="archived" ${r.archived?'checked':''}>Archive this room and hide it from the website</label>`,async v=>{
 const updated={...draft.rooms[i],name:v.name.trim(),archived:!!v.archived,extras:languages.map((_,j)=>v['extra'+j]),description:languages.map((_,j)=>v['desc'+j])}
 for(let k of ['stock','beds','capacity','size','price','weekend'])updated[k]=+v[k]
 draft.rooms[i]=updated
 await api('settings',draft)
 })
 draft.rooms[i]=structuredClone(r);albumKey=i;renderAlbum()
}
function ratePage(){
 return `<div class="card">${sectionTitle('Standard rates',action('Edit tax','hotelSettings()'))}<p>Weekend prices include the Friday and Saturday supplement. Tax of ${c.tax}% is added at checkout.</p><div class="scroll"><table><tr><th>Room</th><th>Sun–Thu</th><th>Weekend extra</th><th>Fri–Sat</th><th></th></tr>${c.rooms.map((r,i)=>`<tr><td>${esc(r.name)}</td><td>${money(r.price)}</td><td>+ ${money(r.weekend)}</td><td>${money(r.price+r.weekend)}</td><td>${action('Edit rates',`editRate(${i})`)}</td></tr>`).join('')}</table></div></div>`+periodList('seasons','Seasonal rates')
}
function editRate(i){
 const r=c.rooms[i]
 editor(esc(r.name),numberField('price','Nightly rate (€)',r.price)+numberField('weekend','Friday & Saturday extra (€)',r.weekend)+'<p class="wide">New rates apply to future bookings. Existing totals stay unchanged.</p>',v=>{
 Object.assign(draft.rooms[i],{price:+v.price,weekend:+v.weekend});return api('settings',draft)
 })
}
function periodList(key,title){
 const block=key==='blocks'
 return `<div class="card">${sectionTitle(title,action(block?'+ Block dates':'+ Add rate',`period('${key}')`))}${c[key].length?`<div class="scroll"><table><tr><th>Room</th><th>Label</th><th>From</th><th>Until (exclusive)</th><th>${block?'Rooms closed':'Base rate'}</th><th></th></tr>${c[key].map((x,i)=>`<tr><td>${esc(c.rooms[x.room].name)}</td><td>${esc(x.label)}</td><td>${esc(x.start)}</td><td>${esc(x.end)}</td><td>${block?x.count:money(x.price)}</td><td>${action('Edit',`period('${key}',${i})`)}</td></tr>`).join('')}</table></div>`:empty(block?'No closures. Block dates for maintenance or private use.':'No special rates. Set a different price for holidays or peak season.')}</div>`
}
function period(key,i=-1,roomId=0,date=today){
 const x=c[key][i]||{room:roomId,start:date,end:add(date,1),price:c.rooms[roomId].price,count:1},block=key==='blocks'
 editor(block?'Block availability':'Seasonal rate',roomSelect(x.room)+field('label',block?'Reason (optional)':'Season name',x.label,'text','maxlength="80"')+field('start','First night',x.start,'date','required')+field('end','End date (excluded)',x.end,'date','required')+(block?numberField('count','Rooms to close',x.count,1):numberField('price','Nightly base rate (€)',x.price))+`<p class="wide">${block?'Rooms reopen on the end date. Existing bookings cannot be displaced.':'Friday and Saturday supplements still apply. The regular rate resumes on the end date.'}</p>`,v=>{
 draft[key][i<0?draft[key].length:i]={room:+v.room,start:v.start,end:v.end,label:v.label,[block?'count':'price']:+(block?v.count:v.price)}
 return api('settings',draft)
 },'Save',i>=0?action('Remove',`removePeriod('${key}',${i})`,'danger'):'')
}
async function removePeriod(key,i){
 if(!confirm('Remove this date range?'))return
 let next=structuredClone(c);next[key].splice(i,1)
 try{await api('settings',next);dirty=false;modal.close();await adminPage();toast('Date range removed')}catch(e){$('#editorForm [role=alert]').textContent=e.message}
}
const photoSections={gallery:'Website gallery',welcomePhotos:'Welcome photos',moments:'A day at Pine',finalPhoto:'Closing banner'}
function getAlbum(obj,k){
 if(typeof k==='number')return obj.rooms[k].photos
 return ({gallery:obj.gallery||[7,0,4,2,3,5,1,6,8],welcomePhotos:obj.welcomePhotos||[2,1],moments:obj.moments||[6,7,4,8,1],finalPhoto:[obj.finalPhoto??3]})[k]
}
function photoPage(){
 return `<div class="card">${sectionTitle('Website photography')}${Object.entries(photoSections).map(([k,s])=>`<div class="photoRow"><strong>${s}</strong><div>${getAlbum(c,k).slice(0,6).map(img).join('')}</div>${action('Edit',`photoForm('${k}')`)}</div>`).join('')}</div><div class="card">${sectionTitle('Room photography')}${c.rooms.map((r,i)=>`<div class="photoRow"><strong>${esc(r.name)}</strong><div>${r.photos.slice(0,6).map(img).join('')}</div>${action('Edit',`photoForm(${i})`)}</div>`).join('')}</div>`
}
let slot=0
function photoForm(k){
 editor(typeof k==='number'?esc(c.rooms[k].name):photoSections[k],'<div id="album" class="wide"></div>',()=>api('settings',draft))
 slot=0;albumKey=k
 if(typeof k==='string'&&k!=='finalPhoto')draft[k]=getAlbum(draft,k)
 renderAlbum()
}
const fixedAlbum=()=>['welcomePhotos','moments','finalPhoto'].includes(albumKey)
function renderAlbum(){
 const list=getAlbum(draft,albumKey),fixed=fixedAlbum(),labels=albumKey==='moments'?['08:00','11:00','15:00','19:00','22:00']:['Main','Inset']
 $('#album').innerHTML=`<p>${fixed?'Select a position, then choose a replacement below.':'Choose photos below. Use the arrows to reorder them. The first image is the cover.'}</p><div class="thumbs">${list.map((p,i)=>`<div class="thumb ${fixed&&i===slot?'chosen':''}">${fixed?action(img(p)+labels[i],`slot=${i};renderAlbum()`,'position'):img(p)+`<div>${i?action('←',`movePhoto(${i},-1)`,'mini'):''}${i<list.length-1?action('→',`movePhoto(${i},1)`,'mini'):''}${action('Remove',`movePhoto(${i},0)`,'mini')}</div>`}</div>`).join('')}</div>
 <label class="upload">Upload ${fixed?'photo':'photos'}<input type="file" ${fixed?'':'multiple'} accept="image/jpeg,image/webp,image/png" onchange="uploadFiles(this)"></label><span id="progress">JPEG, PNG or WebP · up to 15 MB each</span>
 <div class="library">${library.map((p,i)=>action(img(p),`choosePhoto(${i})`,'pick '+(list.includes(p)?'chosen':''))).join('')}</div>`
}
function movePhoto(i,d){
 let a=getAlbum(draft,albumKey)
 if(d)a.splice(i+d,0,a.splice(i,1)[0]);else a.splice(i,1)
 dirty=true;renderAlbum()
}
function choosePhoto(i){
 const p=library[i],a=getAlbum(draft,albumKey)
 if(albumKey==='finalPhoto')draft.finalPhoto=p
 else if(fixedAlbum())a[slot]=p
 else if(!a.includes(p))a.push(p)
 dirty=true;renderAlbum()
}
async function uploadFiles(input){
 if(uploading)return
 uploading=true;input.disabled=true
 try{
 for(const f of Array.from(input.files)){
 $('#progress').textContent='Uploading '+f.name+'…'
 if(f.size>15*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Select a JPEG, PNG or WebP up to 15 MB.')
 const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas'),ratio=Math.min(1,2000/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.round(bitmap.width*ratio);canvas.height=Math.round(bitmap.height*ratio)
 let ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
 let jpeg
 for(const quality of [.88,.78,.68,.55]){
   jpeg=canvas.toDataURL('image/jpeg',quality).split(',')[1]
   if(jpeg.length<=4000000)break
 }
 if(jpeg.length>4000000)throw Error('Please choose a smaller photo.')
 const id=await api('photo',jpeg)
 library.unshift(id);choosePhoto(0)
 }
 $('#progress').textContent='Uploaded. Save changes to publish.'
 }catch(e){$('#progress').textContent=e.message}
 finally{uploading=false;input.disabled=false}
}

const contentGroups=[
 ['Homepage hero','retreat.jpg',{headline:'Headline · use a line break for the italic second line',subtitle:'Supporting line'}],
 ['Welcome','2.webp',{intro:'Heading',welcome:'Introduction'}],
 ['Mountain & dining','8.webp',{mountain:'Mountain heading',dining:'Dining heading',food:'Dining description'}],
 ['A day at Pine','6.webp',{day:'Heading',morning:'08:00',slopes:'11:00',afternoon:'15:00',evening:'19:00',night:'22:00'}],
 ['Location & closing','3.webp',{directions:'Directions when no map address is set',escape:'Closing headline'}],
 ['Guest policies','1.webp',{privacy:'Privacy notice',cancellation:'Cancellation policy'}]
]
function websitePage(){
 return `<div class="card">${sectionTitle('Website text',`<select aria-label="Content language" onchange="language=+this.value;showPage('Website')">${options(languages,language)}</select>`)}
 <p>Edit one language at a time. Changes appear on the website after you save and refresh the page.</p>${contentGroups.map(([title,photo,fields],i)=>`<div class="contentRow"><img src="/${photo}" alt=""><div><strong>${title}</strong><p>${esc(copyValue(Object.keys(fields)[0]))}</p></div>${action('Edit text',`contentForm(${i})`)}</div>`).join('')}</div><div class="card">${sectionTitle('More website settings',action('Photos',"showPage('Photos')")+action('Contact & map','hotelSettings()'))}</div>`
}
function copyValue(k){return k==='headline'?c.headline[language].replace('|','\n'):c.copy?.[k]?.[language]||defaultCopy[k][language]}
function contentForm(i){
 const [name,,fields]=contentGroups[i]
 editor(name+' · '+languages[language],Object.entries(fields).map(([key,title])=>memo(key,title,copyValue(key),copyValue(key).length>90?5:2)).join(''),v=>{
 draft.copy??={}
 for(const [k,s] of Object.entries(v)){
 if(!s.trim())throw Error('Please fill in each text field.')
 if(k==='headline'){
 if(s.trim().includes('|')||s.trim().split('\n').length>2)throw Error('Use one or two lines for the headline.')
 draft.headline[language]=s.trim().replace('\n','|')
 }else{
 draft.copy[k]??=[...defaultCopy[k]]
 draft.copy[k][language]=s.trim()
 }
 }
 return api('settings',draft)
 },'Publish changes')
}
function settingsPage(){
 return `<div class="card">${sectionTitle('Hotel information',action('Edit settings','hotelSettings()'))}${[['Hotel email',c.email],['Telephone',c.phone],['Address',c.address],['Instagram',c.instagram],['WhatsApp',c.whatsapp],['Tax',c.tax+'%'],['Demo labels',c.demo?'Visible':'Hidden']].map(([s,v])=>`<div class="setting"><strong>${s}</strong><span>${esc(v||'Not set')}</span></div>`).join('')}</div>
 <div class="card">${sectionTitle('Version history',action('Review versions','historyForm()'))}<p>Restore the previous 15 versions of room, rate, availability and website settings. Reservations remain unchanged.</p></div>`
}
function hotelSettings(){
 editor('Hotel information',field('email','Hotel email',c.email,'email')+field('phone','Telephone',c.phone,'tel')+`<div class="wide">${field('address','Map address',c.address)}</div>`+field('instagram','Instagram username',c.instagram)+field('whatsapp','WhatsApp · digits with country code',c.whatsapp,'tel','pattern="[0-9]{6,16}"')+field('tax','Tax (%)',c.tax,'number','step="0.01" min="0" max="100" required')+`<label class="tick"><input name="demo" type="checkbox" ${c.demo?'checked':''}>Show demo labels</label><p class="wide">Keep demo labels on until you have confirmed room data, pricing and guest policies. Disabling them won’t change the policy text.</p>`,v=>{
 Object.assign(draft,v,{instagram:v.instagram.replace(/^@/,''),tax:+v.tax,demo:!!v.demo})
 return api('settings',draft)
 })
}
function historyForm(){
 pop(`<h2>Version history</h2><p>Each version contains all hotel settings just before a save. Restoring one keeps bookings and uploaded images intact.</p><div role="alert"></div>${versions.map(v=>`<div class="setting"><strong>Version ${v.revision}</strong> ${new Date(v.stamp).toLocaleString('en-GB')}${action('Restore',`restoreVersion(${v.revision})`)}</div>`).join('')||empty('Your first edit will create a restore point.')}`,'editor')
}
async function restoreVersion(rev){
 if(!confirm('Replace all room, rate, availability and website settings with version '+rev+'?'))return
 try{await api('restore',{revision:c.revision},rev);modal.close();await adminPage();toast('Version restored')}catch(e){modal.querySelector('[role=alert]').textContent=e.message}
}

