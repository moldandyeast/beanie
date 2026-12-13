const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{
let html=fs.readFileSync('build/sample-review.html','utf8');
let model=JSON.parse(html.match(/<script id="beanie-manifest" type="application\/json">([^<]+)<\/script>/)[1]);
assert.equal(model.ops.length,5);assert.equal(model.flow.length,2);
assert.equal(model.ops.at(-1).text[1],'Shop rain jackets');assert.equal(model.ops.at(-1).related.length,1);
for(const id of [...model.ops.flatMap(o=>Object.values(o.evidence)),...model.flow.map(z=>z.image)])assert(html.includes('id="'+id.slice(1)+'"'));
console.log('PASS static parsing, target relations, checks and media references')
let b=await chromium.launch({channel:'chromium'});
try{
 const p=await b.newPage({viewport:{width:1140,height:940}});p.setDefaultTimeout(4500);p.on('pageerror',e=>{console.log(e);process.exitCode=1})
 await p.context().setOffline(true);await p.goto('file://'+process.cwd()+'/build/sample-review.html');await p.locator('.wipe').scrollIntoViewIfNeeded();
 await p.screenshot({path:'build/offline.png'});
 const range=await p.locator('.split').boundingBox();
 await p.mouse.click(range.x+range.width*.19,range.y+range.height*.5);console.log('Divider',await p.locator('.split').inputValue());assert(+await p.locator('.split').inputValue()<25);
 await p.locator('.blend').check();assert.equal(await p.locator('.reveal').evaluate(el=>getComputedStyle(el).opacity),'0.5');
 await p.locator('.opacity').fill('87');assert.equal(await p.locator('.reveal').evaluate(el=>getComputedStyle(el).opacity),'0.87');
 for(const id of ['#saveJson','#saveBrief']){
 const [dl]=await Promise.all([p.waitForEvent('download'),p.locator(id).click()]);let str=fs.readFileSync(await dl.path(),'utf8');if(id==='#saveJson'){const {media,...data}=JSON.parse(str);assert.deepEqual(data,model);assert(Object.keys(media).length===4&&Object.values(media).every(src=>src.startsWith('data:image/jpeg;base64,')));}else assert(str.includes('Shop rain jackets'));
 }
 console.log('PASS offline divider, overlay, downloadable JSON round trip and Markdown')
 await p.setViewportSize({width:390,height:844});await p.reload();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);console.log('PASS mobile width and JSON media')
}finally{await b.close()}
})()
