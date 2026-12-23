const fs=require('fs'),root='outputs/public/'
function edit(file,fn){let path=root+file;fs.writeFileSync(path,fn(fs.readFileSync(path,'utf8')))}
edit('admin.js',s=>s.replace('<div class="navlist">','<select id="mobilePage" aria-label="Dashboard section" onchange="showPage(pages[this.selectedIndex])">${options(pages,pages.indexOf(page))}</select><div class="navlist">')
.replace("page=p\n","page=p\n $('#mobilePage').selectedIndex=pages.indexOf(page)\n")
.replace("action(icon('exit')+'Sign out',","action(icon('exit')+'<span>Sign out</span>',")
.replace("await adminPage();toast('Changes saved')","await adminPage();toast('Changes saved')")
.replace("const active=records.filter(activeStay)","const active=records.filter(activeStay)")
.replace('function overview(){','function overview(){')
.replace('<div class="tools">\${c.demo?',`<div class="tools">\${action('Refresh','adminPage()','textBtn')}\${c.demo?`)
.replace('if(uploading)return\n  let submit','if(uploading)return\n  let submit')
.replace('Updated. Save', 'Updated. Save')
.replace('class="photoRow"', 'class="photoRow"'))
edit('admin.css',s=>s+`
#mobilePage{display:none}
.staff .editor h3{text-align:left}
@media(max-width:940px){
 .navlist{display:none}
 .staff #mobilePage{display:block;flex:1;background:#374a39;border-color:#637663;color:white;margin:0;font-size:16px}
 .staff .logout{margin:0;gap:0}
}
@media(max-width:540px){.top>span{font-size:11px}.top .tools{gap:10px}.top a,.top .textBtn{font-size:12px}}
`)
edit('app.js',s=>s.replace('function info(r){','function info(r,rate=r.price){').replace('money(r.price)','money(rate)').replace("'+JSON.stringify((c.moments||[6,7,4,8,1])[i]).replaceAll('' + String.fromCharCode(34),'&quot;')+'","'+('c.moments?.['+i+']??'+[6,7,4,8,1][i])+'").replace("copyText(s),'moment.src", "copyText(s).replaceAll('|','&#124;'),'moment.src"))
edit('booking.js',s=>s.replace('map(({room:i,total})','map(({room:i,total,sum})').replace('info(c.rooms[i])','info(c.rooms[i],sum/(nights()*b.count))'))
const readme='outputs/README.md'
let doc=fs.readFileSync(readme,'utf8')
doc=doc.replace('The preview uses an empty database and has no administrator password by default.','This local preview already has an administrator password. Keep the existing .env private.').replace('Copy .env.example','Only on a fresh installation, copy .env.example').replace(/4\. In Hotel[^]*?## Deployment/,`## Using the dashboard

- **Overview** shows inventory in use, arrivals and departures for today. Booking value includes every active stay arriving this month. Click a metric to see its reservations. Refresh to fetch new guest bookings.
- **Rooms** lets you add a category, change quantities, set capacity, enter localized amenities and descriptions, and reorder photos. Archive categories to hide them while preserving their history. Move active stays first.
- **Rates** sets the nightly base rate and a supplement for Friday and Saturday. A seasonal rate replaces the usual base for the selected nights. Tax is added at checkout. Existing booking totals stay unchanged.
- **Availability** shows seven days at a time. Click a day to see bookings or block rooms for maintenance. The end date is the first open day. Edit or remove closures in the list below. The system checks existing bookings before accepting a reduction in inventory.
- **Photos** lets you choose a position or reorder a gallery. Upload JPEG, PNG or WebP files up to 15 MB each. Uploads are resized and saved immediately as public JPEGs. Save changes to apply them to the page. Removing photos from a gallery keeps them available for reuse and version recovery. Only upload approved public images.
- **Website** lets you select English, Albanian or German. Edit each language separately. Save and refresh the guest website to verify your changes. Use a line break in the hero heading to start an italic second line.
- **Settings** controls tax, demo labels, email, phone, social links and the map address. Enter WhatsApp as international digits and Instagram as a username. Leave unknown values empty. The map address is sent to Google Maps when embedded. Version history restores all hotel settings together, including rates and closures. It keeps reservations intact.
- **Reservations** filters by guest, reference, date or status. Open Manage to change a stay or process a request. Use Recalculate total when you want current rates to replace the agreed total. Export CSV downloads the filtered list. Keep exports private.

## Deployment`).replace('Copy public and server.mjs','Copy public, validate.mjs and server.mjs').replace(' Add safeguards for staff inventory changes. Configuration editing is partial and JSON based.','')
fs.writeFileSync(readme,doc)
