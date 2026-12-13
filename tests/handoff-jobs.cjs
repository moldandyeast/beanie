const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chromium'})
 try{
 for (const [file,scoped] of [['dogfood22',false],['job-review',true]]) {
 const html=fs.readFileSync('build/'+file+'.html','utf8')
 const model=JSON.parse(html.match(/<script id="beanie-manifest" type="application\/json">([^<]+)<\/script>/)[1])
 assert.equal(model.flow.length,2)
 assert.equal(model.result.outcome,'Blocked')
 if(scoped){
 assert.equal(model.scope,'playtest');assert.equal(model.designSystem,null)
 assert.equal(model.playtests.length,1);assert.equal(model.ops.length,1)
 for(const e of model.playtests[0].events){
 if(e.screen)assert(model.flow.some(f=>f.id===e.screen))
 if(e.issue)assert(model.ops.some(o=>o.id===e.issue))
 }
 }else{
 assert.equal(model.ops.length,3);assert.deepEqual(model.ops[0].text,['Record flow','Start playtest'])
 }
 const p=await b.newPage({viewport:{width:1140,height:940}});p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.context().setOffline(true);await p.goto('file://'+process.cwd()+'/build/'+file+'.html')
 assert(await p.evaluate(()=>Array.from(document.querySelectorAll('img')).every(i=>i.naturalWidth>0)))
 console.log('PASS '+file+' offline images, outcome and scope')
 for(const id of ['#saveJson','#saveBrief']){
 const [dl]=await Promise.all([p.waitForEvent('download'),p.locator(id).click()])
 const str=fs.readFileSync(await dl.path(),'utf8')
 if(id==='#saveJson'){
 const {media,...data}=JSON.parse(str);assert.deepEqual(data,model)
 assert(Object.keys(media).length>0)
 for(const ref of [...model.flow.map(z=>z.image),...model.ops.flatMap(o=>Object.values(o.evidence))].filter(Boolean))assert(media[ref]?.startsWith('data:image/'),ref)
 }else assert(str.includes(model.task))
 }
 console.log('PASS '+file+' embedded media, JSON round trip and developer brief')
 await p.setViewportSize({width:390,height:844});await p.reload();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 console.log('PASS '+file+' fits a 390 px window')
 await p.close()
 }
 }finally{await b.close()}
})()
