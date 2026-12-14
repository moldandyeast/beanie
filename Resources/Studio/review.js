'use strict';
// Feature-specific view code. Durable state lives in the project's patches.
let serverPath='',voiceDraft=null,voiceBars=[],previousFocus=null,comparisonId='',linkedBatch='';
function agentList(){return project.connections||[]}
function agentPayload(p){
 const {id,task,author,name,ops}=p;
 return {id,title:name,task,playtests:runData(p),systemChanges:p.rules||[],result:p.result||null,author,flow:(p.flow||[]).map(({image,...step})=>step),ops:ops.map(o=>{
  const {audio,pic,members,tokens,...rest}=o;
  return {...rest,hasAudio:!!audio,status:o.status||'pending',intent:o.intent||(o.reaction==='love'?'approve':o.kind==='comment'?'question':'change'),tokens:Object.fromEntries(Object.entries(tokens||{}).filter(([v])=>Object.values(o.set).flat().includes(v)))}
 })}
}
let renderGrant=null,lastPreview=null;
function granted(session,page){
 return !!renderGrant&&renderGrant.session===session&&renderGrant.page===page&&project.id===renderGrant.project&&
  agentList().some(c=>c.session===session)&&s.navigation==='ready'&&s.page===page
}
function canRender(session,page){
 return granted(session,page)&&!s.overlay&&!s.capture&&s.version==='after'&&!s.peek
}
function updateGrant(c){
 renderGrant=c?{session:c.session,page:s.page,project:project.id}:null;
 lastPreview=null;
 const flag=$('#renderFlag');if(flag)flag.hidden=!renderGrant;
 publish(project)
}
function clearGrant(){if(renderGrant)updateGrant(null)}
function publish(p){
 for(const c of p.connections||[])post('publish',{session:c.session,audit:{...agentPayload(p),renderPage:p===project&&granted(c.session,s.page)?s.page:null}})
}
function previewReceived({session,params}){
 if(!granted(session,params.page))return;
 if(params.rules?.length){
  lastPreview={page:s.page,rules:Beanie.rules(params.rules)};
  if(s.panel==='system'&&!s.overlay&&!document.activeElement?.matches('input,textarea'))showSystem()
 }
 toast(params.rules?.length?'Agent preview · Review rules in System':'Region shared with '+agentList().find(c=>c.session===session).name)
}
function revoke(p){for(const c of p.connections||[])post('publish',{session:c.session})}
function pollAgents(){
 if(!data)return;
 const sessions=data.projects.flatMap(p=>(p.connections||[]).map(c=>c.session));
 if(sessions.length)post('messages',{sessions})
}
setInterval(()=>{if(renderGrant)pollAgents()},400);
setInterval(()=>{if(!renderGrant)pollAgents()},2400);
function agentResponse(m){
 const p=data.projects.find(p=>(p.connections||[]).some(c=>c.session===m.session));
 const agent=p?.connections.find(c=>c.session===m.session);
 const op=p?.ops.find(o=>o.id===m.id);if(!op||!agent||typeof m.message!=='string')return false;
 if(op.thread?.some(t=>t.id===m.event))return true;
 const update=o=>({...o,status:['acknowledged','resolved','dismissed','pending'].includes(m.status)?m.status:o.status||'pending',thread:[...(o.thread||[]),{id:m.event,author:agent.name,body:m.message.slice(0,3000),at:new Date().toISOString()}]});
 if(p===project){
  act('REPLY',{id:m.id,update});store();sync();if(!s.overlay&&!document.activeElement?.matches('input,textarea'))side();
  toast(agent.name+' replied to #'+index(m.id))
 }else{p.ops=p.ops.map(o=>o.id===m.id?update(o):o);publish(p);store()}
 return true
}
function agents(){
 dialog('agents','Connect a coding agent',`<p>Pair a local MCP client with <b>${esc(project.name)}</b>. It can read this audit, reply to pins and set their status.</p>
 <div class="column options">${agentList().map((c,i)=>button('config','Plug',esc(c.name)+'<span class="grow"></span>'+ic('ChevronRight'),'action','','data-i="'+i+'"')).join('')}</div>
 ${field('Agent name','agentName','','e.g. Studio coding assistant')}
 <small>The connection includes future edits, text, page paths and layout data, including flow notes, for this audit. Saved screenshots and audio are excluded. Live region sharing is off by default. Your coding tool may use a remote model. Disconnect here to stop access.</small>`,'Create connection',()=>{
 const name=$('#agentName').value.trim();if(!name){$('#agentName').focus();return}
 project.connections=[...agentList(),{name,session:uid()}];store();agentConfig(agentList().length-1)
 })
}
function agentConfig(i){
 const c=agentList()[i],args=['--session',c.session],id='beanie-'+c.session.slice(0,8);
 const json=JSON.stringify({mcpServers:{[id]:{command:serverPath,args}}},null,2);
 const toml='[mcp_servers.'+id+']\ncommand = '+JSON.stringify(serverPath)+'\nargs = '+JSON.stringify(args);
 dialog('connect',c.name,`<p>Add this stdio MCP server to your coding tool. Keep Beanie in its current location, or copy a new configuration after moving it.</p><div class="row">${button('cfgJson','','JSON','btn small')}${button('cfgToml','','TOML','btn small')}</div><textarea class="config" readonly rows="6"></textarea>
 <div class="renderPermission"><div class="line"><strong>Region previews</strong>
 ${button('shareRegions',granted(c.session,s.page)?'EyeOff':'Eye',granted(c.session,s.page)?'Stop sharing':'Allow this page','btn small','','aria-pressed="'+granted(c.session,s.page)+'"'+(s.navigation==='ready'?'':' disabled'))}</div>
 <small class="wrap">${esc(s.page)}</small>
 <small>Lets this agent capture visible regions and try temporary styles and text. Images can include private content and may go to a remote model. Access ends on navigation.</small></div>
 <div class="line">${button('disconnect','Unplug','Disconnect','footlink red')}${button('copyConfig','Copy','Copy config','btn dark')}</div>`);
 const box=$('.config');box.value=json;
 $('[data-a=cfgJson]').onclick=()=>box.value=json;$('[data-a=cfgToml]').onclick=()=>box.value=toml;
 $('[data-a=copyConfig]').onclick=()=>{post('copy',{text:box.value});$('[data-a=copyConfig]').textContent='Copied'};
 const page=s.page;
 $('[data-a=shareRegions]').onclick=()=>{
  if(page!==s.page||s.navigation!=='ready'){agents();return}
  updateGrant(granted(c.session,page)?null:c);agentConfig(i)
 };
 $('[data-a=disconnect]').onclick=()=>{if(renderGrant?.session===c.session)clearGrant();post('publish',{session:c.session});project.connections.splice(i,1);store();agents()}
}
function annotate(o,point,seed=null){
 const target=o?.id||null;
 const steps=(project.flow||[]).filter(f=>f.url===(o?.url||s.page));
 const link=steps.length?'<label class="field">Related flow step<select id="stepRef"><option value="">No linked step</option>'+steps.map((f,i)=>'<option value="'+esc(f.id)+'" '+(o?.stepId===f.id?'selected':'')+'>'+esc(f.label)+'</option>').join('')+'</select></label>':'';
 voiceDraft=o?.audio||null;voiceBars=[];act('AUDIO',{phase:'idle'});
 const options=(list,v)=>list.map(k=>'<option '+(v===k?'selected':'')+'>'+k+'</option>').join('');
 const location=o?.scope.selector||s.selection?.selector||'';
 const label=(o&&targetLabel(o))||s.selection?.label||o?.tag||s.selection?.name||'Selected element';
 const detail=[o?.priority&&o.priority!=='Normal'?o.priority:'',o?.expected?'Verification':'',o?.stepId?'Flow step':''].filter(Boolean).join(' · ');
 dialog('note',o?'Edit feedback':'Add comment',`<div class="row clip context" title="${esc(location)}">${ic('MousePointer2')}<span class="clip">${esc(label)}</span></div>
 <div class="composer"><textarea aria-label="Your feedback" rows="4" id="note" placeholder="What did you notice?">${esc(o?.note||seed?.reason||'')}</textarea><div id="voice"></div></div><small id="micError"></small>
 <div class="reactions">${Object.entries(chips).map(([k,[l,i]])=>button('react',i,l,k+' '+(k===(o?.reaction||'idea')?'selected':''),'','data-k="'+k+'"')).join('')}</div>
 ${!o?'<label class="evidenceLine"><input type="checkbox" id="attachScreen"><span>Attach this screen to Flow<small>Check for private details before sharing.</small></span></label>':''}
 <details class="noteOptions"><summary>Details <span class="clip">${esc(detail||'Priority, outcome, verification')}</span></summary>
 ${field('Outcome','title',o?.title||seed?.title||'','What should happen?')}
 ${field('How to verify','expected',o?.expected||'','What should a tester see or be able to do?')}
 ${link}<div class="row twins"><label class="field grow">Intent<select id="intent">${options(['change','fix','question','approve'],o?.intent)}</select></label><label class="field grow">Priority<select id="priority">${options(['Normal','Blocking','High','Low'],o?.priority)}</select></label></div>
 <code class="wrap">${esc(location)}</code></details>
 ${o?`<label class="field">Status<select id="resolution">${options(['pending','acknowledged','resolved','dismissed'],o.status)}</select></label>${discussion(o)}${field('Reply','reply','','Leave a reply…')}`:''}`,o?'Save changes':'Save comment',()=>{
 if($('[data-a=keepDraft]'))return;
 if(s.audio!=='idle')return;
 const note=$('#note').value.trim(),title=$('#title').value.trim();if(!note&&!title&&!voiceDraft){$('#note').focus();return}
 const meta={note:note||(!voiceDraft?title:''),title:title||note.slice(0,65)||'Voice feedback',reaction:$('.reactions .selected').dataset.k,priority:$('#priority').value,point,stepId:$('#stepRef')?.value||null,expected:$('#expected').value.trim(),intent:$('#intent').value,status:$('#resolution')?.value||'pending',audio:voiceDraft};
 const reply=$('#reply')?.value.trim(),attachScreen=!!$('#attachScreen')?.checked;
 if(seed)meta.reviewPrompt={title:seed.title,reason:seed.reason};
 close();
 if(target){
  const original=byId(target);const op={...original,...meta,point:o.point};if(reply)op.thread=[...(original.thread||[]),{id:uid(),body:reply,at:new Date().toISOString(),author:project.author}];
  commit([{op}]);sync(false,true)
 }else edit('set',{meta,source:attachScreen?'noteWithScreen':'note'})
 });drawVoice();
 if($('#attachScreen'))$('#attachScreen').onchange=e=>{if($('#stepRef'))$('#stepRef').disabled=e.target.checked};
 if(!o&&seed)$('#intent').value='fix';
 if(o&&!o.intent)$('#intent').value=o.reaction==='love'?'approve':o.kind==='comment'?'question':'change';
 $('dialog .footer').insertAdjacentHTML('afterbegin','<small class="grow">⌘ ↵ to save</small>');
 noteBaseline=noteSnapshot();$('#note').focus()
}
function discussion(o){return (o.thread||[]).map(r=>`<div class="thread"><b>${esc(r.author)}</b><p>${esc(r.body)}</p></div>`).join('')}
function player(src,id=''){return src?`<audio ${id?'id="voice-'+esc(id)+'"':''} controls preload="metadata" src="${esc(src)}"></audio>`:''}
function drawVoice(){
 if(!$('#voice'))return;
 const busy=s.audio!=='idle';
 $('dialog.note .footer .dark').disabled=busy;
 $('#voice').innerHTML=busy?`<div class="row recording"><span class="redDot"></span><span id="seconds">00:00</span><div id="meter" class="grow"></div>${button('stopVoice','Square','Stop','btn small')}</div>`:voiceDraft?`<div class="row">${player(voiceDraft)}${button('clearVoice','Trash2','','ib','Remove audio')}</div>`:`<div class="row">${button('mic','Mic','Record voice','btn small')}${button('attach','Paperclip','Attach audio','btn small')}</div>`
}
function voiceEvent(m){
 if(s.overlay!=='note')return;
 if(m.kind==='level'){
  if(s.audio==='requesting')act('AUDIO',{phase:'recording'});
  if(!$('#meter'))return;
  voiceBars.push(m.level);voiceBars=voiceBars.slice(-32);$('#meter').innerHTML=voiceBars.map(n=>'<i style="height:'+Math.max(3,Math.round(n*28))+'px"></i>').join('');
  $('#seconds').textContent=new Date(m.seconds*1000).toISOString().slice(14,19);return
 }
 act('AUDIO',{phase:'idle'});
 if(m.audio)voiceDraft=m.audio;
 $('#micError').textContent=m.text||'';drawVoice()
}
function compareView(a,id=''){
 const item=s.ops.find(o=>project.shots[o.id]===a),b=item?.anchor[3],v=item?.viewport;
 // Start beside the changed element. Keep the handle off the edited text even while dragging.
 const box=item?.layer||b;
 const left=box?(box.x-v.scrollX)/v.width:0,right=box?left+box.w/v.width:1;
 const top=box?(box.y-v.scrollY)/v.height:0,bottom=box?top+box.h/v.height:1;
 const split=!box?50:left>=.22?Math.round(Math.min(.64,left-.11)*100):
  right<=.78?Math.round(Math.max(.36,right+.11)*100):0;
 const grip=top>.38?22:bottom<.62?78:50;
 return `<section class="wipe${split?'':' edge'}" style="--split:${split}%;--alpha:1;--grip:${grip}%"><div class="strip"><button type="button" class="showBefore">Before</button><button type="button" class="showSplit" data-start="${split||50}">Drag to compare</button><button type="button" class="showAfter">After</button></div>
 <div class="pair"><img ${id?'id="before-'+esc(id)+'"':''} src="${a.before}" alt="Before"><img ${id?'id="after-'+esc(id)+'"':''} class="reveal" src="${a.after}" alt="After"><div class="handle"><span>↔</span></div><input type="range" min="0" max="100" step="0.1" value="${split}" class="split" aria-label="Comparison divider"></div>
 <div class="row mix"><label><input type="checkbox" class="blend"> Overlay</label><input type="range" aria-label="After opacity" class="opacity" min="0" max="100" value="50" disabled><output>50%</output></div></section>`
}
function bindCompare(){
 document.addEventListener('click',e=>{
  const w=e.target.closest('.strip');if(!w||!e.target.matches('button'))return;
  const panel=w.closest('.wipe'),b=panel.querySelector('.blend'),r=panel.querySelector('.split');
  b.checked=false;r.value=e.target.matches('.showBefore')?100:e.target.matches('.showAfter')?0:e.target.dataset.start;
  r.dispatchEvent(new Event('input',{bubbles:true}))
 });
 document.addEventListener('load',e=>{
  if(e.target.matches?.('.pair img:first-child'))e.target.parentElement.style.setProperty('--ratio',e.target.naturalWidth/e.target.naturalHeight)
 },true);
 for(const img of document.querySelectorAll('.pair img:first-child'))if(img.naturalWidth)img.parentElement.style.setProperty('--ratio',img.naturalWidth/img.naturalHeight)

 document.addEventListener('input',e=>{
  const w=e.target.closest('.wipe');if(!w)return;
  const mix=w.querySelector('.blend').checked,r=w.querySelector('.opacity'),split=w.querySelector('.split');
  r.disabled=!mix;split.disabled=mix;w.classList.toggle('blending',mix);w.classList.toggle('edge',+split.value===0||+split.value===100);w.style.setProperty('--split',mix?'0%':split.value+'%');w.style.setProperty('--alpha',mix?r.value/100:1);w.querySelector('output').value=r.value+'%'
 })
}
bindCompare();
function preview(id){
 const o=byId(id);if(!o||!shot(o))return;comparisonId=id;
 dialog('preview','Before & after',compareView(shot(o))+`<div class="line">${button('dropShot','Trash2','Remove images','footlink red')}${button('saveView','Download','Save comparison','btn')}</div>`,'Keep images',close);$('dialog').dataset.item=id
}
function standalone(content,title,withFiles=false){
 const extra=withFiles?`<div class="reportfiles"><a class="btn" download="beanie.json" href="data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(bundle(),null,2))}">Download JSON</a><a class="btn" download="beanie.md" href="data:text/markdown;charset=utf-8,${encodeURIComponent(brief())}">Developer brief</a></div>`:'';
 return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>'+ART.css+'</style><main class="report">'+extra+content+'</main><script>('+bindCompare.toString()+')()<\/script>'
}
function comparePage(){
 const candidate=byId(s.selection?.id)||here().at(-1);
 if(!candidate){toast('Add a comment or edit this page to capture a comparison.');return}
 if(shot(candidate))preview(candidate.id);else capture(candidate)
}
function shareReport(){
 dialog('review','Report preview',`<p class="muted">Includes an interactive comparison for each attached pair, the patch JSON, developer brief and attached audio. Review for sensitive content.</p>`+pageReport(),'Save all in one HTML',()=>download('report.html',deliver()))
}
function afs(){
 const mapped=s.ops.map(o=>{const b=o.anchor[3],v=o.viewport;
  return {id:o.id,comment:o.note||o.title,elementPath:o.anchor[0].value,timestamp:Date.parse(o.at),x:Math.min(100,Math.max(0,100*(b.x+b.w*o.point.x-v.scrollX)/v.width)),y:b.y+b.h*o.point.y,element:o.tag,url:o.url,boundingBox:{x:b.x,y:b.y,width:b.w,height:b.h},cssClasses:o.classes.join(' '),computedStyles:JSON.stringify(o.computed),intent:o.intent||(o.reaction==='love'?'approve':o.kind==='comment'?'question':'change'),severity:({Blocking:'blocking',High:'important',Low:'suggestion'})[o.priority]||'suggestion',status:o.status||'pending'}
 });download('annotations.json',JSON.stringify(mapped,null,2))
}
