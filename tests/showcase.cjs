const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const { chromium, webkit } = require('playwright')
const docs = path.resolve(__dirname, '../docs')
const types = {'.png':'image/png','.woff2':'font/woff2','.js':'text/javascript','.css':'text/css','.html':'text/html','.jpg':'image/jpeg','.svg':'image/svg+xml'}
const server = http.createServer((req,res)=>{
 const file = path.resolve(docs,'.'+(req.url==='/'?'/index.html':req.url))
 if(!file.startsWith(docs+'/') || !types[path.extname(file)] || !fs.existsSync(file)){
  res.writeHead(404);res.end();return
 }
 res.setHeader('Content-Type',types[path.extname(file)])
 fs.createReadStream(file).pipe(res)
})
async function verify(url,kind){
 const browser=await kind.launch(kind===chromium?{channel:'chromium'}:{})
 try{
 for(const width of [1360,390,320,820,1100]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('response',res=>{if(res.status()>=400)errors.push([res.status(),res.url()])})
  page.setDefaultTimeout(18000)
  const el=q=>page.locator(q),click=q=>el(q).first().click()
  const fits=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow at '+width)
  await page.goto(url,{waitUntil:'load'})
  await page.waitForSelector('canvas[data-renderer]')
  await fits()
  const canvas=el('canvas'),renderer=await canvas.getAttribute('data-renderer')
  assert.equal(await el('canvas').count(),1)
  await canvas.scrollIntoViewIfNeeded()
  if(process.env.SCREENSHOTS)await page.screenshot({path:'build/home-'+kind.name()+'-'+width+'.png'})
  async function key(name){
   await canvas.focus()
   for(let i=0;i<42;i++){
    await page.keyboard.press('Tab')
    if((await canvas.getAttribute('aria-label'))==='Beanie demo · '+name){
     await page.keyboard.press('Enter');return
    }
    if(!await canvas.evaluate(e=>document.activeElement===e))await canvas.focus()
   }
   throw Error('Could not reach '+name)
  }
  if(width===1360||width===390){
   const bounds=await canvas.boundingBox()
   const tap=(x,y)=>canvas.click({position:{x:x*bounds.width,y:y*bounds.height}})
   if(width===1360)await tap(.92,.413)
   else await key('Try fix')
   await key('Color 6')
   await key('Browse')
   await key('button')
   await key('Design')
   await key('Shared')
   await key('Color 2')
   await key('Comment')
   await key('Add comment')
   await page.keyboard.type('Verify <label> on mobile.')
   await page.keyboard.press('Enter')
   await key('Add comment')
   await page.keyboard.type('One more note.')
   await page.keyboard.press('Enter')
   await key('Next note')
   await key('Previous note')
   await key('System')
   await key('Serif')
   await key('Playtest')
   await key('Record')
   await key('Mark')
   await key('button')
   await key('Record')
   await key('Share')
   if(process.env.SCREENSHOTS)await canvas.screenshot({path:'build/compare-'+kind.name()+'-'+width+'.png'})
   await key('Before')
   await key('Split')
   await key('After')
   await key('Next change')
   await key('Previous change')
   const waiting=page.waitForEvent('download')
   await key('Save JSON')
   const data=JSON.parse(fs.readFileSync(await (await waiting).path(),'utf8'))
   assert.equal(data.edits[0].set.text,'Shop trail gear')
   assert.equal(data.edits[0].set.backgroundColor,'#CAFF75')
   assert.deepEqual(data.edits[0].feedbackIds,[data.feedback[0].id])
   assert.deepEqual(data.edits[1].feedbackIds,data.feedback.slice(1).map(n=>n.id))
   assert.deepEqual(Object.keys(data.edits[2].set),['family'])
   assert.equal(data.edits[1].set.backgroundColor,'#245BFF')
   assert.equal(data.edits[2].set.family,'Serif')
   assert.equal(data.feedback.at(-2).note,'Verify <label> on mobile.')
   assert.deepEqual(data.events.map(e=>e.action),['Start','Stuck','Visit','Finish'])
   const review=page.waitForEvent('download')
   await key('Save HTML')
   const file=fs.readFileSync(await (await review).path(),'utf8')
   assert(file.includes('Verify &lt;label&gt; on mobile.'))
   assert.equal(file.match(/data:image\/jpeg/g).length,4)
   assert.equal(data.feedback.at(-1).note,'One more note.')
   await key('Continue editing')
   await key('Reset')
   await key('Undo')
   await key('Tour')
   for(let j=0;j<5;j++)await key('Next')
   await key('Continue editing')
   await key('Inspect')
   await key('Color 1')
   await key('Exit tour')
   await key('Share')
   const again=page.waitForEvent('download')
   await key('Save JSON')
   assert.deepEqual(JSON.parse(fs.readFileSync(await (await again).path(),'utf8')),data)
   await key('Continue editing')
   await click('#open')
   await page.waitForSelector('body.expanded')
   await page.keyboard.press('Escape')
   assert(!await page.locator('body').evaluate(n=>n.classList.contains('expanded')))
  }
  for(const id of ['install','playtest','feedback','design','system','agents','review','overview']){
   if(await el('#menu').isVisible())await click('#menu')
   await click('nav a[href="#'+id+'"]')
   await el('#'+id).waitFor({state:'visible'})
   await fits()
   if(process.env.SCREENSHOTS&&width===1360&&kind===chromium)await page.screenshot({path:'build/guide-'+id+'.png',fullPage:true})
   if(id==='agents'){
    const shots=el('.regionPair img')
    assert.equal(await shots.count(),2)
    assert(await shots.evaluateAll(async images=>{
     await Promise.all(images.map(i=>i.decode()))
     return images.every(i=>i.naturalWidth>100&&i.naturalHeight>30)
    }))
   }
   if(id==='review'){
    await el('.wipe input').focus();await page.keyboard.press('ArrowRight')
    assert.equal(await el('.wipe').evaluate(e=>e.style.getPropertyValue('--split')),'45%')
    if(width===1360){
     const download=page.waitForEvent('download')
     await click('[download]')
     assert(fs.readFileSync(await (await download).path()).equals(fs.readFileSync(path.join(docs,'terrain.html'))))
    }
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS',kind.name(),renderer,width)
  await page.close()
 }
 }finally{await browser.close()}
}
async function run(){
 const remote=process.argv.includes('--public')
 if(!remote)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{for(const kind of [chromium,webkit])await verify(remote?'https://moldandyeast.github.io/beanie/':'http://127.0.0.1:'+server.address().port+'/',kind)}
 finally{if(!remote)server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
