'use strict';
// Every attempt has its own events and optional pointer to a previous completed test.
const attemptById=id=>project.playtests?.find(r=>r.id===id);
const attemptNumber=r=>project.playtests.indexOf(r)+1;
const firstPage=r=>r?.events.find(e=>e.kind==='visit')?.url;
const screensOf=r=>new Set(r?.events.map(e=>e.screen).filter(Boolean));
const taskOutcome=r=>r.result?.outcome||'Unfinished';
function repeatTask(){
 const r=testView();if(!r?.result||inProgress())return;
 act('TEST_VIEW',{id:null,goal:r.goal,retestOf:r.id});side()
}
function startContext(){
 const prev=attemptById(s.retestOf);if(!prev)return '';
 const url=firstPage(prev),here=s.page===url;
 const available=url&&(!url.includes('#wh-state-')||addresses.has(url));
 return '<div class="retryContext"><strong>Test '+attemptNumber(prev)+' · '+esc(taskOutcome(prev))+'</strong><p>'+esc(prev.result.note||'Repeat the task to compare outcomes.')+'</p>'+
 (here?'<small>Same starting page</small>':'<small>Previous start · '+esc(stepLabel(url))+'</small>'+(available?button('returnStart','ArrowLeft','Open starting page','footlink'):'<small>Reopen the original page state in Browse.</small>'))+'</div>'
}
function runSummary(r){
 const visits=r.events.filter(e=>e.kind==='visit').length;
 const friction=r.events.filter(e=>e.signal==='stuck').length;
 const pins=r.events.filter(e=>e.issue&&byId(e.issue)).length;
 return {visits,friction,pins}
}
function outcomeBlock(r,name){
 const {friction,visits}=runSummary(r),ease=r.result?.ease;
 return '<div class="outcomeBlock"><small>'+name+'</small><strong class="'+(taskOutcome(r)==='Completed'?'complete':'')+'">'+esc(taskOutcome(r))+'</strong><span>'+counted(visits,'visit')+' · '+friction+' stuck</span><span>Ease '+(ease?ease+'/7':'unrated')+'</span></div>'
}
function scorecard(a,b){
 return '<div class="scorecard">'+outcomeBlock(a,'Original')+outcomeBlock(b,'Retest')+'</div>'+
 (firstPage(a)!==firstPage(b)?'<p class="startWarning">These attempts started on different pages.</p>':'')
}
function resultPanel(r,back){
 const prev=attemptById(r.retestOf);
 return '<div class="testResult">'+(prev?scorecard(prev,r):'<div class="outcomeLine"><b>'+esc(r.result.outcome)+'</b><small>'+counted(runSummary(r).visits,'visit')+(r.result.ease?' · Ease '+r.result.ease+'/7':'')+'</small></div>')+
 (r.result.note?'<p>'+esc(r.result.note)+'</p>':'')+
 '<div class="actionPair">'+(back||button('retest','RotateCw','Retest task','btn'))+button('oneTest','Send','Share results','btn dark')+'</div>'+
 '<div class="resultLinks">'+(back?'':button('anotherTest','Plus','New task','footlink'))+(prev?button('compareTests','Columns2','Compare tests','footlink'):'')+'</div></div>'
}
function markStuck(){
 const r=liveTest();if(!r||s.navigation!=='ready')return;
 addEvent(r,'moment',{signal:'stuck',text:'',id:uid()});store();changes();revealLast()
}
function momentDetail(r,e){
 if(!r||e?.kind!=='moment')return;
 const signal=e.signal==='stuck';
 dialog('moment',signal?'Where did you get stuck?':'Edit moment',
 '<small class="wrap">'+esc(stepLabel(e.url))+' · '+esc(when(e))+'</small>'+
 field('What happened?','momentText',e.text,'Describe what you expected…',true)+
 button('removeMoment','Trash2','Remove moment','footlink red'),'Save moment',()=>{
  const text=$('#momentText').value.trim();if(!text&&!signal){$('#momentText').focus();return}
  e.text=text;close();store();changes()
 });
 $('[data-a=removeMoment]').onclick=()=>dialog('confirm','Remove this moment?','<p>Other notes and screens will stay in this playtest.</p>','Remove moment',()=>{
  r.events=r.events.filter(v=>v!==e);close();store();changes()
 });
 $('#momentText').focus()
}
function liveControls(open){
 if(!open)return '<div class="runControls"><p>Page visits and automatic screenshots are paused.</p><div class="actionPair">'+button('resumeTest','Play','Resume','btn dark')+button('finishTest','Check','Finish test','btn')+'</div></div>';
 return '<div class="runControls"><div class="recordStrip"><span>'+ic(s.recording?'Camera':'Globe')+(s.recording?'Screens on':'Visits only')+'</span><span class="grow"></span>'+button('pauseTest','Pause','Pause','footlink')+button('finishTest','Check','Finish','btn small dark','Finish test')+'</div>'+
 '<div class="momentTools">'+button('stuck','TriangleAlert','Stuck','frictionBtn','Mark this moment without interrupting the test')+button('moment','Pencil','Note','', 'Note a moment')+button('comment','MessageSquare','Pin','', 'Pin to a page element')+'</div></div>'
}
function journeyEvents(r){
 let n=0,images=0;
 return r.events.map((e,j)=>{
 const data=eventData(e);if(!data)return '';
 const {step,i,issue,label}=data;
 const mark=e.signal==='stuck',visit=e.kind==='visit',moment=e.kind==='moment';
 const symbol=visit?String(++n).padStart(2,'0'):ic(issue?'MessageSquare':step?'Camera':mark?'TriangleAlert':moment?'Pencil':e.kind==='pause'?'Pause':'Play');
 const title=step?'Screen '+(++images)+' · '+step.label:issue?'#'+index(issue.id)+'  '+label:mark?(e.text||'I got stuck'):label;
 const seconds=Math.max(0,Math.floor((Date.parse(e.at)-Date.parse(r.startedAt))/1000));
 const stamp=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
 const inner='<span class="dotPoint">'+symbol+'</span><span class="eventBody"><b>'+esc(title)+'</b>'+(mark?'<small>'+(e.text?'Stuck':'Add details')+'</small>':'')+(step?'<img alt="Captured screen '+images+'" src="'+step.image+'">':'')+'</span><small class="when">'+esc(stamp)+'</small>';
 const cls='eventRow '+(visit?'visit':mark?'friction':step?'frameEvent':issue?'pinned':'');
 return issue?button('item','',inner,cls,'Review finding','data-id="'+issue.id+'"'):step?button('openScreen','',inner,cls,'Review screen','data-step="'+i+'"'):moment?button('editMoment','',inner,cls,'Edit this moment','data-event="'+j+'"'):'<div class="'+cls+'">'+inner+'</div>'
 }).join('')
}
function triageTabs(){
 if(!s.ops.length)return '';
 const opts=[['','All',s.ops.length],['attention','Friction',s.ops.filter(needsAttention).length],['edits','Edits',s.ops.filter(o=>o.kind!=='comment').length]];
 return '<div class="triage" aria-label="Finding filters">'+opts.map(([key,label,n])=>button('choose','',label+' <span>'+n+'</span>',key===filter?'current':'',key==='attention'?'Open confusion, drop-off and high priority findings':label,'aria-pressed="'+(key===filter)+'" data-filter="'+key+'"')).join('')+'</div>'
}
const needsAttention=o=>!closedItem(o)&&(urgent(o)||o.reaction==='lost'||o.reaction==='bail');
function comparisonLead(original,repeat,ops,featured){
 const source=ops.find(o=>o.id===featured?.basedOn);
 const observation=source?.note||original.events.find(e=>e.signal==='stuck'&&e.text)?.text;
 const proposal=featured?(featured.text?'<div class="copyChange"><del>'+esc(featured.text[0])+'</del>'+ic('ArrowRight')+'<ins>'+esc(featured.text[1])+'</ins></div>':diff(featured,true)):'';
 return '<header class="comparisonLead"><h1>'+esc(repeat.goal)+'</h1>'+scorecard(original,repeat)+
 (observation?'<p class="observation">'+esc(observation)+'</p>':'')+proposal+'</header>'+
 (featured&&shot(featured)?compareView(shot(featured),featured.id):'')
}
