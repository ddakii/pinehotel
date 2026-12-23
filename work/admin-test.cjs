const {chromium}=require('playwright-core'),sharp=require('sharp'),assert=require('node:assert')
;(async()=>{
let browser=await chromium.launch({channel:'chrome'}),url='http://127.0.0.1:'+process.env.PORT
try{
let p=await browser.newPage({viewport:{width:1440,height:950}});p.setDefaultTimeout(4000)
p.on('pageerror',e=>console.log('PAGE ERROR',e));p.on('dialog',async d=>{console.log('dialog',d.message());await d.accept()})
let click=s=>p.locator(s).first().click(),by=s=>p.getByRole('button',{name:s,exact:true}).first().click(),fill=(s,v)=>p.fill('[name="'+s+'"]',v),snap=async n=>sharp(await p.screenshot()).resize({width:p.viewportSize().width<500?390:960}).toFile(n+'.jpg')
let save=async()=>{await click('#editorForm [type=submit]');await p.waitForSelector('dialog[open]',{state:'hidden'});await p.waitForTimeout(200)}
await p.goto(url+'/admin');await fill('password',process.env.ADMIN_PASSWORD);await by('Sign in');await p.waitForSelector('.stats');await p.waitForTimeout(400);await snap('overview')
await by('Rooms');await by('Edit room');await fill('name','Peak Room');await fill('price','200');await p.setInputFiles('input[type=file]','../outputs/public/0.webp');await p.waitForFunction(()=>document.querySelector('#progress')?.textContent.startsWith('Uploaded'));await snap('editor');await save()
await by('+ Add room');await fill('name','Test room');await fill('price','160');await click('.pick');await save();console.log('ROOMS',await p.locator('.roomcard h3').allTextContents())
await by('Rates');await by('+ Seasonal rate');await fill('price','320');await save()
await by('Availability');await by('+ Block dates');await fill('count','2');await save()
await by('+ Block dates');await fill('count','2');await click('#editorForm [type=submit]');await p.waitForSelector('#editorForm [role=alert]:not(:empty)');console.log('REJECTED',await p.locator('#editorForm [role=alert]').textContent());await by('Cancel')
await by('Website');await by('Edit text');await fill('headline','Hello\nPine');await save()
let pub=await browser.newPage();pub.on('pageerror',console.error);await pub.goto(url);await pub.waitForSelector('h1');console.log('GUEST',await pub.innerText('h1'),await pub.innerText('#stay h2'));assert((await pub.innerText('h1')).includes('Hello'));await pub.click('#day .row');await pub.close()
await by('Version history');await by('Restore');await p.waitForSelector('dialog[open]',{state:'hidden'});await p.waitForTimeout(250)
await by('Settings');await by('Edit settings');await fill('tax','10');await save()
await by('Photos');await by('Edit');await click('.mini');await save()
await by('Overview');await by('New reservation');await click('dialog > button.solid');await click('.result button.solid');for(let [k,v] of Object.entries({name:'Sample Guest',phone:'+3551234567',country:'AL',email:'test@example.org'}))await fill(k,v);await click('#guestform button');await p.waitForSelector('dialog[open]',{state:'hidden'});await p.waitForTimeout(300);await by('Reservations');await by('Manage');console.log('TOTAL',await p.inputValue('[name=total]'));await p.selectOption('[name=status]','2');await save();console.log('SAVED',await p.innerText('#rows'))
await p.setViewportSize({width:390,height:844})
for(let name of ['Overview','Reservations','Availability','Rooms','Rates','Photos','Website','Settings']){
 await by(name);console.log(name,await p.evaluate(()=>document.body.scrollWidth));if(name==='Overview')await snap('smallAdmin')
}
}finally{await browser.close()}})()
