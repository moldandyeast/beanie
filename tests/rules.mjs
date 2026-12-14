import { $, rules, parse, stringify } from '../beanie.mjs'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const { chromium, webkit } = createRequire(import.meta.url)('playwright')
const base = $('.product').find('.buy').first()
const proposal = base.css({borderRadius:8,padding:'6px 15px',fontWeight:600})
  .addClass('primary').removeClass('old').attr('aria-label','Open shop').text('Shop "new"\narrivals')
assert.deepEqual(parse(stringify([proposal])),rules(proposal))
assert.equal(proposal.set['padding-left'],'15px')
assert.equal(proposal.set['font-weight'],'600')
assert.deepEqual(base.set,{})
assert.equal(parse("$('.item').eq(1).hide()")[0].set.display,'none')
for(const src of ["alert('no')", "$('a').attr('onclick','bad')", "$('a').html('hi')",
 "$('a').css({color:foo()})","$('a').css('color','url(x)')", "$('a').eq(-1).show()",
 "$('a').constructor('x')", "$('a').css({display:'block'}); location.reload()",
 "$('a').text('x').apply()", '{"selector":".shop","set":{"__proto__":"bad"}}']){
 assert.throws(()=>parse(src),undefined,src)
}
console.log('PASS serialization, immutable chains, spacing, restricted syntax')
for(const kind of [chromium,webkit]){
 const browser=await kind.launch(kind===chromium?{channel:'chromium'}:{})
 try {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.setContent('<main class="product"><button class="buy old" style="border-radius:3px!important">Go<svg></svg></button><button class="buy">Again</button><input value="private"></main>')
  await page.addScriptTag({path:'Resources/Studio/rules.js'})
  const result=await page.evaluate(input=>{
   const {$}=Beanie
   const first=document.querySelector('button'),svg=first.querySelector('svg')
   const patch=Beanie.apply(input)
   const check=[patch.counts,first.getAttribute('aria-label'),first.className,first.textContent,first.style.borderRadius,first.lastChild===svg,first.nextSibling.textContent]
   first.style.setProperty('padding-left','22px')
   patch.restore();patch.restore()
   const restore=[first.getAttribute('aria-label'),first.className,first.style.borderRadius,first.style.getPropertyPriority('border-radius'),first.style.paddingLeft,first.textContent]
   let rolledBack=false
   try{Beanie.apply([$('.buy').hide(),$('svg').text('no text nodes')])}catch{rolledBack=!first.style.display}
   return {check,restore,rolledBack,excluded:$('input').hide().apply().counts}
  },rules(proposal))
  assert.deepEqual(result.check,[[1],'Open shop','buy primary','Shop "new"\narrivals','8px',true,'Again'])
  assert.deepEqual(result.restore,[null,'buy old','3px','important','22px','Go'])
  assert.deepEqual(result.excluded,[0]);assert(result.rolledBack)
  await page.evaluate(()=>{window.webkit={messageHandlers:{editor:{postMessage(){}}}}})
  await page.addScriptTag({path:'Resources/Studio/editor.js'})
  await page.evaluate(()=>{
   beanieCommand({type:'sync',after:true,mode:'browse',show:false,indices:{},ops:[],patches:[{engine:'selector',selector:'.buy',set:{'border-radius':'7px','attr:title':'Try'}}]})
   const more=document.createElement('button');more.className='buy';document.querySelector('main').append(more)
  })
  await page.waitForFunction(()=>document.querySelectorAll('button[title="Try"]').length===3,null,{timeout:3000})
  assert.equal(await page.evaluate(()=>document.querySelector('button:last-child').style.borderRadius),'7px')
  await page.evaluate(()=>beanieCommand({type:'systemPatch',patches:[]}))
  assert.equal(await page.locator('button[title]').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS',kind.name(),'apply, restore, rollback, nested SVG, fresh nodes and form exclusion')
 }finally{await browser.close()}
}
