// End-to-end test. Both the temporary MCP process and Mac app use isolated QA storage.
import fs from 'node:fs'
import path from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {previewShop} from '../examples/preview.mjs'
import {connect} from '../beanie.mjs'
const id=crypto.randomUUID(),base=path.resolve('build/QA-'+id+'/Connections')
fs.mkdirSync(base,{recursive:true})
const src=fs.readFileSync('mcp.swift','utf8').replace(/let root=fm.urls.+/,'let root=URL(fileURLWithPath:'+JSON.stringify(base)+').appendingPathComponent(args[2])')
fs.writeFileSync('build/region-server.swift',src)
execFileSync('xcrun',['swiftc','-module-cache-path','build/Modules','build/region-server.swift','-o','build/region-server'])
const app=spawn('./build/driver',[],{stdio:'inherit',env:{...process.env,BEANIE_QA_ID:id}})
const ended=new Promise(resolve=>app.on('exit',resolve))
let session,page,fail
try{
 for(let i=0;i<160&&!page;i++){
  await wait(100)
  session=fs.readdirSync(base)[0]
  if(session&&fs.existsSync(base+'/'+session+'/audit.json'))page=JSON.parse(fs.readFileSync(base+'/'+session+'/audit.json')).renderPage
 }
 assert.equal(page,'beanie://terrain')
 const client={callTool(params){
  const msg={jsonrpc:'2.0',id:1,method:'tools/call',params}
  const out=execFileSync('build/region-server',['--session',session],{input:JSON.stringify(msg)+'\n',maxBuffer:10e6,timeout:14000})
  const response=JSON.parse(out).result
  if(response.isError)console.log('Tool response',response.content[0].text)
  return response
 }}
 const list=()=>JSON.parse(client.callTool({name:'list_feedback',arguments:{}}).content[0].text)
 assert.equal(list().renderPage,page)
 await wait(700)
 const $=connect(client,page)
 await assert.rejects($('article').render(),/matches/)
 await assert.rejects($('.missing').render(),/No eligible/)
 await assert.rejects(connect(client,'https://other.invalid/')('.shop').render(),/Enable region/)
 const logo=await $('.logo').eq(0).render()
 assert.equal(logo.index,0)
 assert(Math.abs(logo.viewport.width-1280)<2)
 const {before,after}=await previewShop(client)
 for(const [name,r] of Object.entries({before,after})){
  const png=Buffer.from(r.image.data,'base64')
  assert.equal(png.toString('ascii',1,4),'PNG')
  assert.equal(png.readUInt32BE(16),r.imageWidth)
  assert(r.crop.width<r.viewport.width&&r.crop.height<r.viewport.height&&r.crop.width>100)
  assert.equal(r.page,page)
  fs.writeFileSync('build/region-'+name+'.png',png)
 }
 assert.deepEqual(after.counts,[1])
 assert.notEqual(after.image.data,before.image.data)
 console.log('PASS paired stdio MCP returned a scoped before/after PNG pair')
}catch(e){console.error(e);fail=true}
const code=await ended
if(fail||code!==0)process.exitCode=1
