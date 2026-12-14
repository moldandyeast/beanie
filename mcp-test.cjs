const fs=require('fs'),cp=require('child_process'),assert=require('node:assert/strict');
const root=process.cwd()+'/qa-mcp',session=crypto.randomUUID(),folder=root+'/'+session;fs.mkdirSync(folder,{recursive:true});
const src=fs.readFileSync('mcp.swift','utf8').replace(/let root=fm.urls.+/, 'let root=URL(fileURLWithPath:'+JSON.stringify(folder)+')');
fs.writeFileSync('test-server.swift',src);
const cmd='xcrun swiftc -target arm64-apple-macosx13.0 -module-cache-path build/Modules test-server.swift -o server-check';
cp.execFileSync('bash',['-c',cmd]);
const obj={title:'Studio',task:'Review',ops:[{id:'one',title:'Button',note:'Make it clear',status:'pending'}]};
fs.writeFileSync(folder+'/audit.json',JSON.stringify(obj));
function call(requests){
 const payload=requests.map(([method,name,args],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params:{name,arguments:args,protocolVersion:'2025-11-25'}})).join('\n')+'\n';
 return cp.execFileSync('./server-check',['--session',session],{input:payload,encoding:'utf8'}).trim().split('\n').map(l=>JSON.parse(l).result)
}
let [i,l,items,pin,reply,set,err]=call([['initialize'],['tools/list'],['tools/call','list_feedback'],['tools/call','get_feedback',{id:'one'}],['tools/call','reply',{id:'one',message:'Which color?'}],['tools/call','set_status',{id:'one',status:'resolved',message:'Fixed.'}],['tools/call','get_feedback',{id:'unavailable'}]]);
assert.equal(i.protocolVersion,'2025-11-25');assert.equal(l.tools.length,5);assert(l.tools.some(t=>t.name==="render_region"));assert(call([["tools/call","render_region",{selector:".shop",page:"beanie://terrain"}]])[0].isError);assert.equal(JSON.parse(items.content[0].text).items.length,1);assert.equal(JSON.parse(pin.content[0].text).id,'one');assert(!reply.isError&&!set.isError&&err.isError);assert.equal(fs.readdirSync(folder).length,3);fs.renameSync(folder+'/audit.json',folder+'/revoked.json');assert(call([['tools/call','list_feedback']])[0].isError);console.log('PASS handshake, discovery, list, pin, reply, status, unknown id, disconnected access')
