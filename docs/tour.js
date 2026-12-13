'use strict'
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)]
const icon=k=>'<svg aria-hidden="true"><use href="images/tools.svg#'+k+'"></use></svg>'
all('[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon))
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const animate=n=>{if(!reduced.matches)n.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'})}
const press=(node,on)=>node.setAttribute('aria-pressed',String(on))
function swatches(group,colors,onChange){
 for(const [name,value] of colors){
  const b=document.createElement('button')
  b.type='button'; b.className='dot'; b.title=name; b.setAttribute('aria-label',name)
  b.style.background=value; b.dataset.value=value
  b.onclick=()=>{onChange(value); [...group.children].forEach(el=>press(el,el===b))}
  group.append(b)
 }
}
const word=$('#word'),palette=$('#palette')
function togglePalette(open){palette.hidden=!open;word.setAttribute('aria-expanded',String(open))}
word.onclick=()=>togglePalette(palette.hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#word,#palette'))togglePalette(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!palette.hidden){togglePalette(false);word.focus()}})
swatches(palette,[['Blue','#245bff'],['Grape','#884de2'],['Green','#008567'],['Orange','#d84e12'],['Pink','#cb317e']],color=>{
 word.style.color=color;word.style.setProperty('--blue',color);togglePalette(false);word.focus()
})
press(palette.firstChild,true)
const urls=['beanie://terrain','beanie://terrain/collection']
const defaults=['Shop the drop','Back to home']
const feedback=['“Shop the drop” is vague. What’s behind this link?','Does this link take me back to the homepage?']
const fixes=['Shop trail gear','Back to Terrain']
const fills=[['White','#FFFFFF'],['Ink','#161719'],['Blue','#245BFF'],['Lavender','#B7AAFF'],['Orange','#FF794B'],['Butter','#FFDC66'],['Lime','#CAFF75']]
const ink=color=>['#161719','#245BFF'].includes(color)?'#FFFFFF':'#12130E'
const initial=()=>({page:0,mode:'design',before:false,text:[...defaults],notes:['',''],shared:true,styles:[{fill:'#FFFFFF',radius:32},{fill:'#FFFFFF',radius:32}],path:[urls[0]]})
let state=initial()
const panel=$('.workspace'),button=$('#shop'),input=$('#copy'),note=$('#note')
function render(){
 const {page,mode,before,styles,text,shared,notes}=state
 const style=styles[page]
 panel.dataset.page=page;panel.dataset.mode=mode;panel.dataset.before=before
 for(const b of all('[data-mode]'))press(b,b.dataset.mode===mode)
 for(const id of ['design','browse','comment','review'])$('#'+id).hidden=mode!==id
 $('#finding').hidden=mode==='review';$('.compare').hidden=mode==='review';$('#panelTitle').textContent={design:'Inspector',browse:'Page trail',review:'Handoff',comment:'Button feedback'}[mode]
 $('.addr span').textContent=urls[page]
 $('#goBack').disabled=!page;$('#goForward').disabled=!!page
 $('.gear').hidden=!page
 $('#trailHeading').innerHTML=page?'Trail gear.':'Beyond<br>the trail.'
 $('#label').textContent=before?defaults[page]:text[page]||defaults[page]
 button.style.backgroundColor=before?'#FFFFFF':style.fill
 button.style.color=ink(before?'#FFFFFF':style.fill)
 button.style.borderRadius=(before?32:style.radius)+'px'
 button.title=mode==='browse'?'Follow the link':mode==='design'?'Edit this button':'Leave a comment on the button'
 $('#quote').textContent=notes[page]||feedback[page]
 $('#finding b').textContent=notes[page]?'You':'Maya'
 $('#finding img').hidden=!!notes[page]
 $('#finding small').textContent=notes[page]?'Demo note':page?'Feedback #2':'Feedback #1'
 if(document.activeElement!==input)input.value=text[page]
 all('#swatches button').forEach(b=>press(b,b.dataset.value===style.fill))
 $('#hex').textContent=style.fill
 $('output').textContent=style.radius+' px'
 $('#radius').value=style.radius
 $('#shared').checked=shared
 press($('.compare'),before)
 $('.compare span').textContent=before?'Show edits':'Before'
 $('#suggest').innerHTML=(text[page]===fixes[page]?'Undo fix '+icon('Undo2'):'Try fix '+icon('Wand2'))
 $('#visit').innerHTML=(page?'Back to home':'Visit collection')+' '+icon('ArrowRight')
 $('#pageName').textContent=page?'Terrain collection':'Terrain home'
 $('#instruction').textContent=page?'Compare the return button with the shop button. Its label is specific to this page.':'Click the shop button to follow the link. Look for your styling on the return button.'
 const packet=handoff()
 $('#count').textContent=packet.edits.length?packet.edits.length+' edited '+(packet.edits.length===1?'button':'buttons'):packet.feedback.length+(packet.feedback.length===1?' comment':' comments')
 $('#hint').textContent=before?'Viewing the original. Choose Show edits to go back.':mode==='browse'?'Click the button on the photo or the return link.':mode==='comment'?'Your note stays in this tab until you reset or reload.':packet.edits.length?'Switch to Browse to follow the link, or Share to inspect your edits.':'Try the suggested fix or pick a button color.'
}
function selectMode(mode){state.mode=mode;state.before=false;render();if(mode==='comment'){note.value=state.notes[state.page];note.focus()}}
function navigate(){
 state.page=1-state.page;state.path.push(urls[state.page]);state.mode='browse';state.before=false
 render();animate($('.terrain'))
}
function styleChange(key,value){
 state.before=false
 state.styles.forEach((v,i)=>{if(state.shared||i===state.page)v[key]=value})
 render()
}
function handoff(){
 const edits=[],feedbackList=[]
 urls.forEach((url,i)=>{
  const {fill,radius}=state.styles[i],set={}
  if(state.text[i]&&state.text[i]!==defaults[i])set.text=state.text[i]
  if(fill!=='#FFFFFF'){set.backgroundColor=fill;set.color=ink(fill)}
  if(radius!==32)set.borderRadius=radius+'px'
  if(Object.keys(set).length)edits.push({url,selector:'.shop',original:{text:defaults[i],backgroundColor:'#FFFFFF',color:'#12130E',borderRadius:'32px'},set})
  if(i===0||state.path.includes(url))feedbackList.push({url,selector:'.shop',author:'Maya',note:feedback[i]})
  if(state.notes[i])feedbackList.push({url,selector:'.shop',author:'You',note:state.notes[i]})
 })
 return {format:'beanie.web-demo',site:urls[0],path:state.path,feedback:feedbackList,sharedAppearance:state.shared,edits}
}
swatches($('#swatches'),fills,color=>styleChange('fill',color))
all('[data-mode]').forEach(b=>b.onclick=()=>selectMode(b.dataset.mode))
$('#visit').onclick=$('#goBack').onclick=$('#goForward').onclick=$('#location').onclick=navigate
$('#pin').onclick=()=>selectMode('comment')
button.onclick=()=>{
 if(state.mode==='browse')navigate()
 else if(state.mode==='comment')selectMode('comment')
 else{input.focus();input.select()}
}
$('#suggest').onclick=()=>{
 const i=state.page
 state.text[i]=state.text[i]===fixes[i]?defaults[i]:fixes[i]
 state.before=false;render();animate(button)
}
input.oninput=()=>{state.text[state.page]=input.value;state.before=false;render()}
input.onblur=()=>{if(!input.value.trim()){input.value=state.text[state.page]=defaults[state.page];render()}}
$('#radius').oninput=e=>styleChange('radius',Number(e.target.value))
$('#shared').onchange=e=>{
 state.shared=e.target.checked;state.before=false
 if(state.shared)state.styles[1-state.page]={...state.styles[state.page]}
 render()
}
$('.compare').onclick=()=>{state.before=!state.before;render()}
$('#save').onclick=()=>{
 if(!note.value.trim()){note.setCustomValidity('Write a note first.');note.reportValidity();return}
 state.notes[state.page]=note.value.trim();selectMode('design');animate($('#finding'))
}
note.oninput=()=>note.setCustomValidity('')
$('#reset').onclick=()=>{state=initial();note.value='';note.setCustomValidity('');render();animate(panel)}
// The walkthrough temporarily borrows the sandbox. Interaction hands control
// back to the visitor, and Exit restores their work from before the tour.
const tourSteps=[
 ['A tester pauses. Does “Shop the drop” take them to trail gear?',()=>{}],
 ['Pin the question to the button so the next person knows where to look.',()=>{state.mode='comment';note.value='I’m looking for trail gear. Does this link take me there?'}],
 ['Try a more specific label directly on the page.',()=>{state.notes[0]=note.value;state.mode='design';state.text[0]=fixes[0]}],
 ['Give both buttons the same fill and corners. Keep the text local.',()=>{state.styles=[0,1].map(()=>({fill:'#CAFF75',radius:8}))}],
 ['Follow the link. The return button inherits the style and keeps its label.',()=>{state.page=1;state.path.push(urls[1]);state.mode='browse'}],
 ['Switch to Before to check the original button.',()=>{state.before=true}],
 ['Share the feedback and exact edits. Open the handoff to see the data.',()=>{state.before=false;state.mode='review'}]
]
const tour={status:'idle',step:0,timer:null,original:null}
function controls(){
 const running=tour.status==='playing',done=tour.status==='done',idle=tour.status==='idle'
 $('#demo').classList.toggle('playing',!idle)
 $('#tourTools').hidden=idle;$('#skip').hidden=done
 $('#progress').textContent=(tour.step+1)+' / '+tourSteps.length
 const name=running?'Pause':done?'Replay':idle?'Play tour':'Resume'
 $('#tour').innerHTML=icon(running?'Pause':done?'RotateCw':'Play')+name
 $('#tour').setAttribute('aria-label',name+' walkthrough')
}
function stopTour(restore){
 if(tour.status==='idle')return
 clearTimeout(tour.timer)
 if(restore){state=tour.original.state;note.value=tour.original.note}
 else if(state.mode==='review')state.mode='browse'
 tour.original=null;tour.status='idle';render();controls()
}
function runStep(step){
 clearTimeout(tour.timer)
 tour.step=step
 const [caption,action]=tourSteps[step]
 action();render()
 if(step===tourSteps.length-1)tour.status='done'
 else if(tour.status==='playing')tour.timer=setTimeout(()=>runStep(step+1),3650)
 controls();$('#hint').textContent=caption
 animate($('#hint'))
 if(step===2||step===3)animate(button)
 if(step===4)animate($('.terrain'))
}
function playTour(){
 if(tour.status==='idle')tour.original={state:structuredClone(state),note:note.value}
 state=initial();tour.status='playing';runStep(0)
 $('#demo').scrollIntoView({block:'center'})
 $('#tour').focus({preventScroll:true})
}
$('#start').onclick=playTour
$('#tour').onclick=()=>{
 if(tour.status==='playing'){clearTimeout(tour.timer);tour.status='paused';controls()}
 else if(tour.status==='paused'){tour.status='playing';controls();tour.timer=setTimeout(()=>runStep(tour.step+1),3650)}
 else playTour()
}
$('#skip').onclick=()=>{if(tour.step<tourSteps.length-1)runStep(tour.step+1)}
$('#stop').onclick=()=>stopTour(true)
function takeOver(e){
 if(tour.status==='idle'||!e.target.closest('.browser'))return
 if(e.target.closest('[data-share]')){clearTimeout(tour.timer);if(tour.status==='playing'){tour.status='paused';controls()}return}
 if(e.target.closest('button,input,textarea,label'))stopTour(false)
}
document.addEventListener('pointerdown',takeOver,true)
document.addEventListener('click',takeOver,true)
document.addEventListener('focusin',takeOver,true)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tour.status==='playing')$('#tour').click()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog[open]'))stopTour(true)})
function makeBrief(data){
 return ['Terrain · Button review','Check .shop on the pages below. Preserve unrelated styles.',...data.feedback.map(n=>n.url+' · '+n.author+'\n'+n.note),'',...data.edits.map(e=>e.url+'\n'+Object.entries(e.set).map(([k,v])=>k+'   '+e.original[k]+' → '+v).join('\n')),data.edits.length?(data.sharedAppearance?'Share appearance across both buttons. Keep labels local.':'Apply changes per page.'):'No button edits yet.'].join('\n\n')
}
all('[data-get]').forEach(b=>b.onclick=()=>$('#get').showModal())
all('[data-share]').forEach(b=>b.onclick=()=>{
 $('#brief').textContent=makeBrief(handoff());$('#share').showModal()
})
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d&&!(e.clientX>=d.offsetLeft&&e.clientX<=d.offsetLeft+d.offsetWidth&&e.clientY>=d.offsetTop&&e.clientY<=d.offsetTop+d.offsetHeight))d.close()}
})
$('#copyBrief').onclick=async()=>{
 const b=$('#copyBrief')
 try{await navigator.clipboard.writeText($('#brief').textContent);b.textContent='Copied'}
 catch{const range=document.createRange();range.selectNodeContents($('#brief'));getSelection().removeAllRanges();getSelection().addRange(range);b.textContent='Press ⌘C or Ctrl+C'}
 setTimeout(()=>b.innerHTML=icon('Copy')+'Copy brief',2000)
}
$('#saveJson').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(handoff(),null,2)],{type:'application/json'}))
 link.download='beanie-demo.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
all('[data-screen]').forEach(b=>b.onclick=()=>{
 all('[data-screen]').forEach(el=>press(el,el===b))
 $('#full').href=$('#shot').src='images/'+b.dataset.screen+'.jpg'
 $('#shot').alt='Beanie desktop · '+b.querySelector('b').textContent
 animate($('#shot'))
})
const range=$('.wipe input')
range.oninput=()=>range.parentNode.style.setProperty('--pos',range.value+'%')
all('[data-view]').forEach(b=>b.onclick=()=>{
 all('[data-view]').forEach(el=>press(el,el===b))
 $('.wipe').hidden=b.dataset.view!=='visual';$('#sample').hidden=!$('.wipe').hidden
})
render()
$('#sample').textContent=JSON.stringify({"site":"beanie://terrain","kind":"component","selector":"div[role=\"button\"].shop","original":{"background-color":"rgb(255, 255, 255)","color":"rgb(18, 19, 14)","border-radius":"60px"},"set":{"background-color":"#242318","color":"#fff4de","border-radius":"8px"}},null,2)
