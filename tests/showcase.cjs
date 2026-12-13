const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { chromium } = require('playwright')
const docs = path.resolve(__dirname, '../docs')
const types = {'.js':'text/javascript','.css':'text/css','.html':'text/html','.jpg':'image/jpeg','.svg':'image/svg+xml'}
const server = http.createServer((req,res)=>{
 const file = path.resolve(docs,'.'+(req.url==='/'?'/index.html':req.url))
 if(!file.startsWith(docs+'/') || !types[path.extname(file)] || !fs.existsSync(file)){
  res.writeHead(404);res.end();return
 }
 res.setHeader('Content-Type',types[path.extname(file)])
 fs.createReadStream(file).pipe(res)
})
async function verify(url){
 const browser=await chromium.launch({channel:'chromium'})
 try{
 for(const width of [1440,390,320,820,1100]){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',res=>{if(res.status()>=400)errors.push([res.status(),res.url()])})
  page.setDefaultTimeout(15000)
  const el=q=>page.locator(q),click=q=>el(q).first().click(),text=q=>el(q).innerText()
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow at '+width)
  const snap=async label=>{if(process.env.SCREENSHOTS)await page.screenshot({path:'build/'+label+width+'.png'})}
  await page.goto(url,{waitUntil:'load'})
  await fits()
  await page.evaluate(()=>Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode()})))
  await snap('hero')
  await click('#word');await click('#palette button:nth-child(2)');assert(await el('#palette').isHidden())
  await click('[data-get]');assert(await el('#get').isVisible());await page.keyboard.press('Escape')
  await click('#suggest');assert.equal(await text('#label'),'Shop trail gear')
  await click('#swatches button:last-child');await el('#radius').focus();await page.keyboard.press('Home')
  const fill=()=>el('#shop').evaluate(n=>getComputedStyle(n).backgroundColor)
  assert.equal(await fill(),'rgb(202, 255, 117)')
  await click('.compare');assert.equal(await text('#label'),'Shop the drop')
  await click('.compare');await click('#pin');await el('#note').fill('I expected a jacket.');await click('#save')
  await click('[data-mode=browse]');await click('#shop');assert.equal(await text('#label'),'Back to home')
  assert.equal(await fill(),'rgb(202, 255, 117)')
  await click('[data-mode=design]');await click('#shared');await click('#swatches button:nth-child(3)')
  await click('#location');assert.equal(await fill(),'rgb(202, 255, 117)')
  await click('[data-share]');assert((await text('#brief')).includes('I expected a jacket.'))
  const waiting=page.waitForEvent('download');await click('#saveJson')
  const data=JSON.parse(fs.readFileSync(await (await waiting).path(),'utf8'))
  assert.equal(data.edits.length,2)
  assert.equal(data.edits[1].set.backgroundColor,'#245BFF')
  assert.equal(data.edits[0].set.borderRadius,'0px')
  assert.equal(data.path.length,3)
  await page.keyboard.press('Escape')
  await click('#start');await click('#tour');await snap('tour')
  for(let i=1;i<=6;i++){
   await click('#skip');await fits()
   if(i===3)await snap('style')
  }
  assert(await el('#review').isVisible());await click('#review button')
  assert((await text('#brief')).includes('Shop trail gear'));await page.keyboard.press('Escape')
  await click('#stop');assert.equal(await text('#label'),'Shop trail gear')
  assert.equal(await text('#quote'),'I expected a jacket.')
  await click('#reset');assert.equal(await text('#label'),'Shop the drop')
  for(const name of ['design','system','collection','playtest']){
   await click('[data-screen='+name+']');await el('#shot').evaluate(img=>img.decode());await fits()
  }
  await click('[data-view=data]')
  assert.equal(JSON.parse(await text('#sample')).set['border-radius'],'8px')
  await fits();await click('[data-view=visual]')
  await el('.wipe input').focus();await page.keyboard.press('ArrowRight')
  assert.equal(await el('.wipe').evaluate(e=>e.style.getPropertyValue('--pos')),'41%')
  if(width===1440||width===390){
   const report=page.waitForEvent('download');await click('[download]');const file=await report
   assert.equal(file.suggestedFilename(),'Terrain-review.html')
   assert(fs.readFileSync(await file.path()).equals(fs.readFileSync(path.join(docs,'terrain.html'))))
   await click('.explain .primary');await page.waitForURL('**/terrain.html',{waitUntil:'load'})
   assert.equal(await el('.wipe').count(),2)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',width,'layout, edits, scope, handoff, tour, screenshots and comparison')
  await page.close()
 }
 }finally{await browser.close()}
}
async function run(){
 const remote=process.argv.includes('--public')
 if(!remote)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{await verify(remote?'https://moldandyeast.github.io/beanie/':'http://127.0.0.1:'+server.address().port+'/')}
 finally{if(!remote)server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
