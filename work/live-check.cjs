const {chromium}=require('playwright-core')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true})
 p.on('pageerror',e=>console.log('error',e.message));p.setDefaultTimeout(5000)
 await p.goto('http://127.0.0.1:43785/admin')
 await p.fill('[name=password]',process.env.ADMIN_PASSWORD);await p.click('#login button')
 await p.waitForSelector('#mobilePage')
 for(const s of ['Overview','Reservations','Rooms','Availability','Rates','Photos','Website','Settings']){
 await p.selectOption('#mobilePage',{label:s})
 console.log(s,await p.innerText('h1'),await p.evaluate(()=>document.body.scrollWidth))
 }
 await p.click('.logout');await p.waitForSelector('#login')
 await p.goto('http://127.0.0.1:43785/')
 await p.waitForSelector('#day .row');await p.locator('#day .row').nth(2).click()
 console.log('Timeline image',await p.locator('#moment').getAttribute('src'))
 await p.click('.mobile');await p.click('dialog > button.solid');await p.waitForSelector('.result')
 console.log('Search working')
 }finally{await browser.close()}
})()
