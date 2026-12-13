// Exercise the real Beanie UI as a page. Only the inner window's native bridge is simulated.
const http=require('node:http'),fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const studio=process.env.BEANIE_REFERENCE||'Resources/Studio';
const assets=new Map(fs.readdirSync(studio).filter(s=>/^[a-z][a-z.]+$/.test(s)).map(file=>[file,fs.readFileSync(path.join(studio,file),'utf8')]));
const bridge=`
const sendToHost=payload=>{
 if(payload.kind==='boot')setTimeout(()=>{
   const addr='https://shop.example/collection';
   receive({kind:'workspace',data:{active:'selftest',projects:[{id:'selftest',home:addr,name:'Shop review',author:'Reviewer',task:'',ops:[],shots:{}}]}})
   receive({kind:'state',address:addr,progress:1,loading:false})
   receive({kind:'loaded',page:addr})
   document.querySelector('#slot').style.cssText+=';background:white url(/shop.jpg) center top / cover no-repeat'
 },20);
 if(payload.kind==='save')setTimeout(()=>receive({kind:'saved',revision:payload.revision}),10)
};
`;
assets.set('studio.js',bridge+assets.get('studio.js').replace('webkit.messageHandlers.studio.postMessage','sendToHost'));
const sample=fs.readFileSync(process.env.BEANIE_EXAMPLE||'build/sample-review.html','utf8');
const img=Buffer.from(sample.match(/data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/=]{200000,})/)?.[1]||'','base64');
const server=http.createServer((req,res)=>{
 let file=req.url.slice(1).split('?')[0];if(file==='workspace')file='index.html';
 res.writeHead(200,{'Content-Type':file==='shop.jpg'?'image/jpeg':file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html','Cache-Control':'no-store'});
 res.end(file==='shop.jpg'?img:assets.get(file)||'')
});
server.listen(0,'127.0.0.1',()=>{
 const proc=cp.spawn('./build/driver',[],{stdio:'inherit',env:{...process.env,BEANIE_FIXTURE:'http://127.0.0.1:'+server.address().port+'/workspace'}});
 proc.on('exit',code=>{process.exitCode=code??1;server.close()})
})
