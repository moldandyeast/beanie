'use strict';
// Site styling lives alongside component and page rules, with a separate preview switch.
const siteRuleID='site-appearance-v1';
const typefaces=[['Original',''],['Sans','system-ui, sans-serif'],['Serif','Georgia, serif'],['Mono','Menlo, monospace']];
const tints=[['Ochre','#D58B22'],['Coral','#E44B41'],['Rose','#DB3983'],['Violet','#8146E9'],['Blue','#285DFF'],['Sea','#008F95'],['Leaf','#448344']];
const siteRules=()=>s.rules.filter(r=>r.site===hostFor(s.page));
const appearance=()=>siteRules().find(r=>r.id===siteRuleID);
const themeFields=()=>appearance()?.set||{};
const previewingSite=()=>!s.mutedSites.includes(hostFor(s.page));
const themeKeys={family:'Typeface',scale:'Text scale',tint:'Tint',strength:'Mix',radius:'Corners'};
function ruleTitle(r){
 if(r.id===siteRuleID)return 'Site styles';
 if(r.kind==='component')return shortTitle(r);
 return r.label
}
function ruleValues(r){
 return Object.entries(r.set).map(([k,v])=>{
  if(r.kind==='theme')return (k==='family'?typefaces.find(t=>t[1]===v)?.[0]||v:k==='scale'?v+'% type':k==='strength'?v+'% tint':k==='radius'?v+' px corners':v);
  if(k==='display'&&v==='none')return 'Hidden';
  return (k==='value'?'':labelFor(k)+' ')+v
 }).join(' · ')
}
function stylesForSelection(a){
 if(!a?.systemIds?.length||a.canvas||a.multi>1)return '';
 const entries=libraryEntries().filter(e=>a.systemIds.includes(e.id));
 const section=entries.find(e=>e.kind==='component')||entries.find(e=>e.kind==='type')||entries.find(e=>e.kind==='color');
 if(!section)return '';
 const pages=new Set(section.pages.map(p=>p.url)).size;
 return button('sharedComponent','LayoutGrid','<span><b>Edit across site</b><small>'+esc(shortTitle(section))+' · '+counted(pages,'page')+'</small></span>'+ic('ChevronRight'),'editAcross','Open the shared style · applies to matching elements','data-entry="'+section.id+'"')
}
function themeSlider(key,label,value,min,max,unit){
 const formatted=value<0?'Auto':value+unit;
 return '<label class="themeSlider"><span>'+label+'</span><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step="1" value="'+value+'" data-theme-key="'+key+'" style="--pct:'+100*(value-min)/(max-min)+'%"><output>'+formatted+'</output></label>'
}
function appearanceControls(){
 const v=themeFields(),color=v.tint||'#285DFF';
 return '<div class="themeControls"><div class="themeLine"><b>Typography</b>'+button('libraryGroup','ChevronRight','Text styles','historyLink','Browse text styles','data-group="type"')+'</div>'+
 '<div class="fontTiles">'+typefaces.map(([name,font],i)=>button('siteFont','','<b style="font-family:'+esc(font||'-apple-system')+'">Aa</b><span>'+name+'</span>','fontTile',name,'data-font="'+i+'" aria-pressed="'+(font===(v.family||''))+'"')).join('')+'</div>'+
 themeSlider('scale','Text size',Number(v.scale||100),75,150,'%')+themeSlider('radius','Corners',Number(v.radius??-1),-1,40,' px')+
 '<div class="themeLine"><b>Color tint</b>'+button('libraryGroup','ChevronRight','Site colors','historyLink','Edit an exact color','data-group="color"')+'</div>'+
 '<div class="tintRow">'+button('siteColor','','<i></i>','tintNone','Clear tint','data-tint="" aria-pressed="'+!v.tint+'"')+
 tints.map(([name,c])=>button('siteColor','','<i style="background:'+c+'"></i>','tintDot',name,'data-tint="'+c+'" aria-pressed="'+(v.tint===c)+'"')).join('')+
 '<label class="customTint" title="Custom tint">'+ic('Plus')+'<input type="color" id="siteTint" aria-label="Custom tint" value="'+esc(color)+'"></label></div>'+
 themeSlider('strength','Intensity',Number(v.strength||0),0,45,'%')+'</div>'
}
function themeSummary(){
 const p=siteRules(),b=book(),site=hostFor(s.page),here=b.samples.find(n=>n.key===systemUI.sampleKey);
 const seen=new Set(b.samples.filter(n=>n.site===site).map(n=>n.url)).size;
 const host=site===demo?'Terrain':site.split('://').pop();
 return '<div class="siteHead"><div class="line"><strong class="clip" title="'+esc(site)+'">'+esc(host||'Site styles')+'</strong>'+
 button('sitePreview',previewingSite()?'Eye':'EyeOff',previewingSite()?'Preview on':'Preview off','previewSwitch','Toggle all shared styles for this site','aria-pressed="'+previewingSite()+'"'+(s.version==='before'?' disabled':''))+'</div>'+
 '<div class="themeLine">'+button('libraryHistory','GitBranch',counted(seen,'page')+' seen','historyLink','Page trail')+button('siteChanges','SlidersHorizontal',counted(p.length,'shared edit'),'historyLink','Manage these overrides')+button('siteCapture','Camera','','ib','Capture shared styles before and after',activeRules().length?'':'disabled')+'</div>'+
 (s.version==='before'?'<div class="siteNotice">Viewing original'+button('after','','Show edits','footlink')+'</div>':!previewingSite()?'<div class="siteNotice">Preview off. Editing a shared style turns it back on.</div>':'')+
 (here?.limited?'<small>Partial scan · '+here.inspected+' elements</small>':'')+'</div>'
}
function siteHome(){
 return themeSummary()+button('sitePick','MousePointer2','Pick from page','pickStyle','Click a page element to edit its shared styles')+appearanceControls()+'<div class="themeFooter">'+button('selectorRules','CodeXml',lastPreview?.page===s.page?'Review agent rules':'Selector rules','historyLink')+button('siteReset','Undo2','Reset styles','historyLink','Reset type, corners and tint',appearance()?'':'disabled')+'</div>'
}
function refreshStyleStatus(){
 const header=$('.siteHead');if(header)header.outerHTML=themeSummary();
 const reset=$('[data-a=siteReset]');if(reset)reset.disabled=!appearance();
 const tab=$('.jobSwitch [data-a=system]');if(tab)tab.classList.toggle('hasStyles',!!siteRules().length);
 const warning=$('.themeWarning');if(warning)warning.remove()
}
function adjustTheme(k,val,batch=null){
 const old=appearance(),next={...old?.set};
 if(k==='family'){if(!val)delete next.family;else next.family=val}
 if(k==='radius'){if(+val<0)delete next.radius;else next.radius=+val}
 if(k==='scale'){if(+val===100)delete next.scale;else next.scale=+val}
 if(k==='tint'){if(val){next.tint=val.toUpperCase();next.strength=next.strength||18}else{delete next.tint;delete next.strength}}
 if(k==='strength'){if(+val){next.strength=+val;next.tint=next.tint||$('#siteTint')?.value?.toUpperCase()||'#285DFF'}else{delete next.tint;delete next.strength}}
 const site=hostFor(s.page);
 const rule={id:siteRuleID,kind:'theme',engine:'appearance',label:'Site styles',site,page:null,original:{family:'computed',scale:100,radius:'computed',strength:0},set:next,observedOn:[...new Set(book().samples.filter(x=>x.site===site).map(x=>x.url))]};
 const rules=s.rules.filter(r=>r!==old);
 if(Object.keys(next).length)rules.push(rule);
 commitLibrary(rules,batch);
 refreshStyleStatus();
 for(const input of $$('[data-theme-key]')){
  const key=input.dataset.themeKey,n=next[key]??({radius:-1,scale:100,strength:0})[key];
  input.value=n;input.style.setProperty('--pct',100*(n-input.min)/(input.max-input.min)+'%');
  input.nextElementSibling.textContent=n<0?'Auto':n+(key==='radius'?' px':'%')
 }
 for(const tile of $$('[data-font]'))tile.setAttribute('aria-pressed',String((next.family||'')===typefaces[+tile.dataset.font][1]));
 for(const tile of $$('[data-tint]'))tile.setAttribute('aria-pressed',String((next.tint||'')===tile.dataset.tint));
 if($('#siteTint')&&next.tint)$('#siteTint').value=next.tint
}
function manageStyles(){
 const rules=siteRules();
 const rows=rules.map(r=>{
  const idx=s.rules.indexOf(r),data='data-rule="'+idx+'"';
  const pages=book().samples.filter(t=>t.site===r.site&&(!r.page||r.page===t.url)&&(r.kind==='theme'||t.entries.some(e=>e.id===r.id)||t.selectors?.some(e=>e.id===r.id&&e.uses)));
  const scope=r.page?'Page · '+pageName(r.page):'Site · '+counted(new Set(pages.map(q=>q.url)).size,'page')+' seen';
  return '<div class="overrideRow">'+button('siteEnable',r.disabled?'EyeOff':'Eye','','ib',r.disabled?'Enable rule':'Disable rule',data+' aria-pressed="'+!r.disabled+'"')+button('siteEdit','','<span><small>'+esc(scope)+'</small><b>'+esc(ruleTitle(r))+'</b><span>'+esc(ruleValues(r))+'</span></span>','overrideName','Edit this rule',data)+button('siteRemove','Trash2','','ib','Remove rule',data)+'</div>'
 }).join('');
 dialog('siteEdits','Shared edits','<small class="wrap">'+esc(hostFor(s.page))+' · Local to this project</small>'+(rows||'<p>Change a site style or shared component to see it here.</p>')+'<div class="line">'+button('siteJSON','Download','Site JSON','btn small')+button('siteShare','Send','Share system','btn dark small')+'</div>')
}
function siteAction(a,b){
 const t=systemUI,r=s.rules[+b?.dataset.rule];
 switch(a){
 case 'selectorRules':selectorDialog();break;
 case 'sitePromote':promoteStyle();break;
 case 'siteCapture':captureSite();break;
 case 'siteShare':shareSite();break;
 case 'siteViewPair':showSitePair(project.sitePairs?.find(p=>p.id===b.dataset.pair));break;
 case 'siteDropPair':project.sitePairs=(project.sitePairs||[]).filter(p=>p.id!==b.dataset.pair);store();close();showSystem();break;
 case 'siteJSON':download('beanie-site.json',JSON.stringify(siteDocument(),null,2));break;
 case 'sitePick':pickFromSite();break;
 case 'addressPreview':case 'sitePreview':act('SITE_PREVIEW',{site:hostFor(s.page),on:!previewingSite()});sync();showSystem();controls();break;
 case 'siteChanges':manageStyles();break;
 case 'siteReset':commitLibrary(s.rules.filter(f=>f!==appearance()));showSystem();break;
 case 'siteEnable':case 'siteRemove':
  if(!r||r.site!==hostFor(s.page))break;
  commitLibrary(a==='siteRemove'?s.rules.filter(x=>x!==r):s.rules.map(x=>x===r?{...x,disabled:!r.disabled}:x));
  side();manageStyles();break;
 case 'siteEdit':
  if(!r)break;close();
  if(r.page&&r.page!==s.page){libraryAction('libraryVisit',{dataset:{url:r.page}});break}
  if(r.kind==='selector'){selectorDialog(r);break}
  if(r.kind==='theme'){t.item=null;t.layer=false;t.group='all';t.search='';act('PANEL',{value:'system'});side();break}
  t.view='site';libraryAction('libraryOpen',{dataset:{entry:r.id,scope:r.page?'page':'site'}});break;
 case 'siteFont':adjustTheme('family',typefaces[+b.dataset.font][1]);break;
 case 'siteColor':adjustTheme('tint',b.dataset.tint);break;
 case 'sharedComponent':t.view='site';t.layer=false;t.picked=[b.dataset.entry,...(s.selection?.systemIds||[]).filter(id=>id!==b.dataset.entry)].slice(0,8);libraryAction('libraryOpen',b);break;
 case 'siteHide':{
  const e=currentEntry();if(!e||e.kind!=='component')break;
  const old=proposalFor(e),hidden=old?.set.display==='none';
  updateLibrary('display',hidden?'':'none',b);showSystem();break
 }
 default:return false
 }
 return true
}
document.addEventListener('input',e=>{
 const el=e.target;
 if(!el.matches('[data-theme-key],#siteTint'))return;
 el.dataset.batch??=uid();
 adjustTheme(el.dataset.themeKey||'tint',el.value,el.dataset.batch)
});
document.addEventListener('change',e=>{if(e.target.matches('[data-theme-key],#siteTint')){delete e.target.dataset.batch;flush()}});

function pickFromSite(){
 if(s.navigation!=='ready')return toast('Wait until the page is ready.');
 act('PICK_STYLE',{on:s.mode!=='pick'});
 systemUI.item=null;systemUI.picked=[];systemUI.group='all';systemUI.layer=false;
 sync(true);controls();side()
}
function stylePicked(ids){
 if(s.mode!=='pick')return;
 const entries=libraryEntries(),items=ids.map(id=>entries.find(e=>e.id===id)).filter(Boolean);
 if(!items.length&&ids.length)return toast('No shared style in this scan. Try a parent element or rescan.');
 act('PICK_STYLE',{on:false});sync(true);controls();
 systemUI.picked=items.map(e=>e.id);
 systemUI.view='site';
 if(!items.length){side();return}
 libraryAction('libraryOpen',{dataset:{entry:items[0].id}})
}
function relatedStyles(e){
 const ids=systemUI.picked||[];
 if(!ids.includes(e.id)||ids.length<2)return '';
 const entries=libraryEntries();
 return '<div class="pickedOptions">'+ids.map(id=>{
  const v=entries.find(x=>x.id===id);
  if(!v)return '';
  const label=({motion:'Motion',type:'Type',radius:'Corners',space:'Spacing',shadow:'Shadow',color:hexColor(v.label)})[v.kind]||shortTitle(v);
  return button('libraryOpen','',esc(label),'pickedOption',v.label,'aria-pressed="'+(e.id===id)+'" data-entry="'+v.id+'"')
 }).join('')+'</div>'
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&s.mode==='pick'&&!s.overlay){e.preventDefault();pickFromSite()}});

// A transfer is one history entry. Text, position, discussion and test references stay local.
function transferable(o,e){
 if(!o||o.kind==='comment'||o.layer||o.scope.kind!=='element'||e?.kind!=='component')return [];
 return editedFields(e).filter(k=>Object.hasOwn(o.set,k))
}
function promotionLink(e){
 if(!e||systemUI.detailScope!=='site'||!s.selection?.systemIds?.includes(e.id))return '';
 const keys=transferable(current(),e);
 if(!keys.length)return '';
 return '<div class="promoteCallout"><b>'+counted(keys.length,'local style')+' on this element</b><p>Local values take priority over the shared component.</p>'+button('sitePromote','ArrowUpRight','Use my edits across site','btn small')+'</div>'
}
function promoteStyle(){
 const o=current(),e=currentEntry(),keys=transferable(o,e);
 if(!keys.length||!s.selection?.systemIds.includes(e.id)||systemUI.detailScope!=='site')return;
 const prev=proposalFor(e),page=rulesFor(e).find(r=>r.page&&!r.disabled);
 const choices=keys.map(k=>'<label class="transferField"><input type="checkbox" checked value="'+esc(k)+'"><span><b>'+esc(labelFor(k))+'</b><small>'+esc(prev?.set[k]??e.values[k])+' → '+esc(o.set[k][1])+(page?.set[k]?' · Page override remains':'')+'</small></span></label>').join('');
 dialog('promote','Use edits across site?', '<h3 class="wrap">'+esc(shortTitle(e))+'</h3><p>'+esc(impactText(e,'site'))+'</p><div>'+choices+'</div><small>Moves the checked properties to the shared component. Existing page overrides stay in place. Copy and position stay local. Undo reverses this together.</small>','Apply to site',()=>{
  const keys=$$('.transferField input:checked').map(i=>i.value);
  if(!keys.length){$('.transferField input').focus();return}
  if(o!==current()||e.id!==systemUI.item||e.local===0){close();toast('Selection changed. Pick the element again.');return}
  const moved=new Set(keys),set={...prev?.set};
  for(const k of moved)set[k]=o.set[k][1];
  const rule={id:e.id,site:hostFor(s.page),page:null,kind:e.kind,label:e.label,engine:null,selector:e.selector,property:'',original:e.values,set,observedOn:[...new Set(e.pages.map(p=>p.url))],source:{operation:o.id,page:o.url,properties:keys}};
  const remaining=Object.fromEntries(Object.entries(o.set).filter(([k])=>!moved.has(k)));
  const linked=project.playtests?.some(t=>t.events.some(ev=>ev.issue===o.id||t.proposals?.includes(o.id)));
  const keep=Object.keys(remaining).length||o.text||o.note||o.audio||o.thread?.length||o.basedOn||linked;
  const residual={...o,set:remaining,sharedRule:e.id,checks:o.checks.filter(c=>!moved.has(c.prop)),
   rendered:Object.fromEntries(Object.entries(o.rendered||{}).filter(([k])=>!moved.has(k)))};
  if(!o.text&&!Object.keys(remaining).length){residual.kind='comment';residual.intent='question';residual.title='Moved to '+shortTitle(e)}
  const ops=s.ops.flatMap(n=>n!==o?[n]:keep?[residual]:[]);
  close();
  if(!previewingSite())act('SITE_PREVIEW',{site:hostFor(s.page),on:true});
  act('SYSTEM_EDIT',{rules:[...s.rules.filter(r=>r!==prev),rule],ops});
  act('MODE',{mode:'browse'});act('PANEL',{value:'system'});sync(true);store();side();controls();focusSystem(e.id);
  toast('Shared across this site · ⌘Z to undo')
 })
}

// Keep selector proposals in the same journal as visually edited styles.
function selectorDialog(existing){
 if(s.navigation!=='ready')return toast('Open a page first.');
 const page=s.page,site=hostFor(page);
 const seed=existing?[{selector:existing.selector,index:existing.index,set:existing.set}]:
  lastPreview?.page===page?lastPreview.rules:
  [{selector:s.selection?.anchor?.[0]?.value||(page.startsWith(demo)?'.shop':'h1'),set:{color:'#285DFF'}}];
 dialog('selectorRules',existing?'Edit selector rule':'Selector rules',
  '<p>Target elements with CSS selectors. Use one chain per rule or paste rule JSON.</p>'+
  '<div class="line"><strong>'+(lastPreview?.page===page&&!existing?'Latest agent preview':'Rules')+'</strong>'+
  button('copyRules','Copy','Copy JS','btn small')+'</div>'+
  '<textarea aria-label="Selector rules" spellcheck="false" rows="9" class="config" id="ruleSource"></textarea>'+
  '<small id="ruleCount" aria-live="polite"></small>'+
  '<small>.find() · .eq() · .css() · .text() · .hide() · .attr() · .addClass()</small>'+
  '<label class="line">Apply to <select id="ruleScope"><option value="page">This page</option><option value="site">Entire site</option></select></label>'+
  '<small class="wrap">'+esc(site)+' · Local preview · Undo with ⌘Z</small><span role="alert" class="red" id="ruleError"></span>',
  'Apply rules',()=>{
   try{
    if(page!==s.page||s.navigation!=='ready')throw Error('Page changed. Reopen this editor.');
    const rules=validated(),scope=$('#ruleScope').value==='page'?page:null;
    const changes=rules.map((r,i)=>({...r,id:!i&&existing?existing.id:'selector-'+uid(),site,page:scope,
     label:r.selector+(r.index===undefined?'':' ['+r.index+']'),kind:'selector',engine:'selector',original:{},observedOn:[]}));
    const next=existing?s.rules.flatMap(r=>r===existing?changes:[r]):[...s.rules,...changes];
    close();lastPreview=null;commitLibrary(next);side();toast('Rules applied · ⌘Z to undo')
   }catch(e){$('#ruleError').textContent=e.message}
  });
 const source=$('#ruleSource');
 source.value=Beanie.stringify(seed);
 if(existing&&!existing.page)$('#ruleScope').value='site';
 function validated(){
  const rules=Beanie.parse(source.value);
  for(const r of rules)Beanie.select(document,r);
  return rules
 }
 let timer;
 source.oninput=()=>{
  const ticket=uid();source.dataset.ticket=ticket;
  clearTimeout(timer);
  $('#ruleError').textContent='';$('#ruleCount').textContent='Checking matches…';
  timer=setTimeout(()=>{
   if(!source.isConnected)return;
   try{edit('selectorCheck',{ticket,rules:validated()})}
   catch(e){$('#ruleCount').textContent='';$('#ruleError').textContent=e.message}
  },160)
 };
 source.oninput();
 $('[data-a=copyRules]').onclick=()=>{
  try{post('copy',{text:Beanie.stringify(validated())});$('[data-a=copyRules]').textContent='Copied'}
  catch(e){$('#ruleError').textContent=e.message}
 }
}
