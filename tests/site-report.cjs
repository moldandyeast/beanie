const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chromium'})
 try{
 const p=await b.newPage({viewport:{width:1140,height:940}});p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.context().setOffline(true);await p.goto('file://'+process.cwd()+'/build/site24.html')
 const m=JSON.parse(await p.locator('#beanie-manifest').textContent())
 assert.equal(m.scope,'system');assert.equal(m.playtests.length+m.ops.length+m.flow.length,0)
 assert.equal(m.designSystem.proposals.length,2);assert(m.designSystem.proposals.every(r=>r.site===m.designSystem.origin))
 assert(m.designSystem.coverage.every(row=>row.samples.length===2))
 assert.equal(m.comparisons.length,2);assert.equal(new Set(m.comparisons.map(p=>p.url)).size,2)
 console.log('PASS report has two sampled pages, two shared proposals, no comment feed or test data')
 await p.screenshot({path:'build/paper24.png'})
 assert(await p.evaluate(()=>Array.from(document.querySelectorAll('img')).every(i=>i.naturalWidth>100)))
 await p.locator('.showAfter').first().click();assert.equal(await p.locator('.split').first().inputValue(),'0')
 await p.locator('.showBefore').first().click();assert.equal(await p.locator('.split').first().inputValue(),'100')
 await p.locator('.blend').last().check();assert.equal(await p.locator('.reveal').last().evaluate(el=>getComputedStyle(el).opacity),'0.5')
 assert.equal(await p.locator('.split').first().inputValue(),'100')
 console.log('PASS both comparisons are independently interactive offline')
 for(const id of ['#saveJson','#saveBrief']){
 const [dl]=await Promise.all([p.waitForEvent('download'),p.locator(id).click()])
 const str=fs.readFileSync(await dl.path(),'utf8')
 if(id==='#saveJson'){
 const {media,...data}=JSON.parse(str);assert.deepEqual(data,m)
 assert.equal(Object.keys(media).length,4)
 for(const pair of m.comparisons){assert(media[pair.before].startsWith('data:image/'));assert.notEqual(media[pair.before],media[pair.after])}
 }else assert(['Georgia','border-radius','shop','collection'].every(t=>str.includes(t)))
 }
 console.log('PASS developer brief and JSON with four matching image references')
 await p.setViewportSize({width:390,height:844});await p.reload();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 console.log('PASS site report fits a 390 px window')
 }finally{await b.close()}
})()
