const {chromium}=require('playwright-core'),sharp=require('sharp')
;(async()=>{const browser=await chromium.launch({channel:'chrome'});try{
await Promise.all([1440,390].map(async width=>{
const p=await browser.newPage({viewport:{width,height:width==390?844:900},isMobile:width==390})
p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(12000)
await p.goto('http://127.0.0.1:43785/',{waitUntil:'domcontentloaded'})
await p.waitForFunction(()=>document.querySelector('.hero video')?.currentTime>0.25)
await sharp(await p.screenshot()).resize(width/2).toFile('loop'+width+'.jpg')
for(let id of ['.hero','#mountain','#dining']){
const clip=p.locator(id+' video')
await clip.evaluate(v=>v.scrollIntoView({behavior:'instant',block:'center'}))
await p.waitForFunction(id=>{const v=document.querySelector(id+' video');return !v.paused&&v.currentTime>0},id)
console.log(width,id,await clip.evaluate(v=>[v.currentSrc,v.duration,v.loop,v.autoplay,v.muted,v.controls,getComputedStyle(v).pointerEvents]))
await clip.evaluate(v=>v.currentTime=v.duration-.3)
await p.waitForFunction(id=>{const v=document.querySelector(id+' video');return !v.seeking&&v.currentTime<1.5&&!v.paused},id)
console.log('loop ok',width,id)
}
}))
}finally{await browser.close()}})()
