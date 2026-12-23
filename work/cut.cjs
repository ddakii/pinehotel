const {spawnSync,spawn}=require('child_process'),ff='./node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe',out='../outputs/public/';
const {once}=require('events')
function run(...args){
 const r=spawnSync(ff,['-loglevel','error','-y',...args],{maxBuffer:230*1024*1024})
 if(r.status!==0)throw Error(r.stderr.toString()||r.error)
 return r.stdout
}
async function render(name,h,shots,overlap){
 const size=720*h*1.5
 function read([i,start,n,y]){
  const data=run('-ss',(start/30).toFixed(5),'-i','new'+i+'.mp4','-vf','crop=720:'+h+':0:'+(h==1280?0:y-h/2),'-frames:v',''+n,'-an','-pix_fmt','yuv420p','-f','rawvideo','pipe:1')
  if(data.length!=size*n)throw Error('short read '+data.length)
  return Array.from({length:n},(_,j)=>data.subarray(j*size,(j+1)*size))
 }
 const file=out+name,proc=spawn(ff,['-v','error','-y','-f','rawvideo','-pix_fmt','yuv420p','-s','720x'+h,'-framerate','30','-i','pipe:0','-an','-c:v','libx264','-threads','4','-crf','18','-preset','fast','-movflags','+faststart',file+'.mp4'],{stdio:['pipe','ignore','inherit']})
 const closed=once(proc,'close')
 async function write(frame){if(!proc.stdin.write(frame))await once(proc.stdin,'drain')}
 let first=read(shots[0]),a=first
 for(let i=0;i<shots.length;i++){
  for(let j=overlap;j<a.length-overlap;j++)await write(a[j])
  let b=i+1<shots.length?read(shots[i+1]):first
  for(let j=0;j<overlap;j++){
   let x=a[a.length-overlap+j],y=b[j],mix=Buffer.allocUnsafe(size),w=Math.round(128-128*Math.cos(Math.PI*j/(overlap-1)))
   for(let p=0;p<size;p++)mix[p]=(x[p]*(256-w)+y[p]*w+128)>>8
   await write(mix)
  }
  a=b
 }
 proc.stdin.end()
 if((await closed)[0])throw Error('encode')
 run('-i',file+'.mp4','-frames:v','1','-q:v','2',file+'.jpg')
 console.log(name,shots.reduce((n,s)=>n+s[2]-overlap,0)/30)
}
(async()=>{
 const hero=[[1,2,90,722],[0,110,108,680],[2,407,108,744]]
 await render('retreat',540,hero,15)
 await render('retreat-mobile',1280,hero,15)
 await render('slopes',720,[[1,375,83,672],[1,479,82,670]],12)
 await render('table',1280,[[0,231,123,0],[2,313,65,0]],14)
})()
