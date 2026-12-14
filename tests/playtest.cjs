const { chromium }=require('playwright'), fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ui=root+'/Resources/Studio/',fixture=fs.readFileSync(__dirname+'/shop.html','utf8');
const ok=[],fail=[],errors=[];
function check(name,condition,details=''){(condition?ok:fail).push(name);console.log(condition?'PASS':'FAIL', name,condition?'':JSON.stringify(details).slice(0,200))}
async function test(){
 const b=await chromium.launch({channel:'chromium'});try{
 const ctx=await b.newContext({viewport:{width:1420,height:875}}),shell=await ctx.newPage(),site=await ctx.newPage();
 for(let p of [site,shell]){p.setDefaultTimeout(2000);p.on('pageerror',e=>errors.push(String(e)))}
 await site.setViewportSize({width:980,height:686});
 let route='https://shop.test/gear', store, downloads={},messages=[],q=Promise.resolve()
 const S=expr=>shell.evaluate(expr),P=expr=>site.evaluate(expr),wait=async(ms=85)=>{await new Promise(r=>setTimeout(r,ms));await q};
 const receive=msg=>shell.evaluate(m=>receive(m),msg);
 const boot={kind:'workspace',server:'/Applications/Beanie.app/Contents/MacOS/beanie-mcp',data:{projects:[{name:'Trail store',author:'Pat',task:process.argv.includes('--jobs')?'':'Find a shell',home:route,ops:[],id:'a',shots:{}}]}}
 await shell.exposeFunction('bridge',o=>{q=q.then(async()=>{
  if(o.kind==='boot')return receive(boot);
  if(o.kind==='edit')return site.evaluate(c=>globalThis.beanieCommand?.(c),o.data);
  if(o.kind==='save'){store=o.data;return receive({kind:'saved',revision:o.revision})}
  if(o.kind==='export')downloads[o.name]=o.content;
  if(o.kind==='publish')messages.push(o);
  if(o.kind==='step')return receive({kind:'step',id:o.id,image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M/wHwAF/gL+X2NDWQAAAABJRU5ErkJggg=='})
 }).catch(e=>errors.push('shell '+e))})
 await site.exposeFunction('bridge',o=>{if(o.kind==='ready')return;if(o.kind==='route')route='https://shop.test/gear#wh-state-0123456789abcdef';q=q.then(async()=>receive({kind:'editor',page:route,data:o})).catch(e=>errors.push('site '+e))})
 for(const [p,n] of [[site,'editor'],[shell,'studio']])await p.addInitScript(n=>{window.webkit={messageHandlers:{[n]:{postMessage:o=>{window.bridge(o)}}}}},n)
 await site.route('**/*',r=>r.fulfill({body:fixture,contentType:'text/html'}));await site.goto(route)
 await site.addScriptTag({path:ui+'rules.js'});await site.addScriptTag({path:ui+'editor.js'});await shell.goto('file://'+ui+'index.html');await wait(180)
 await receive({kind:'loaded',page:route});await wait()
 const act=async k=>{await S('dispatch('+JSON.stringify(k)+')');await wait()}
 const set=async values=>{await shell.evaluate(values=>edit('set',{values,source:'preset'}),values);await wait()}
 const pick=async css=>{await site.locator(css).first().click({force:true});await wait()}
 const ops=()=>S('s.ops')
 if(process.argv.includes('--site')){
  await require('./site.cjs')({act,S,P,set,pick,ops,wait,site,shell,check,receive,downloads})
  check('No script or bridge errors',!errors.length,errors)
  return
 }
 if(process.argv.includes('--iterate')){
  await require('./iterate.cjs')({act,S,P,set,pick,ops,wait,site,shell,check,receive,downloads})
  check('No script or bridge errors',!errors.length,errors)
  return
 }
 if(process.argv.includes('--jobs')){
  await require('./jobs.cjs')({act,S,P,set,pick,ops,wait,site,shell,check,receive,downloads})
  check('No script or bridge errors',!errors.length,errors)
  return
 }
 if(process.argv.includes('--stories')){
  await require('./stories.cjs')({act,S,P,set,pick,ops,wait,site,shell,check})
  check('No script or bridge errors',!errors.length,errors)
  return
 }
 const clickBar=async selector=>{await shell.locator(selector).click();await wait()}
 await clickBar('.viewToggle')
 await clickBar('#viewMenu [data-a=phone]')
 await clickBar('#viewMenu [data-theme=dark]')
 await clickBar('#viewMenu [data-a=before]')
 check('View persists for related adjustments',await S("s.theme==='dark'&&s.viewport===390&&s.version==='before'&&$('.viewStatus').textContent.includes('Before')&&!$('#viewMenu').hidden"))
 await clickBar('#viewMenu [data-a=after]')
 await clickBar('#viewMenu [data-a=fit]')
 await clickBar('#viewMenu [data-theme=system]')
 await shell.keyboard.press('Escape')
 check('Escape closes View and restores focus',await S("$('#viewMenu').hidden&&document.activeElement===$('.viewToggle')&&$('.viewStatus').hidden"))
 await shell.keyboard.press('ArrowDown');await shell.keyboard.press('ArrowRight')
 check('Keyboard reaches desktop viewport',await S("document.activeElement.dataset.a==='desktop'"))
 await clickBar('#viewMenu [data-a=system]')
 check('System opens and dismisses View',await S("s.panel==='system'&&$('#viewMenu').hidden&&!!$('.systemRow')"))
 await clickBar('.primaryModes [data-a=design]');await pick('.alpine .buy');await act('system')
 await clickBar('[data-a=libraryLayer]')
 check('Filter to patterns matching selected button',await S("systemUI.layer&&$$('.systemRow').length>0&&$$('.systemRow').every(r=>s.selection.systemIds.includes(r.dataset.entry))"))
 await clickBar('[data-a=libraryLayer]');await act('browse')
 const color=()=>P('[...document.querySelectorAll(".buy")].map(e=>[e.closest("article").querySelector("h2").textContent,e.style.color])')
 await act('design');await pick('.alpine .buy');await set({color:'#1122ff'})
 check("Live style applied",(await color())[0][1]!==''&& (await ops()).length===1,await color())
 await act('undo');check('Undo restores original',(await color())[0][1]==='');await act('redo')
 check('Redo replays proposal',(await color())[0][1]!=='')
 await P('replaceList(true)');await wait(220);
 const colors=await color();check('Reordered identical buttons keep the correct product',!colors[0][1]&&!!colors[1][1],colors)
 await P('document.querySelector(".alpine").remove()');await wait(180)
 check('Removed target stays detached without transferring the edit',!(await color())[0][1]&&(await S('detached.length'))===1,[await color(),await S('detached')])
 await P('replaceList(false)');await wait(210);check('Returning target is recognized',!!(await color())[0][1]&&!(await S('detached.length')),await color())
 await act('comment');await pick('h1');await S("document.querySelector('#note').value='Make it clear';document.querySelector('dialog form').requestSubmit()");await wait()
 check('Separate anchored comment',(await ops()).at(-1).note==='Make it clear')
 await act('design');await pick('h1');await set({text:'Rain gear'});await act('before')
 check('Original text while comparing',await P("document.querySelector('h1').innerText==='Outerwear'"))
 await act('after');check('Proposed text visible',await P("document.querySelector('h1').innerText==='Rain gear'"))
 await P('history.pushState({}, "", "?category=other#/different")');await wait(490)
 check('Query and hash navigation detected',await P("document.querySelector('h1').innerText==='Outerwear'"))
 await S("project.flow=[{id:'one',label:'Start',url:s.page,pins:[],image:'data:image/png;base64,TWVkaWE='}];project.ops[0].audio='data:audio/wav;base64,dGVzdA==';dispatch('json')");await wait()
 let model=JSON.parse(downloads['beanie.json']);check('Standalone JSON contains image and audio bytes',JSON.stringify(model).includes('TWVkaWE=')&&JSON.stringify(model).includes('dGVzdA=='))
 await act('browse');await site.locator('h1').hover();await S("shortcut('Quick note')");await wait()
 check('Point and comment without switching modes',await S("s.mode==='browse'&&s.overlay==='note'&&s.selection.name==='h1'"))
 await shell.locator('#note').fill('Review size on mobile')
 await S("document.querySelector('dialog form').requestSubmit()");await wait()
 check('Quick note saved at cursor',(await ops()).at(-1).note==='Review size on mobile'&&await S('s.mode==="browse"'))
 await shell.locator('#reviewQuery').pressSequentially('mobile')
 check('Search narrows findings',await shell.locator('.card').count()===1)
 await shell.locator('.card [data-a=resolve]').click();await wait()
 check('Resolve in place',(await ops()).at(-1).status==='resolved')
 await act('undo');check('Undo resolution',(await ops()).at(-1).status!=='resolved')
 await S("reviewQuery='';changes();dispatch('result');$('#resultChoice').value='Blocked';$('#ease').value='2';$('#outcomeNote').value='No size chart';$('dialog form').requestSubmit()")
 check('Task outcome in handoff',await S("handoff().result?.ease===2&&deliver().includes('No size chart')"))
 await act('design');await pick('.alpine .buy');await set({color:'#4872ff'})
 const oldId=(await ops()).at(-1).id
 await P('document.querySelector(".alpine").remove()');await wait(250)
 await S("item(current()||s.ops.at(-1))")
 await shell.locator('[data-a=reattach]').click();await wait();await pick('.horizon .buy')
 check('Moving a detached edit needs confirmation',await S("s.overlay==='confirm'")&&!(await color())[0][1])
 await S("$('dialog form').requestSubmit()");await wait()
 check('Retarget keeps the same issue and updates context',!!(await color())[0][1]&&(await ops()).at(-1).id===oldId&&(await ops()).at(-1).neighborhood.title==='Horizon')
 await act('undo');check('Undo reattachment suspends edit',!(await color())[0][1]&&await S('detached.length===1'))
 await P('replaceList(false)');await wait(200)
 await act('scan');check('Review tab and scan results agree',await S("!!$('.tab.current[data-a=scan]')&&$('#panel').innerText.includes('Small pointer target')&&$('#panel').innerText.includes('contrast')"))
 await act('design');await pick('h1')
 await shell.locator('[data-unit=width]').fill('315');await wait()
 check('Inspector numeric edit reaches canvas',await P("document.querySelector('h1').style.width==='315px'"))
 await act('before');await act('after')
 await act('design')
 await shell.locator('[data-tool=rectangle]').click();await wait()
 await site.mouse.move(400,402);await site.mouse.down();await site.mouse.move(526,468,{steps:10});await site.mouse.up();await wait()
 check('Canvas rectangle drawn',(await ops()).at(-1).layer?.w===126)
 await site.keyboard.press('ArrowRight');await wait()
 check('Layer nudged',(await ops()).at(-1).set.translate?.[1]==='1px 0px')
 await site.keyboard.press('Backspace');await wait()
 check('Delete layer',(await ops()).every(o=>!o.layer))
 await act('undo');check('Restore deleted layer',(await ops()).some(o=>o.layer))
 await act('browse');await S("recording(true)");await wait(400)
 const f0=await S('project.flow.length');await pick('.buy');await wait(860)
 check('Trusted browser click produces a flow step',await S('project.flow.length')===f0+1)
 await S("recording(false);openFlow()");await wait()
 check('Flow open',await S("s.overlay==='flow'&&$$('.flowcard').length===project.flow.length"))
 await S("close();project.connections=[{name:'Tester',session:'client'}];store()");await wait()
 check('Agent ignores raw screenshots and voice',!JSON.stringify(messages.at(-1)).includes('base64')&&messages.at(-1).audit.ops[0].hasAudio)
 await S("agentResponse({session:'client',id:s.ops[0].id,event:'re',message:'Done',status:'resolved'});agentResponse({session:'client',id:s.ops[0].id,event:'re',message:'Done',status:'resolved'})");await wait()
 check('Agent reply idempotent',await S("s.ops[0].thread.length===1&&s.ops[0].status==='resolved'"))
 await S("receive({kind:'saveError',revision});")
 check('Save failure visible without navigation failure',await S("!!$('[data-a=retrySave]')&&s.navigation==='ready'"))
 await act('retrySave')
 check('Retry acknowledged',await S("lastSaved&&!failedSave"))
 for(let width of [965,1080,1280,1440,1920]){
  await shell.setViewportSize({width,height:780});await wait()
  check('Toolbar fits at '+width,await S("[...document.querySelectorAll('header.top,.browserbar,aside,.tabrow')].every(e=>e.scrollWidth<=e.clientWidth+2&&e.getBoundingClientRect().right<=innerWidth+1)"),await S("[...document.querySelectorAll('header.top,.browserbar,aside,.tabrow')].map(e=>[e.scrollWidth,e.clientWidth])"))
 }
 await act("scan");check('Unlabelled fields flagged',await S("$('#panel').innerText.includes('form label')"))
 await shell.locator('[data-a=flagFinding]').first().click();await wait()
 check('Flag becomes editable note',await S("s.overlay==='note'&&$('#note').value.length>0&&$('#intent').value==='fix'"))
 await shell.locator('#attachScreen').check();await shell.locator('#note').press('Meta+Enter');await wait(300)
 check('Submitted note linked to its own evidence',await S("!!s.ops.at(-1).reviewPrompt && s.ops.at(-1).stepId===project.flow.at(-1).id && handoff().ops.at(-1).evidence.screen==='#step-'+project.flow.at(-1).id"))
 await S("openFlow();dispatch('fitMap');window.didFit=mapZoom!==1;editStep(project.flow.length-1)")
 check('Flow lists the linked finding',await S("window.didFit&&!!$('dialog [data-a=item]')"))
 await shell.locator('[data-a=deleteStep]').click();await wait()
 check('Remove screen requests confirmation',await S("s.overlay==='confirm'"))
 await S("$('dialog form').requestSubmit();close();dispatch('undo');dispatch('redo')");await wait()
 check('No dangling evidence after deletion and redo',await S("!s.ops.at(-1).stepId && !handoff().ops.at(-1).evidence.screen"))
 await S("s.ops[0].audio='data:audio/wav;base64,dGVzdA==';s.ops[1].audio=s.ops[0].audio")
 check('Identical audio files get distinct IDs',await S("(()=>{const d=new DOMParser().parseFromString(deliver(),'text/html');return s.ops.slice(0,2).every(o=>d.getElementById('voice-'+o.id)?.tagName==='AUDIO')})()"))
 await S("s.ops[1].note='</script><img src=x onerror=alert(1)>';s.ops[1].title='<script>no</script>'")
 check('Markup remains inert in handoff',await S("(()=>{let d=new DOMParser().parseFromString(deliver(),'text/html');return !d.querySelector('[onerror]')&&JSON.parse(d.querySelector('#beanie-manifest').textContent).ops[1].note===s.ops[1].note})()"))
 await act('browse');await P("document.querySelector('input').value='secret-content';globalThis.beanieCommand({type:'mask',enable:true})")
 check('Input fields masked during screen capture',await P("[...document.querySelectorAll('input,textarea')].every(e=>e.style.filter.includes('blur'))"))
 await P("globalThis.beanieCommand({type:'mask',enable:false})")
 check('Mask removed, form value unchanged',await P("document.querySelector('input').value==='secret-content'&&!document.querySelector('input').style.filter"))
 check('No typed value in export',await S("!deliver().includes('secret-content')"))
 await act('design')
 await P("replaceList(false)")
 await wait();await pick('.alpine .buy')
 await S("edit('set',{scope:true,values:{'border-radius':'17px'},source:'preset'})")
 await wait()
 check('Matching component style reaches both buttons',await P("[...document.querySelectorAll('.buy')].every(e=>e.style.borderRadius==='17px')"))
 await act('undo')
 check('Component undo restores both buttons',await P("[...document.querySelectorAll('.buy')].every(e=>!e.style.borderRadius)"))
 await act('design');await pick('.alpine h2')
 await site.locator('.horizon h2').click({force:true,modifiers:['Shift']});await wait()
 check('Shift add to selection',await S("s.selection.multi===2"))
 await set({'font-size':'29px'})
 check('Both selection members styled',await P("[...document.querySelectorAll('h2')].every(e=>e.style.fontSize==='29px')"))
 await act('undo')
 check('Multi-edit undone in one step',await P("[...document.querySelectorAll('h2')].every(e=>!e.style.fontSize)"))
 await act('design');await pick('.faint');await set({color:'#161616'})
 await P("document.querySelector('.faint').style.color='darkgreen'")
 await act('before')
 check('Page-owned updates survive restoration',await P("document.querySelector('.faint').style.color==='darkgreen'"))
 await act('after')
 await act('comment');await pick('h1')
 check('Clicking the pin opens its saved comment',await S("s.overlay==='note'&&$('#note').value==='Review size on mobile'"))
 if(await S("!!s.overlay"))await S("close()")
 await wait()
 await site.locator('h1').click({force:true,position:{x:18,y:15}});await wait()
 await S("voiceEvent({kind:'voice',audio:'data:audio/wav;base64,Y2xpcA=='});$('dialog form').requestSubmit()")
 await wait()
 check('Voice-only feedback survives an empty text field',await S("handoff().ops.at(-1).judgment.voiceOnly===true&&withMedia(handoff()).media['#voice-'+s.ops.at(-1).id].includes('Y2xpcA==')"))
 await act('design');await pick('h1')
 const box=await site.locator('h1').boundingBox()
 const drag=async(x,y,dx,dy)=>{await site.mouse.move(x,y);await wait(55);await site.mouse.down();await site.mouse.move(x+dx,y+dy,{steps:10});await site.mouse.up();await wait(180)}
 await drag(box.x+box.width,box.y+box.height/2,36,0);
 const resized=await site.locator('h1').boundingBox()
 check('Right resize handle changes width',Math.abs(resized.width-box.width-36)<2,[box,resized])
 await site.keyboard.down('Alt');await wait()
 await site.mouse.move(resized.x+8,resized.y+resized.height/2);await wait(140)
 await site.screenshot({path:'build/padding.png'})
 await drag(resized.x+8,resized.y+resized.height/2,14,0);await site.keyboard.up('Alt')
 check('Option spacing handle updates padding',await P("document.querySelector('h1').style.paddingLeft==='14px'"),await P("document.querySelector('h1').getAttribute('style')"))
 await site.mouse.click(455,437);await wait()
 check('Select a drawn rectangle by clicking it',await S("s.selection?.canvas&&s.selection?.name==='rectangle'"),await S("s.selection?.name"))
 await act('design');await shell.locator('[data-tool=ellipse]').click();await wait()
 await P("document.querySelector('main').dispatchEvent(new PointerEvent('pointerdown',{clientX:21,clientY:120,bubbles:true}));window.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true}))");await wait()
 check('Cancelled drawing returns to selection',await S("s.tool==='select'"))
 await P("document.querySelector('main').insertAdjacentHTML('afterend','<section>'+Array.from({length:2000},(_,i)=>'<p>Row '+i+'</p>').join('')+'</section>')")
 await act('scan');await wait(320)
 check('Large page scan bounded at 1,500 nodes',await S("$('#panel').innerText.includes('1500 elements')"))
 await act('changes')
 await S("let baseline=s.ops[0];act('SEED',{ops:Array.from({length:240},(_,n)=>({...baseline,id:uid(),title:'Review '+n,note:'Finding '+n,thread:[]}))});side()")
 await shell.locator('#reviewQuery').fill('finding 219');await wait()
 check('Filter a queue of 240 findings',await S("$$('.card').length===1&&$('.card').innerText.includes('Finding 219')"))
 // EXTENSIONS
 check('No script or bridge errors',!errors.length,errors)
 }finally{await b.close()}
}
test().catch(e=>{console.error(String(e).slice(0,600),errors.slice(0,3));process.exitCode=1}).finally(()=>{console.log(ok.length,'passed,',fail.length,'failed');if(fail.length)process.exitCode=1})
