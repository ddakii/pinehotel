import {existsSync} from 'node:fs'
export class InputError extends Error {}
export function requireInput(ok, message='Check the highlighted settings and try again.'){
  if(!ok) throw new InputError(message)
}
export function validateSettings(next,old,bookings,today,valid){
  const test=requireInput
  const numeric=(x,min=0,max=1000000)=>Number.isInteger(x)&&x>=min&&x<=max
  const text=(x,max=2000)=>typeof x==='string'&&x.length<=max
  const languages=a=>Array.isArray(a)&&a.length===3&&a.every(s=>text(s,4000))
  const photo=x=>numeric(x,0,8)||(typeof x==='string'&&/^[a-f0-9]{48}$/.test(x)&&existsSync('public/'+x+'.jpg'))
  const album=(a,n)=>Array.isArray(a)&&a.length>0&&a.length<=100&&(!n||a.length===n)&&a.every(photo)
  test((next.revision??0)===(old.revision??0),'Another session saved changes. Refresh before editing again.')
  test(Array.isArray(next.rooms)&&next.rooms.length>=old.rooms.length&&next.rooms.length<=200,'Archive a category to remove it from sale.')
  test(next.rooms.some(r=>!r.archived),'Keep at least one room category visible.')
  test(languages(next.headline)&&next.headline.every(h=>h.trim())&&Object.values(next.copy||{}).every(languages),'Please check the translated text.')
  test(['email','phone','whatsapp','address','instagram'].every(k=>text(next[k],500))&&typeof next.demo==='boolean'&&Number.isFinite(next.tax)&&next.tax>=0&&next.tax<=100,'Check contact details and tax.')
  test(!next.gallery||album(next.gallery),'Select 1–100 gallery images.')
  test((!next.welcomePhotos||album(next.welcomePhotos,2))&&(!next.moments||album(next.moments,5))&&(next.finalPhoto==null||photo(next.finalPhoto)),'Choose photos for each section.')
  const names=new Set()
  for(const r of next.rooms){
    test(text(r.name,100)&&r.name.trim()&&!names.has(r.name.trim().toLowerCase()),'Give every category a unique name.')
    names.add(r.name.trim().toLowerCase())
    test(numeric(r.stock,0,1000)&&numeric(r.capacity,1,100)&&numeric(r.size,1,10000)&&numeric(r.beds,1,100)&&numeric(r.price)&&numeric(r.weekend)&&languages(r.extras)&&(!r.description||languages(r.description)),'Check the room details and rates.')
    test(album(r.photos),'Each room needs at least one photo.')
  }
  for(const x of [...next.seasons,...next.blocks]){
    test(numeric(x.room)&&next.rooms[x.room]&&valid(x.start)&&valid(x.end)&&x.end>x.start,'The end date must come after the start date.')
  }
  for(const [i,x] of next.seasons.entries()){
    test(numeric(x.price),'Use a whole euro amount for seasonal rates.')
    test(!next.seasons.slice(i+1).some(y=>x.room===y.room&&x.start<y.end&&y.start<x.end),'These seasonal rates overlap. Edit the existing date range first.')
  }
  for(const x of next.blocks)test(numeric(x.count,1,1000),'Enter how many rooms to close.')
  const active=bookings.filter(x=>!['Cancelled','No Show'].includes(x.status)&&x.end>today)
  next.rooms.forEach((r,i)=>{
    const stays=active.filter(x=>x.room===i)
    test(!r.archived||!stays.length,'Move upcoming and current reservations before archiving this room.')
    test(stays.every(x=>x.adults+x.children<=r.capacity*x.count),'This capacity is too low for an existing reservation.')
    const events=new Map()
    const change=(date,n)=>events.set(date,(events.get(date)||0)+n)
    for(const x of [...stays,...next.blocks.filter(x=>x.room===i&&x.end>today)]){
      change(x.start<today?today:x.start,x.count)
      change(x.end,-x.count)
    }
    let used=0
    for(const d of [...events.keys()].sort()){
      used+=events.get(d)
      test(used<=r.stock,r.name+' needs '+used+' rooms on '+d+' for bookings and closures. Adjust the quantity or dates.')
    }
  })
}
