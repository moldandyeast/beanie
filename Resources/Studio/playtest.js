'use strict';
let reviewQuery='';
const closedItem=o=>['dismissed','resolved'].includes(o.status);
const urgent=o=>['High','Blocking'].includes(o.priority);
function reviewItems(){
 const term=reviewQuery.trim().toLowerCase();
 return s.ops.filter(o=>{
  const matches=!filter||filter==='attention'&&needsAttention(o)||filter==='edits'&&o.kind!=='comment'||filter==='page'&&o.url===s.page||filter===o.kind||filter===o.reaction||
   filter==='scan'&&o.reviewPrompt||filter==='open'&&!closedItem(o)||filter==='closed'&&closedItem(o)||filter==='high'&&urgent(o)&&!closedItem(o)||
   filter==='detached'&&o.url===s.page&&detached.includes(o.id);
  return matches&&(!term||[o.title,o.note,o.label,o.author,o.section,o.neighborhood?.title,o.scope.selector,o.expected,o.url,o.status||'pending',o.priority,...(o.thread||[]).map(t=>t.body),...Object.keys(o.set)].join(' ').toLowerCase().includes(term))
 })
}
function taskActions(){
 const result=project.result;
 return project.task||result?'<div class="taskActions">'+button('result',result?'Check':'Target',esc(result?.outcome||'Log outcome'),'footlink')+'</div>':''
}
function reviewSearch(){
 if(!s.ops.length&&!reviewQuery)return '';
 const open=s.ops.filter(o=>!closedItem(o)).length;
 return '<div class="searchrow">'+ic('Search')+'<input type="search" aria-label="Search feedback" id="reviewQuery" placeholder="Search feedback" value="'+esc(reviewQuery)+'"><span>'+ (filter||reviewQuery?reviewItems().length+' found':open+' open')+'</span></div>'
}
function reviewBadge(o){
 if(closedItem(o))return button('resolve','Check',esc(o.status),'doneBadge','Reopen feedback');
 return (urgent(o)?'<small class="urgent">'+esc(o.priority)+'</small>':'')+button('resolve','Check','','ib mark','Mark resolved')
}
function reviewContext(o){
 const step=project.flow?.find(z=>z.id===o.stepId);
 const bits=[o.neighborhood?.title,step?.label,o.intent==='question'?'Question':'',o.expected?'Verify · '+o.expected:''].filter(Boolean);
 return bits.length?'<div class="reviewContext">'+esc(bits.join(' · '))+'</div>':''
}
function changeStatus(o){
 if(!o)return;
 const active=document.activeElement?.closest('.card'),position=$$('.card').indexOf(active);
 if(s.overlay)close();
 const status=closedItem(o)?'pending':'resolved';
 commit([{op:{...o,status}}]);sync();if(position>=0)focusCard(o.id,position);toast((status==='resolved'?'Resolved':'Reopened')+' #'+index(o.id)+' · ⌘Z to undo')
}
function editResult(){
 const r=project.result||{};
 const choices=['Completed','With help','Blocked','Abandoned'];
 dialog('outcome','Task outcome','<p class="wrap">'+esc(project.task||project.name)+'</p><label class="field">Result<select id="resultChoice">'+choices.map(t=>'<option '+(r.outcome===t?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
 field('What happened?','outcomeNote',r.note||'','Describe what helped or got in the way.',true)+
 '<label class="field">Ease of use<select id="ease"><option value="">Unrated</option>'+[1,2,3,4,5,6,7].map(n=>'<option value="'+n+'" '+(n===r.ease?'selected':'')+'>'+n+(n===1?' · Very difficult':n===7?' · Very easy':'')+'</option>').join('')+'</select></label>'+
 (project.result?button('clearResult','Trash2','Clear outcome','footlink red'):''),'Save outcome',()=>{
 project.result={outcome:$('#resultChoice').value,ease:Number($('#ease').value)||null,note:$('#outcomeNote').value.trim(),at:new Date().toISOString(),author:project.author};close();store();changes()
 })
}
function resultSummary(){
 const r=project.result;
 if(!r)return '';
 return '<section class="section"><h2>Task outcome</h2><b>'+esc(r.outcome)+(r.ease?' · Ease '+r.ease+'/7':'')+'</b><p class="note">'+esc(r.note)+'</p></section>'
}
document.addEventListener('input',e=>{
 if(e.target.id!=='reviewQuery')return;
 reviewQuery=e.target.value;const cursor=e.target.selectionStart;changes();
 $('#reviewQuery').focus({preventScroll:true});$('#reviewQuery').setSelectionRange(cursor,cursor)
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('.card')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
 if(s.overlay==='note'&&!$('[data-a=keepDraft]')&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();$('dialog form').requestSubmit()}
});
function startRetarget(o){
 close();transition('design');act('RETARGET',{id:o.id});renderTools();edit('retarget',{id:o.id})
}
function reviewReplacement(m){
 const old=byId(s.retarget);
 if(!old||old.id!==m.id||old.url!==s.page||!m.proposal)return;
 const proposal={...m.proposal,id:old.id,url:old.url};
 dialog('confirm','Move feedback here?', '<p class="wrap"><b>'+esc(old.label)+'</b> → <b>'+esc(proposal.label)+'</b></p><code class="wrap">'+esc(proposal.scope.selector)+'</code>'+diff(proposal)+'<small>The original note, issue ID and discussion will stay together. Capture a new comparison after moving.</small>','Move feedback',()=>{
  close();delete project.shots[old.id];commit([{op:proposal}]);sync(true);edit('select',{id:old.id})
 })
 act('RETARGET',{id:null});renderTools()
}
document.addEventListener('change',e=>{if(e.target.id==='intent')e.target.dataset.explicit='true'});
