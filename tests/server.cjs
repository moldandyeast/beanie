const http=require('node:http'),fs=require('node:fs'),cp=require('node:child_process');
const page=fs.readFileSync(__dirname+'/shop.html');
const server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(page)});
server.listen(0,'127.0.0.1',()=>{
 const proc=cp.spawn('./build/driver',[],{stdio:'inherit',env:{...process.env,BEANIE_FIXTURE:'http://127.0.0.1:'+server.address().port+'/gear'}});
 proc.on('exit',code=>{process.exitCode=code??1;server.close()})
})
