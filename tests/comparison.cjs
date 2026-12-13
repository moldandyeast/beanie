const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chromium'})
 try{
 const p=await b.newPage({viewport:{width:1140,height:940}});p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{console.error(e);process.exitCode=1})
 await p.context().setOffline(true);await p.goto('file://'+process.cwd()+'/build/compare23.html')
 const model=JSON.parse(await p.locator('#beanie-manifest').textContent())
 assert.equal(model.scope,'comparison');assert.equal(model.playtests.length,2)
 const [a,c]=model.playtests;assert.equal(a.result.outcome,'Blocked');assert.equal(c.result.outcome,'Completed')
 assert.equal(c.retestOf,a.id);assert.equal(c.proposals[0],model.ops[1].id);assert.equal(model.ops[1].basedOn,model.ops[0].id)
 assert.equal(model.flow.length,3);assert.equal(model.ops.length,2);assert.equal(model.designSystem,null)
 console.log('PASS offline comparison links the right attempts, proposal and original pin')
 await p.screenshot({path:'build/paper23.png'})
 assert(await p.evaluate(()=>Array.from(document.querySelectorAll('img')).every(i=>i.naturalWidth>0)&&Array.from(document.querySelectorAll('a[href^="#"]')).every(a=>!!document.getElementById(a.hash.slice(1)))))
 const divider=+await p.locator('.split').inputValue(),box=model.ops[1].anchor[3],viewport=model.ops[1].viewport
 assert(divider/100>(box.x+box.w-viewport.scrollX)/viewport.width||divider/100<(box.x-viewport.scrollX)/viewport.width)
 for(const [which,value] of [['Before',100],['After',0],['Split',divider]]){
  await p.locator('.show'+which).click()
  assert.equal(+await p.locator('.split').inputValue(),value)
  assert.equal(await p.locator('.handle').isVisible(),which==='Split')
 }
 console.log('PASS the divider starts outside the changed link and clears both full previews')
 await p.locator('.blend').check();assert.equal(await p.locator('.reveal').evaluate(el=>getComputedStyle(el).opacity),'0.5')
 console.log('PASS images, internal links and before/after overlay')
 for(const id of ['#saveJson','#saveBrief']){
 const [dl]=await Promise.all([p.waitForEvent('download'),p.locator(id).click()])
 const str=fs.readFileSync(await dl.path(),'utf8')
 if(id==='#saveJson'){
 const {media,...data}=JSON.parse(str);assert.deepEqual(data,model)
 assert.equal(Object.keys(media).length,5)
 for(const ref of [...model.flow.map(z=>z.image),...model.ops.flatMap(o=>Object.values(o.evidence))].filter(Boolean))assert(media[ref]?.startsWith('data:image/'),ref)
 }else assert(['Shop trail gear','Blocked','Completed','Stuck'].every(t=>str.includes(t)))
 }
 console.log('PASS JSON round trip, five embedded images and both results in the implementation brief')
 await p.setViewportSize({width:390,height:844});await p.reload();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390)
 console.log('PASS comparison fits a 390 px window')
 }finally{await b.close()}
})()
