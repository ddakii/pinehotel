const fs=require('fs'),file='outputs/server.mjs'
let s=fs.readFileSync(file,'utf8')
s="import {validateSettings,InputError,requireInput} from './validate.mjs'\nimport {readdirSync} from 'node:fs'\n"+s
s=s.replace('const sessions=',"db.exec('CREATE TABLE IF NOT EXISTS history(revision INTEGER PRIMARY KEY,stamp TEXT,body TEXT)')\nconst sessions=")
.replace("function free(c,list,i,d){return","function free(c,list,i,d){if(c.rooms[i].archived)return 0;return")
.replace("let file=['/','/admin'].includes(path)","let file=path==='/admin'?'/admin.html':path==='/'")
.replace("...get('config').rooms.map((_,i)=>'/room/'+i)","...get('config').rooms.flatMap((r,i)=>r.archived?[]:['/room/'+i])")
.replace(/else if\(op=='dashboard'.*\r?\nelse if\(op=='settings'.*/, `else if(op=='dashboard'&&admin){
  out={c,list,photos:readdirSync('public').filter(f=>/^[a-f0-9]{48}\\.jpg$/.test(f)).map(f=>f.slice(0,-4)),history:db.prepare('SELECT revision,stamp FROM history ORDER BY revision DESC').all()}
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
}`)
.replace("if(op=='config')out=c","if(op=='config')out={...c,blocks:undefined,seasons:undefined}")
.replace("let q=quote(c,old",`if(old){
 requireInput(['Pending','Confirmed','Checked In','Checked Out','Cancelled','No Show'].includes(b.status)&&valid(b.start)&&valid(b.end)&&b.start<b.end,'Check the dates and reservation status.')
 requireInput((old.version||0)===(b.version||0),'This reservation has changed. Refresh before editing.')
}
let q=quote(c,old`)
.replace('check(q||old&&!active(b))',"requireInput(q||old&&!active(b),'Room unavailable. Check dates, room quantity and occupancy.')")
.replace('out={...b,...q,status:', 'out={...b,...q,version:(old?.version||0)+1,status:')
.replace('out.request=b;save','out.request=b;out.version=(out.version||0)+1;save')
.replace("}catch{if(db.isTransaction)db.exec('ROLLBACK');if(!res.headersSent)send(false,400)}","}catch(e){if(db.isTransaction)db.exec('ROLLBACK');if(!res.headersSent)send(e instanceof InputError?{message:e.message}:false,400)}")
fs.writeFileSync(file,s)
