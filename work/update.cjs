const fs=require('fs'),root='../outputs/public/'
let src=fs.readFileSync(root+'app.js','utf8')
src=src.replace('slide=0,','').replace(/,pause:'M9 .*?}\r?\nconst icon/,'}\nconst icon')
.replace(/^function scene\(i\).*$/m,`function backgroundFilm(name){
 const mobile=name==='retreat'&&matchMedia('(max-aspect-ratio: 4/5)').matches
 const clip=mobile?'retreat-mobile':name
 const source=reduce?'':'autoplay src="/'+clip+'.mp4"'
 return '<video class="ambient" aria-hidden="true" tabindex="-1" muted loop playsinline disablepictureinpicture disableremoteplayback poster="/'+clip+'.jpg" '+source+'></video>'
}`)
.replace(/<video muted loop playsinline id="film".*?<\/video>/,"${backgroundFilm('retreat')}")
.replace(/<div class="rail">.*?<div id="bar">/,'<div id="bar">')
.replace(/<video controls muted .*?<\/video>/,"${backgroundFilm('slopes')}")
.replace(/<video src="\/1.mp4".*?<\/video>/,"${backgroundFilm('table')}")
.replace("header.classList.add('intro')","$('header').classList.add('intro')")
.replace('scene(0);','')
fs.writeFileSync(root+'app.js',src)
let css=fs.readFileSync(root+'style.css','utf8').replaceAll(',.rail div','').replaceAll('header,.rail,','header,').replace(/\.rail\{bottom:calc.*?\.circle,/,'.circle,').replace(/\.rail div\{gap:11px.*?\[hidden\]/,'[hidden]').replace(/\.rail\s*,#bar/,'#bar').replace(/\.rail [^{}]*\{[^}]+\}|\.rail\{[^}]+\}/g,'')
fs.writeFileSync(root+'style.css',css+'\n.ambient{pointer-events:none;user-select:none}.hero:after{background:linear-gradient(#10150f99,#10150f6b 30%,#15160f73 60%,#12150eb0)}\n')
