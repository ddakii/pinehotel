import {createServer} from 'node:http'
import {statSync,createReadStream} from 'node:fs'
import handle from './handler.mjs'
process.chdir(import.meta.dirname)
const env=process.env
createServer((req,res)=>{
 const path=req.url.split('?')[0]
 if(path==='/api'||path==='/sitemap.xml'||/^\/[a-f0-9]{48}\.jpg$/.test(path))return handle(req,res)
 try{
 const check=x=>{if(!x)throw Error()}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 if(req.method==='GET'){
 let file=path==='/admin'?'/admin.html':path==='/'||/^\/room\/\d+$/.test(path)?'/index.html':path
check(/^\/[\w-]+\.(html|css|js|webp|jpg|png|mp4)$/.test(file))
let size=statSync('public'+file).size,range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/),start=+(range?.[1]||0),end=Math.min(size-1,+(range?.[2]||size-1))
check(start<=end);res.setHeader('Content-Type',({html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mp4:'video/mp4',jpg:'image/jpeg'})[file.split('.')[1]]||'image/'+file.split('.')[1])
res.setHeader('Accept-Ranges','bytes');if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
res.setHeader('Content-Length',end-start+1);res.writeHead(range?206:200);return createReadStream('public'+file,{start,end}).pipe(res)}

 }catch{}
 res.writeHead(404);res.end()
}).listen(+env.PORT||43785,env.HOST||'127.0.0.1')
