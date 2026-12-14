'use strict';
// An audit stores observations, not DOM copies. One immutable proposal can affect many observations.
let systemUI;
const counted=(n,label)=>n+' '+label+(n===1?'':'s');
const groups={component:'Components',color:'Colors',type:'Typography',space:'Spacing',radius:'Corners',shadow:'Shadows',motion:'Motion',variable:'Variables'};
const hostFor=url=>{try{const u=new URL(url);return u.protocol+'//'+u.host}catch{return ''}};
const book=()=>project.library??={visits:[],samples:[],paused:false};
function resetSystemUI(){systemUI={ticket:null,group:'all',item:null,view:'site',search:'',position:0,property:'',index:0,batch:null,detailScope:'site',sampleKey:null}}
const ruleOrder=r=>(r.page?10:0)+(r.kind==='theme'?0:r.kind==='selector'?3:r.kind==='component'?2:1);
const activeRules=(url=s.page)=>s.mutedSites.includes(hostFor(url))?[]:configuredRules(url);
const configuredRules=(url=s.page)=>s.rules
 .filter(r=>!r.disabled&&r.site===hostFor(url)&&(!r.page||r.page===url))
 .sort((a,b)=>ruleOrder(a)-ruleOrder(b)).map(({id,engine,set,property,selector,index})=>({id,engine,set,property,...(engine==='selector'?{selector,index}:{})}));
const screenKey=v=>(v.width<=540?'mobile':v.width<=960?'tablet':'desktop')+' · '+v.scheme;
const pageName=url=>url===demo?'Terrain':shortURL(url);
function collectPage(url){
 if(!url)return;
 const b=book(),now=Date.now(),prev=b.visits.at(-1),ticket=uid();
 systemUI.ticket=ticket;systemUI.picked=[];systemUI.index=0;systemUI.sampleKey=null;
 if(systemUI.site!==hostFor(url)){systemUI.item=null;systemUI.group='all';systemUI.search='';systemUI.layer=false;systemUI.site=hostFor(url)}
 if(!b.paused){
  if(prev?.url!==url||now-prev.time>1500)b.visits.push({id:ticket,url,time:now,from:prev?.url||null});
  if(b.visits.length>1000){b.visits.shift();b.truncated=true}
  store(true)
 }
 requestLibrary()
}
function requestLibrary(force=false){
 if(!systemUI.ticket||s.navigation!=='ready')return;
 edit('library',{enabled:!book().paused,ticket:systemUI.ticket,force,patches:activeRules()})
}
function receiveInventory(m){
 if(m.ticket!==systemUI.ticket||s.navigation!=='ready'||!m.sample)return;
 const b=book(),sample=m.sample,url=s.page;
 const key=url+' @ '+screenKey(sample.viewport);
 systemUI.sampleKey=key;
 if(b.paused&&!systemUI.manual)return;
 systemUI.manual=false;
 const entry={...sample,url,site:hostFor(url),key,captured:new Date().toISOString()};
 const existing=b.samples.findIndex(v=>v.key===key);
 if(existing>=0)b.samples[existing]=entry;else b.samples.push(entry);
 if(b.samples.length>100){b.samples.shift();b.truncated=true}
 const last=b.visits.at(-1);if(last?.url===url){last.key=key;last.viewport=sample.viewport}
 store(true);
 if(s.panel==='system'&&!s.overlay&&!$('#panel')?.querySelector('input:focus,select:focus'))showSystem()
}
function libraryEntries(){
 const rows=new Map(),samples=book().samples.filter(q=>q.site===hostFor(s.page));
 for(const sample of samples){
  const here=sample.key===systemUI.sampleKey;
  if(systemUI.view==='page'&&!here)continue;
  for(const entry of sample.entries){
   const old=rows.get(entry.id);
   if(!old)rows.set(entry.id,{...entry,pages:[],total:0,local:0});
   const row=rows.get(entry.id);
   if(here){Object.assign(row,entry);row.local=entry.count}
   row.pages.push({url:sample.url,key:sample.key,count:entry.count,width:sample.viewport.width,theme:sample.viewport.scheme,examples:entry.examples,values:entry.values});
   row.total+=entry.count
  }
 }
 const rank=e=>e.kind!=='component'?0:/^Button/.test(e.label)?4:/^Card/.test(e.label)?3:/^(Nav item|Icon|Field|Link)/.test(e.label)?2:1;
 return [...rows.values()].sort((a,b)=>Number(!!b.local)-Number(!!a.local)||rank(b)-rank(a)||b.total-a.total)
}
const currentEntry=()=>libraryEntries().find(e=>e.id===systemUI.item);
const rulesFor=e=>s.rules.filter(r=>r.id===e.id&&r.site===hostFor(s.page)&&(!r.page||r.page===s.page));
const proposalFor=e=>rulesFor(e).find(r=>r.page===(systemUI.detailScope==='page'?s.page:null));
const patched=e=>Object.assign({},e.values,...rulesFor(e).sort((a,b)=>Number(!!a.page)-Number(!!b.page)).map(r=>r.set));
function focusSystem(id=null){edit('systemMark',{id})}
const labels={'background-color':'Fill',color:'Text','border-radius':'Radius','font-size':'Size','letter-spacing':'Tracking','line-height':'Line','font-weight':'Weight','font-family':'Family','box-shadow':'Shadow','padding-top':'Top','padding-right':'Right','padding-bottom':'Bottom','padding-left':'Left','column-gap':'Column gap','row-gap':'Row gap','border-width':'Border','border-color':'Stroke','border-style':'Line style',opacity:'Opacity'};
const labelFor=k=>labels[k]||k.replace(/^(animation|transition)-/,'').replace('timing-function','Easing').replace(/^./,l=>l.toUpperCase());
const hexColor=v=>{const parts=/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(v);return parts?'#'+parts.slice(1).map(n=>(+n).toString(16).padStart(2,'0')).join('').toUpperCase():v};
function shortTitle(e){
 if(e.kind==='color')return hexColor(patched(e).value||e.label);
 if(['space','radius'].includes(e.kind))return patched(e).value||e.label;
 if(e.kind==='shadow')return 'Shadow · '+e.label.split(') ').at(-1).slice(0,30);
 if(e.kind==='component'&&!e.label.startsWith('Pattern')){
  const [name,sel]=e.label.split(' · ');
  const hint=sel?.match(/\.([\w-]+)/)?.[1];
  return hint&&hint.toLowerCase()!==name.toLowerCase()?name+' · '+hint:name
 }
 return e.label.replace(/^Pattern · /,'')
}
function previewCard(e,large=false){
 const v=patched(e),kind=e.kind;
 const rect=(keys)=>keys.filter(k=>v[k]&&CSS.supports(k,v[k])&&!/[;{}<>]|url\s*\(/i.test(v[k])).map(k=>k+':'+v[k]).join(';');
 const safe=esc;
 let piece='';
 if(kind==='variable'&&!CSS.supports('color',v.value))piece='<small>'+safe(v.value)+'</small>';
 if(kind==='color'||kind==='variable'&&CSS.supports('color',v.value))piece='<i class="swatch" style="background-color:'+safe(v.value||v.color)+'"></i>';
 if(kind==='type')piece='<span style="'+safe(rect(['font-family','font-weight','letter-spacing']))+'">'+(large?'Aa 123':'Aa')+'</span>';
 if(kind==='space')piece='<i class="spaceBlock" style="width:'+Math.min(90,Math.max(3,parseFloat(v.value||e.label)))+'%"></i>';
 if(kind==='radius'||kind==='shadow')piece='<i class="radiusBlock" style="'+(kind==='radius'?'border-radius:':'box-shadow:')+safe(v.value||e.label)+'"></i>';
 if(kind==='motion')piece='<i class="motionTrack"><b></b></i>';
 if(kind==='component'){
  const title=e.label.split(' · ')[0],isCard=/Card|Panel|Banner|Pattern|Section/i.test(title);
  const surface=rect(['background-color','color','border-radius','border-color','border-width','border-style','box-shadow','font-weight','font-family']);
  piece='<i class="componentTile '+(isCard?'stackSample':'')+'" style="'+safe(surface)+'">'+(isCard?'<b></b><b></b>':safe(title.slice(0,17)))+'</i>'
 }
 return '<div class="systemPreview '+kind+(large?' large':'')+'">'+piece+'</div>'
}
function rowFor(e){
 const changed=rulesFor(e).length>0;
 const sub=e.kind==='variable'?patched(e).value:e.kind==='motion'?Object.values(patched(e))[0]+' · '+(e.engine==='web'?'Web Animation':e.engine==='css'?'Keyframes':'Transition'):e.kind==='type'?e.values['font-weight']+' weight · '+e.values['line-height']+' line':e.kind==='component'?Object.keys(e.states||{}).map(v=>':'+v).join('  ')||e.values.display:Object.keys(e.properties).slice(0,2).join(', ');
 const seen=new Set(e.pages.map(v=>v.url)).size;
 return '<button class="systemRow" data-a="libraryOpen" data-entry="'+e.id+'" title="'+esc(e.label)+'">'+previewCard(e)+'<span class="systemInfo"><b>'+esc(shortTitle(e))+(changed?' <i class="editedDot"></i>':'')+'</b><small>'+esc(sub)+'</small></span><span class="usage" title="Matches here · Pages">'+(e.local||'—')+'<small>'+seen+' pg</small></span>'+ic('ChevronRight')+'</button>'
}
function systemHead(){
 const b=book();
 return '<div class="sysHead"><div class="row">'+button('panelBack','ArrowLeft','','ib','Return to '+(s.workspace==='playtest'?'playtest':'audit'))+'<strong>Library</strong><span class="grow"></span>'+
 button('libraryWatch',b.paused?'PlayCircle':'CircleDot',b.paused?'Paused':'Live','watch '+(b.paused?'off':''),b.paused?'Resume collection':'Pause collection')+
 button('libraryRefresh','RotateCw','','ib','Rescan current state')+button('libraryBoard','LayoutGrid','Board','historyLink','Explore all patterns')+'</div>'+
 (s.selection?.systemIds?.length?button('libraryLayer','Focus',systemUI.layer?'Selected ✓':'Selected','historyLink','Filter to selected layer'):'')+'</div>'
}
function systemList(entries){
 const q=systemUI.search.toLowerCase(),group=systemUI.group;
 const list=entries.filter(e=>(!systemUI.layer||!s.selection?.systemIds?.length||s.selection.systemIds.includes(e.id))&&(group==='all'||group===e.kind||group==='edits'&&rulesFor(e).length)&&(!q||[e.label,shortTitle(e),...Object.keys(e.properties),...Object.values(e.values),...e.pages.map(v=>v.url)].join(' ').toLowerCase().includes(q)));
 const samples=book().samples.filter(v=>v.site===hostFor(s.page)),curr=samples.find(v=>v.key===systemUI.sampleKey);
 if(!list.length)return '<p class="sysEmpty">'+(book().paused&&!samples.length?'Collection paused. Resume or rescan this page.':q?'No matching styles.':group==='edits'?'Live edits will appear here.':curr?'No matches in this view.':'Collecting this page…')+'</p>';
 const groupsToShow=Object.keys(groups).map(k=>{
  const items=list.filter(e=>k===e.kind);
  if(!items.length)return '';
  const limited=group==='all'&&!q;
  const more=limited&&items.length>4;
  const order=k==='space'||k==='radius'?items.sort((a,b)=>parseFloat(a.label)-parseFloat(b.label)):items;
  const rows=(more?order.slice(0,4):order).map(rowFor).join('');
  return '<section class="sysGroup"><div class="line"><b>'+groups[k]+' <span>'+items.length+'</span></b>'+(more?button('libraryGroup','ChevronRight','All','historyLink','View all '+groups[k],'data-group="'+k+'"'):'')+'</div>'+rows+'</section>'
 }).join('');
 const status=curr?curr.inspected+' rendered elements · '+curr.viewport.width+' px · '+curr.viewport.scheme+(curr.limited?' · Scan limit reached':'')+(curr.blockedSheets?' · '+curr.blockedSheets+' unreadable stylesheets':''):'';
 return groupsToShow+'<p class="sysEmpty">'+esc(status)+'</p>'
}
function showSystem(){
 if(s.panel!=='system')return;
 const box=$('#panel'),y=box.scrollTop,entries=libraryEntries(),e=entries.find(x=>x.id===systemUI.item);
 box.className='systemBody';
 if(s.mode==='pick'){box.innerHTML='<div class="pickPrompt">'+ic('MousePointer2')+'<h3>Pick a page element</h3><p>Click a button, heading or other element to see the styles it shares across this site.</p>'+button('sitePick','X','Cancel · Esc','btn small')+'</div>';return}
 if(e){box.innerHTML=detailView(e);box.scrollTop=y;return}
 systemUI.item=null;
 const home=systemUI.group==='all'&&!systemUI.layer;
 box.innerHTML=(home?siteHome():'<div class="returnStyles">'+button('system','ArrowLeft','Site styles','historyLink')+'</div>')+systemHead()+'<div class="sysTools"><div class="searchrow">'+ic('Search')+'<input type="search" aria-label="Find a component or style" id="sysSearch" placeholder="Find a style or component" value="'+esc(systemUI.search)+'"></div><div class="row"><select id="sysGroup" aria-label="Category">'+Object.entries({all:'All styles',...groups,edits:'Edited'}).map(([v,n])=>'<option value="'+v+'" '+(systemUI.group===v?'selected':'')+'>'+n+'</option>').join('')+'</select><div class="scopeToggle">'+['site','page'].map(t=>button('libraryView','',t==='site'?'Site':'Page',systemUI.view===t?'picked':'','','data-v="'+t+'"')).join('')+'</div></div></div><div id="systemRows">'+systemList(entries)+'</div>';
 box.scrollTop=y
}
function editedFields(e){
 if(e.kind==='component')return ['background-color','color','border-radius','border-color','border-width','border-style','padding-top','padding-right','padding-bottom','padding-left','font-size','font-weight','letter-spacing','line-height','opacity','box-shadow'];
 if(e.kind==='type'||e.kind==='motion')return Object.keys(e.values);
 return ['value']
}
function valueFor(e,k){
 const v=Object.assign({},e.values,...rulesFor(e).filter(r=>systemUI.detailScope==='page'||!r.page).sort((a,b)=>ruleOrder(a)-ruleOrder(b)).map(r=>r.set));return k==='value'?v.value||e.label:v[k]||''
}
function propertyFor(e,k){return k==='value'?({variable:CSS.supports('color',e.values.value||'')?'color':e.label,color:'color',space:'padding-top',radius:'border-radius',shadow:'box-shadow'})[e.kind]:k}
function systemField(e,k){
 const property=propertyFor(e,k),v=valueFor(e,k),color=property.endsWith('color');
 const wide=color||/font-family|shadow|timing-function|^value$/.test(k);
 const name=k==='value'?({variable:'Token value',color:'Color',space:'Spacing',radius:'Corner radius',shadow:'Box shadow'})[e.kind]:labelFor(k);
 const controls=color?'<input type="color" aria-label="'+esc(name)+' picker" data-system-color="'+k+'" value="'+colorHex(v)+'">':'';
 return '<label class="sysField '+(wide?'wide':'')+'">'+esc(name)+'<span>'+controls+'<input data-sys="'+k+'" type="text" spellcheck="false" aria-label="'+esc(name)+'" value="'+esc(color?hexColor(v):v)+'"></span></label>'
}
function impactText(e,scope){
 const occurrences=(e.local||0)+(e.local===1?' match':' matches'),n=new Set(e.pages.map(v=>v.url)).size;
 return scope==='page'?occurrences+' on this page only':occurrences+' here · Seen on '+counted(n,'page')+'. Applies to matching elements across this site.'
}
function detailView(e){
 const rule=proposalFor(e),motion=e.kind==='motion',cssState=Object.keys(e.states||{}),scope=systemUI.detailScope;
 const opts=e.kind==='color'||e.kind==='space'?'<select id="sysProperty" aria-label="Use on"><option value="">All uses</option>'+Object.keys(e.properties).map(k=>'<option '+((rule?.property||systemUI.property)===k?'selected':'')+'>'+esc(k)+'</option>').join('')+'</select>':'';
 let pages=e.pages.map(p=>'<button class="sysSource" data-a="libraryVisit" data-url="'+esc(p.url)+'"><span><b>'+esc(pageName(p.url))+'</b><small>'+p.width+' px · '+p.theme+' · '+p.count+(p.count===1?' use':' uses')+'</small></span>'+ic(p.url===s.page?'Focus':'ArrowUpRight')+'</button>').join('');
 const keyframes=motion&&e.frames?.length?'<details><summary>'+e.frames.length+' keyframes</summary><pre>'+esc(JSON.stringify(e.frames,null,2))+'</pre></details>':'';
 return '<div class="detailHeading">'+button('libraryBack','ArrowLeft','Library','historyLink')+'<span class="grow"></span>'+button('libraryLocate','Focus',(e.local||0)+' here','historyLink','Reveal next use')+'</div>'+relatedStyles(e)+'<div class="sysDetail"><h3>'+esc(shortTitle(e))+'</h3><div id="sysTile">'+previewCard(e,true)+'</div>'+
 (motion?'<div class="row sysTransport">'+button('libraryPlay','Play','Replay','btn small')+'<input id="sysProgress" type="range" min="0" max="100" value="0" aria-label="Scrub animation">'+button('libraryStop','Square','','ib','Release animation')+'</div><small>'+(e.frames?.length?'Recorded keyframes':e.states?.hover?'Hover transition':'Timing preview · illustrative movement')+'</small>'+keyframes:'')+
 (cssState.length?'<div class="row stateExamples">'+cssState.map(t=>button('libraryState','Play',':'+esc(t),'btn small','Preview observed state','data-state="'+t+'"')).join('')+'</div>':'')+
 '<div class="line scopeBar"><b>Apply to</b><div class="scopeToggle">'+['site','page'].map(t=>button('libraryScope','',t==='site'?'Site':'Page',scope===t?'picked':'','','data-v="'+t+'"')).join('')+'</div></div>'+opts+promotionLink(e)+
 '<p class="scopeImpact">'+esc(impactText(e,scope))+'</p>'+
 (e.kind==='component'?button('siteHide',rule?.set.display==='none'?'Eye':'EyeOff',rule?.set.display==='none'?'Restore component':scope==='site'?'Hide across site':'Hide on this page','hidePattern'):'')+
 (scope==='site'&&rulesFor(e).some(r=>r.page&&!r.disabled)?'<p class="siteNotice">A page override takes priority here.</p>':'')+
 (rule?.disabled?'<p class="siteNotice">Disabled. A new edit will enable this rule.</p>':'')+'<div class="sysFields">'+editedFields(e).map(k=>systemField(e,k)).join('')+'</div><div id="sysChange">'+ruleLine(e)+'</div>'+
 '<h4>Found on</h4>'+pages+'<details><summary>Source examples</summary><pre>'+esc(e.examples.join('\n\n'))+'</pre></details></div>'
}
function ruleLine(e){
 const rule=proposalFor(e);return rule?'<div class="line">'+button('libraryReset','Undo2','Reset '+(rule.page?'page':'site')+' edit','historyLink')+'<small>'+Object.keys(rule.set).length+' changed</small></div>':'<small>Edits preview locally. Use Before to compare.</small>'
}
function updateLibrary(k,value,control){
 const e=currentEntry();if(!e)return;
 const prop=propertyFor(e,k);
 let v=value.trim();
 if(/^-?[\d.]+$/.test(v)&&e.kind!=='variable'&&!['font-weight','opacity','line-height'].includes(prop))v+=/duration|delay/.test(prop)?'ms':'px';
 if(v&&(!CSS.supports(prop,v)||/[{};<>]|url\s*\(|var\s*\(/i.test(v))){control.setAttribute('aria-invalid','true');return}
 control.removeAttribute('aria-invalid');
 const rule=proposalFor(e),next={...rule?.set};
 if(!v||v===(k==='value'?(e.values.value??e.label):e.values[k]))delete next[k];else next[k]=v;
 const page=systemUI.detailScope==='page'?s.page:null;
 const replacement={source:rule?.source,id:e.id,site:hostFor(s.page),page,kind:e.kind,label:e.label,engine:e.engine||null,selector:e.selector||null,property:$('#sysProperty')?.value||'',original:e.values,set:next,observedOn:[...new Set(e.pages.map(p=>p.url))]};
 const rules=s.rules.filter(r=>r!==rule);
 if(Object.keys(next).length)rules.push(replacement);
 commitLibrary(rules,systemUI.batch);
 $('#sysTile').innerHTML=previewCard(e,true);$('#sysChange').innerHTML=ruleLine(e);
}
function commitLibrary(rules,batch=null){
 const before=s.version==='before';
 if(!previewingSite())act('SITE_PREVIEW',{site:hostFor(s.page),on:true});
 act('SYSTEM_EDIT',{rules,batch});
 if(before)sync();else edit('systemPatch',{patches:activeRules()});
 store(!!batch);controls();refreshStyleStatus();
 const count=$('.tab .count');if(count)count.textContent=s.ops.length+s.rules.length
}
function libraryBoard(){
 const rows=libraryEntries();
 dialog('systemBoard','Design system', '<div class="boardTop"><span>'+esc(hostFor(s.page))+' · '+rows.length+' patterns</span>'+button('libraryExport','Download','Export JSON','btn small')+'</div>'+
 Object.entries(groups).map(([k,label])=>{
  const items=rows.filter(e=>e.kind===k);
  return items.length?'<section><h3>'+label+' <small>'+items.length+'</small></h3><div class="boardGrid">'+items.map(e=>'<button data-a="libraryOpen" data-entry="'+e.id+'" title="'+esc(e.label)+'">'+previewCard(e,true)+'<b>'+esc(shortTitle(e))+'</b><small>'+e.local+' here · '+counted(new Set(e.pages.map(p=>p.url)).size,'page')+'</small></button>').join('')+'</div></section>':''
 }).join('')+(rows.length?'':'<p>Open a page and collect it to build the board.</p>'))
}
function libraryHistory(){
 const b=book();
 dialog('trail','Page trail','<div class="line"><small>Latest first · Page paths and style observations</small>'+button('libraryWatch',b.paused?'PlayCircle':'Pause',b.paused?'Resume':'Pause','btn small')+'</div>'+
 (b.visits.length?b.visits.slice().reverse().map((v,i)=>{
 const sample=b.samples.find(n=>n.key===v.key);
 return '<button class="sysSource" data-a="libraryVisit" data-url="'+esc(v.url)+'"><span class="num">'+(b.visits.length-i)+'</span><span class="grow"><b>'+esc(v.url===demo?'Terrain':v.url.replace(/^https?:\/\//,''))+'</b><small>'+new Date(v.time).toLocaleTimeString()+' · '+(sample?sample.entries.length+' styles · '+sample.viewport.width+' px':'Visit')+'</small></span>'+ic('ArrowUpRight')+'</button>'
 }).join(''):'<p>No captured visits yet.</p>')+
 '<small>Choose Record screens in View to add screenshots. Query and hash values are replaced by state IDs.</small>')
}
function libraryAction(a,b){
 const e=currentEntry(),t=systemUI;
 const top=()=>{showSystem();$('#panel').scrollTop=0};
 switch(a){
 case 'libraryBoard':libraryBoard();break;
 case 'libraryHistory':libraryHistory();break;
 case 'libraryLayer':t.layer=!t.layer;t.search='';t.group='all';showSystem();break;
 case 'libraryWatch':book().paused=!book().paused;store();requestLibrary();if(s.overlay==='trail')libraryHistory();else if(s.panel==='system')showSystem();break;
 case 'libraryRefresh':t.manual=true;requestLibrary(true);toast('Rescanning this page');break;
 case 'libraryGroup':t.group=b.dataset.group;t.search='';t.view='site';t.layer=false;top();break;
 case 'libraryView':t.view=b.dataset.v;top();break;
 case 'libraryOpen':{
  if(s.overlay)close();if(s.panel!=='system'){act('PANEL',{value:'system'});side()}
  t.item=b.dataset.entry;t.detailScope=b.dataset.scope||'site';t.position=$('#panel').scrollTop;t.index=0;t.property='';
  focusSystem(t.item);top();break
 }
 case 'libraryBack':t.picked=[];edit('systemStop');focusSystem();t.item=null;showSystem();$('#panel').scrollTop=t.position;break;
 case 'libraryScope':t.detailScope=b.dataset.v;t.property='';showSystem();break;
 case 'libraryLocate':if(!e?.local)return toast('Visit a page listed below to see a match.');edit('systemLocate',{id:e.id,index:t.index++});break;
 case 'libraryVisit':{
  const url=b.dataset.url;if(s.overlay)close();
  if(url===s.page){if(e)libraryAction('libraryLocate');return}
  if(url.includes('#wh-state-')&&!addresses.has(url))return toast('Reopen the original URL in Browse to restore this private state.');
  go(addresses.get(url)||url);break
 }
 case 'libraryReset':{const r=proposalFor(e);commitLibrary(s.rules.filter(p=>p!==r));showSystem();break}
 case 'libraryPlay':case 'libraryState':if(!e?.local)return toast('Visit a matching page first.');edit('systemLocate',{id:e.id});edit('systemPlay',{id:e.id,state:b?.dataset.state||null,set:patched(e)});break;
 case 'libraryStop':edit('systemStop');break;
 case 'libraryExport':download('beanie-design-system.json',JSON.stringify(systemExport(),null,2));break
 }
}
function systemExport(){
 const b=book();return {format:'beanie.system',version:1,
  precedence:['site appearance','site styles','site components','site selectors','page styles','page components','page selectors','individual edits'],
  appearance:{family:'CSS font stack on sampled text excluding code and icon fonts',scale:'Percent of original computed font size and pixel line height',radius:'Pixels on rounded elements, buttons, cards and fields',tint:'sRGB tint mixed with RGB text and background colors, preserving alpha',strength:'Tint percentage. Images excluded.'},
  preview:'A temporary preview switch does not remove proposals. Skip disabled rules.',
  coverage:s.rules.map(r=>({id:r.id,site:r.site,page:r.page,samples:b.samples.filter(q=>q.site===r.site&&(!r.page||r.page===q.url)).flatMap(q=>{
   if(r.kind==='selector'){
    const match=q.selectors?.find(t=>t.id===r.id&&t.selector===r.selector&&t.index===(r.index??null));
    return match?[{url:q.url,key:q.key,uses:match.uses}]:[]
   }
   const e=q.entries.find(e=>e.id===r.id);return e||r.kind==='theme'?[{url:q.url,key:q.key,uses:r.kind==='theme'?q.impact:r.property?e.properties[r.property]||0:e.count}]:[]
  })})),scope:'Rendered styles per origin. Latest observation for each page, device class and color scheme.',visits:b.visits,observations:b.samples,proposals:s.rules,truncated:!!b.truncated}
}
function systemReport(){
 const b=book();if(!b.samples.length&&!s.rules.length)return '';
 const rows=new Map();
 for(const entry of b.samples)for(const e of entry.entries)rows.set(e.id,e);
 const palette=[...rows.values()].filter(e=>e.kind==='color'&&CSS.supports('color',e.label)&&!/[;{}<>]|url\(/i.test(e.label)).slice(0,20);
 return '<section class="section"><h2>Design system</h2><p>'+counted(new Set(b.samples.map(x=>x.url)).size,'page')+' · '+counted(b.visits.length,'visit')+' · '+counted(rows.size,'pattern')+' · '+counted(s.rules.length,'proposal')+'</p><div class="reportPalette">'+palette.map(e=>'<i title="'+esc(e.label)+'" style="background-color:'+esc(e.label)+'"></i>').join('')+'</div>'+
 s.rules.map(r=>'<div class="answer"><b>'+esc(ruleTitle(r))+(r.disabled?' · Disabled':'')+'</b><p>'+esc(r.page||r.site)+' · '+esc(r.page?'This page':'Site-wide')+'</p><code class="wrap">'+esc(ruleValues(r))+'</code></div>').join('')+
 '<details><summary>Page trail</summary>'+b.visits.map(v=>'<p class="wrap">'+esc(new Date(v.time).toLocaleTimeString()+' · '+v.url)+'</p>').join('')+'</details></section>'
}
function ruleSummary(){
 const rules=siteRules();if(!rules.length)return '';
 return '<div class="ruleSummary">'+button('siteChanges','SlidersHorizontal',counted(rules.length,'shared edit')+(!previewingSite()?' · Preview off':''),'historyLink')+button('system','ChevronRight','Edit system','historyLink')+'</div>'
}
document.addEventListener('focusin',e=>{if(e.target.matches('[data-sys],[data-system-color]'))systemUI.batch=uid()});
document.addEventListener('focusout',e=>{if(e.target.matches('[data-sys],[data-system-color]')){const el=e.target;
 if(el.getAttribute('aria-invalid')==='true'&&el.dataset.sys&&currentEntry()){
  el.value=valueFor(currentEntry(),el.dataset.sys);el.removeAttribute('aria-invalid');toast('Invalid value. Restored the last valid preview.')
 }
 if(!lastSaved)flush();systemUI.batch=null}});
document.addEventListener('input',e=>{
 const el=e.target;if(s.panel!=='system')return;
 if(el.id==='sysSearch'){systemUI.search=el.value;$('#systemRows').innerHTML=systemList(libraryEntries());return}
 if(el.id==='sysProgress'){const item=currentEntry();edit('systemPlay',{id:item.id,set:patched(item),progress:+el.value/100});return}
 const k=el.dataset.sys||el.dataset.systemColor;if(!k)return;
 if(el.dataset.systemColor)$('[data-sys="'+k+'"]').value=el.value.toUpperCase();
 updateLibrary(k,el.value,el)
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='sysGroup'){systemUI.group=el.value;showSystem()}
 if(el.id==='sysProperty'){
  systemUI.property=el.value;const item=currentEntry(),r=proposalFor(item);
  if(r)commitLibrary(s.rules.map(x=>x===r?{...x,property:el.value}:x))
 }
});
document.addEventListener('keydown',e=>{
 const el=e.target;if(!el.dataset.sys)return;
 if(e.key==='Enter'){el.blur();showSystem();return}
 const match=el.value.match(/^(-?[.\d]+)(px|rem|em|s|ms|%)?$/);
 if(!match||!['ArrowUp','ArrowDown'].includes(e.key))return;
 e.preventDefault();el.value=trimmed(+match[1]+(e.shiftKey?10:e.altKey?.1:1)*(e.key==='ArrowUp'?1:-1))+(match[2]||'');el.dispatchEvent(new Event('input',{bubbles:true}))
});
for(const event of ['pointerover','pointerout'])document.addEventListener(event,e=>{
 const row=e.target.closest('.systemRow');if(!row||row.contains(e.relatedTarget))return;
 focusSystem(event==='pointerover'?row.dataset.entry:null)
});
