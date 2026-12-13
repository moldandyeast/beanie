'use strict';
let flowTimer,flowPending=null,mapDrag=null,mapZoom=1;
function flowControls(){
 const marker=liveTest()?button('playtest','CircleDot',s.recording?'Recording':'Testing','barAction live','Return to the current playtest'):s.recording?button('record','Square','Stop','barAction live','Stop recording screens'):'';
 return '<div class="row flowbar" '+(marker?'':'hidden')+'>'+marker+'</div>'
}
function flowButtons(){
 if($('.flowbar')){$('.flowbar').outerHTML=flowControls();refreshView()}
}
function recording(on){
 act('RECORD',{on});edit('flow',{on});flowButtons();
 if(on){transition('browse');queueStep('Start',null,100)}
 else{clearTimeout(flowTimer);if(s.panel==='changes')changes();toast('Recording stopped. Open Flow to arrange your screens.')}
}
function queueStep(label,selector,delay=680){
 clearTimeout(flowTimer);
 const context={label,selector:selector||'',project:project.id};
 flowPending=context;
 flowTimer=setTimeout(()=>{if(s.recording&&project.id===context.project&&s.navigation==='ready')takeStep(context)},delay)
}
let waitingStep=null;
function takeStep(context){
 if(waitingStep||s.capture||s.navigation!=='ready'){toast(context.issue?'Feedback saved without a screen. Wait for the active capture to finish.':'Wait for the page to finish loading.');return}
 waitingStep={...context,runId:liveTest()?.id,id:uid(),url:s.page,index:(project.flow?.length||0)+1,theme:s.theme,viewport:context.viewport||{width:s.viewport||Math.round($('#slot').getBoundingClientRect().width)},origin:context.origin||(s.recording?'recorded':'manual'),at:new Date().toISOString()};
 flowPending=null;post('step',{id:waitingStep.id})
}
function stepReady(m){
 const a=waitingStep;if(!a||m.id!==a.id)return;waitingStep=null;
 if(a.project!==project.id||a.url!==s.page||!m.image){if(a.issue)toast('Feedback saved without a screen. The page changed during capture.');return}
 if(a.issue){
  if(!byId(a.issue))return;
  act('LINK',{id:a.issue,update:o=>({...o,stepId:a.id})});delete a.issue;sync()
 }
 if(!project.flow)project.flow=[];
 const n=project.flow.length;
 const run=project.playtests?.find(r=>r.id===a.runId);
 if(run)addEvent(run,'screen',{screen:a.id,url:a.url,at:a.at});
 project.flow.push({...a,image:m.image,x:52+(n%3)*410,y:48+Math.floor(n/3)*356,pins:[]});store();flowButtons();if(s.overlay==='flow')openFlow();if(s.panel==='changes')changes();
 if(!s.recording)toast('Step added to Flow')
}
const flowLines=steps=>'<svg class="connectors" width="100%" height="100%">'+steps.slice(1).map((next,i)=>{
 const prev=steps[i],across=Math.abs(prev.y-next.y)<240,dir=prev.x<next.x?1:-1;
 const x=prev.x+170+(across?170*dir:0),y=prev.y+(across?138:260),z=next.x+170-(across?170*dir:0),h=next.y+(across?138:0);
 return '<path d="M'+x+' '+y+' C '+(across?(x+z)/2:x)+' '+(across?y:(y+h)/2)+' '+(across?(x+z)/2:z)+' '+(across?h:(y+h)/2)+' '+z+' '+h+'" stroke="#748edb" stroke-width="2" fill="none"/>'
}).join('')+'</svg>';
function visibleOnFlow(o){
 const r=flowRun();return !r||r.events.some(e=>e.issue===o.id)
}
function linkedPins(a,whole=false){
 const pins=[];
 for(const o of s.ops.filter(o=>o.stepId===a.id&&(whole||visibleOnFlow(o)))){
  if(a.origin!=='feedback'||!o.point)continue;
  const r=o.anchor[3],v=o.viewport;
  const x=(r.x+r.w*o.point.x-v.scrollX)/v.width,y=(r.y+r.h*o.point.y-v.scrollY)/v.height;
  if(x>=0&&x<=1&&y>=0&&y<=1)pins.push('<i style="left:'+100*x+'%;top:'+100*y+'%;background:#15171c" title="'+esc(o.title)+'">#'+index(o.id)+'</i>')
 }
 return pins.join('')
}
function flowCard(a,i,n){
 return `<article class="flowcard" data-index="${i}" style="left:${a.x}px;top:${a.y}px">
 <div class="row gripbar"><span class="num">${n+1}</span><b class="clip">${esc(a.label)}</b><span class="grow"></span>${button('editStep','Pencil','','ib','Edit step')}</div>
 <div class="shotbox"><div class="stepimage"><img draggable="false" src="${a.image}">${linkedPins(a)}${(a.pins||[]).map((p,j)=>`<i style="left:${100*p.x}%;top:${100*p.y}%" title="${esc(p.text)}">${j+1}</i>`).join('')}</div></div>
 <div class="line"><small class="clip">${esc(shortURL(a.url))}</small>${button('editStep','MessageSquare',String(a.pins.length+s.ops.filter(o=>o.stepId===a.id&&visibleOnFlow(o)).length),'footlink')}</div></article>`
}
function flowRun(){return s.workspace==='playtest'?testView():null}
function flowSteps(){
 const list=project.flow||[],run=flowRun();if(!run)return list;
 const ids=screensOf(run);
 return list.filter(f=>ids.has(f.id)).map((f,i)=>({...f,...(f.runPosition||{x:52+(i%3)*410,y:48+Math.floor(i/3)*356})}))
}
function setCardPosition(f,x,y){
 if(flowRun())f.runPosition={x,y};else Object.assign(f,{x,y})
}
function openFlow(){
 const list=flowSteps(),run=flowRun();
 const scope=run?'Test '+attemptNumber(run)+' · Flow canvas':'Project flow canvas';
 const controls=run?button('oneTest','Send','Share test','btn small dark'):button('fullReview','Send','Share project','btn small dark');
 const empty=run?'<p>This test has no saved screens.</p>'+(run.status==='running'?button('step','PlusCircle','Add current screen','btn'):''):'<p>Start a playtest with screen capture or add the current screen.</p>'+button('record','CircleDot','Start recording','btn dark')+button('step','PlusCircle','Add current screen','btn');
 dialog('flow',scope,'<div class="line"><div class="row">'+button('zoomOut','Minus')+'<b id="zoomVal">'+Math.round(mapZoom*100)+'%</b>'+button('zoomIn','Plus')+button('fitMap','Scan','','ib','Fit all steps')+button('arrange','LayoutGrid','Arrange','btn small')+'</div><small>Drag titles to arrange. Click a screen to pin feedback.</small>'+controls+'</div>'+
 '<div class="flowboard">'+(list.length?'<div class="surface">'+flowLines(list)+list.map((f,i)=>flowCard(f,project.flow.findIndex(step=>step.id===f.id),i)).join('')+'</div>':'<div class="empty column"><h3>No screens yet</h3>'+empty+'</div>')+'</div>');
 zoomFlow(0)
}
function zoomFlow(delta){
 mapZoom=Math.max(.35,Math.min(1.6,mapZoom+delta));if($('.surface')){
  const surface=$('.surface');surface.style.zoom=mapZoom;
  surface.style.width=Math.max(1500,...flowSteps().map(a=>a.x+600))+'px';
  surface.style.height=Math.max(980,...flowSteps().map(a=>a.y+500))+'px'
 }
 if($('#zoomVal'))$('#zoomVal').textContent=Math.round(mapZoom*100)+'%'
}
function editStep(i,point=null){
 const a=project.flow[i];
 const pins=a.pins??=[];
 dialog('stepEdit','Screen '+(flowSteps().findIndex(f=>f.id===a.id)+1),`<img class="miniHero" src="${a.image}"><small class="wrap">${esc(a.url)}</small>${field('Title','label',a.label)}
 ${point?field('Pinned feedback','pintext','','What went through your mind?',true):field('Step notes','stepnote',a.note||'')}
 ${s.ops.filter(o=>o.stepId===a.id&&visibleOnFlow(o)).map(o=>button('item','MessageSquare','#'+index(o.id)+' · '+esc(o.title),'action','','data-id="'+o.id+'"')).join('')}${pins.map((p,j)=>`<div class="row"><span class="num">${j+1}</span><p class="grow">${esc(p.text)}</p>${button('deletePin','Trash2','','ib','Delete pin','data-pin="'+j+'" data-step="'+i+'"')}</div>`).join('')}
 ${button('deleteStep','Trash2','Remove step','footlink red','','data-step="'+i+'"')}`,'Save to canvas',()=>{
 a.label=$('#label').value.trim()||a.label;
 if(point&&$('#pintext').value.trim())pins.push({...point,text:$('#pintext').value.trim()});if(!point)a.note=$('#stepnote').value.trim();
 store();openFlow()
 });if(point)$('#pintext').focus()
}
document.addEventListener('pointerdown',e=>{
 let grip=e.target.closest('.gripbar');if(!grip||e.target.closest('button'))return;
 const el=grip.closest('.flowcard'),a=project.flow[+el.dataset.index];
 mapDrag={el,a,x:e.clientX,y:e.clientY,left:parseFloat(el.style.left),top:parseFloat(el.style.top)};grip.setPointerCapture(e.pointerId)
});
document.addEventListener('pointermove',e=>{
 if(!mapDrag)return;
 const {el,a,x,y,left,top}=mapDrag;
 const nx=Math.max(0,Math.round(left+(e.clientX-x)/mapZoom));const ny=Math.max(0,Math.round(top+(e.clientY-y)/mapZoom));
 setCardPosition(a,nx,ny);el.style.left=nx+'px';el.style.top=ny+'px';$('.connectors').outerHTML=flowLines(flowSteps())
});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{if(mapDrag){mapDrag=null;store()}});
document.addEventListener('click',e=>{
 const slot=e.target.closest('.stepimage');if(!slot||!slot.closest('.flowcard'))return;
 const b=slot.querySelector('img').getBoundingClientRect();editStep(+slot.closest('.flowcard').dataset.index,{x:(e.clientX-b.left)/b.width,y:(e.clientY-b.top)/b.height})
});
function flowReport(){
 return !project.flow?.length?'':`<section class="section"><h2>Browsing flow</h2><div class="story">${project.flow.map((a,i)=>`<div class="scene"><div class="row"><span class="num">${i+1}</span><b>${esc(a.label)}</b></div>
 <div class="stepimage"><img id="step-${a.id}" src="${a.image}">${linkedPins(a,true)}${a.pins.map((p,j)=>`<i style="left:${100*p.x}%;top:${100*p.y}%">${j+1}</i>`).join('')}</div>
 <small class="wrap">${esc(a.url)}</small><p>${esc(a.note)}</p>${a.pins.map((p,j)=>'<p><b>'+(j+1)+'.</b> '+esc(p.text)+'</p>').join('')}</div>`).join('')}</div></section>`
}
function flowAction(a,b){
 switch(a){
 case 'record':if(s.overlay)close();if(s.recording){recording(false);break}
  dialog('confirm','Record this flow?',`<p>Beanie saves a screenshot when you start, after page loads, and after clicks on links, tabs and buttons. Quick clicks are combined.</p><small>Common input fields are blurred. Other personal data may be visible. Avoid private pages. You can remove screens before exporting.</small>`,'Start recording',()=>{close();recording(true)});break;
 case 'step':if(s.overlay)close();dialog('confirm','Capture a flow step?',field('Step name','label',shortURL(s.page))+'<small>The visible page will be saved locally and included in the shared report.</small>','Add screen',()=>{const label=$('#label').value.trim()||'Screen';close();takeStep({project:project.id,label})});break;
 case 'map':if(s.recording&&!liveTest())recording(false);openFlow();break;
 case 'editStep':editStep(+b.closest('.flowcard').dataset.index);break;
 case 'deleteStep':{
  const i=+b.dataset.step,step=project.flow[i];
  dialog('confirm','Remove screen?', '<p>Its screen and pins will be removed. Linked findings stay in Design audit.</p>','Remove screen',()=>{
   project.flow.splice(i,1);project.flow.forEach((v,n)=>v.index=n+1);
   
   act('UNLINK',{step:step.id});store();sync();flowButtons();if(s.panel==='changes')changes();openFlow()
  });break
 }
 case 'fitMap':{
  const board=$('.flowboard');if(!board||!project.flow?.length)break;
  const z=Math.min(1.6,(board.clientWidth-12)/Math.max(...flowSteps().map(c=>c.x+374)),(board.clientHeight-12)/Math.max(...flowSteps().map(c=>c.y+306)));
  zoomFlow(z-mapZoom);board.scrollTo(0,0);break
 }
 case 'deletePin':project.flow[+b.dataset.step].pins.splice(+b.dataset.pin,1);store();editStep(+b.dataset.step);break;
 case 'zoomIn':zoomFlow(.15);break;
 case 'zoomOut':zoomFlow(-.15);break;
 case 'arrange':flowSteps().forEach((v,i)=>setCardPosition(project.flow.find(f=>f.id===v.id),52+(i%3)*410,48+Math.floor(i/3)*356));store();openFlow();break
 }
}
