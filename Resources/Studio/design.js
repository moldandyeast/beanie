'use strict';
const canvasTools=[['select','MousePointer2','Move · V'],['frame','Frame','Frame · F'],['rectangle','Square','Rectangle · R'],['ellipse','Circle','Ellipse · O'],['text','Type','Text · T'],['button','RectangleHorizontal','Button · B'],['pen','Pencil','Draw · P']];
function toolbox(){
 return `<div id="toolbox"><div class="row drawtools">${canvasTools.map(([k,i,label])=>button('tool',i,'','ib',label,'data-tool="'+k+'"')).join('')}<span class="sep"></span>${button('comment','MessageSquare','','ib','Comment')}</div><span class="hint" id="toolhint"></span></div>`
}
function renderTools(){
 const t=$('#toolbox');if(!t)return;
 t.hidden=s.mode!=='design'||s.version!=='after';
 $$('[data-tool]').forEach(n=>n.classList.toggle('on',n.dataset.tool===s.tool));
 $('#toolhint').textContent=s.tool==='select'?'Drag to move · Double-click text to edit':(s.tool==='text'?'Click to type':'Draw on the page · Esc to cancel');
 $('#toolhint').classList.toggle('retarget',!!s.retarget);if(s.retarget)$('#toolhint').innerHTML='Select a replacement · '+button('cancelRetarget','','Cancel','footlink');
 if(s.navigation==='ready')position()
}
function alignStrip(a){
 if(a.multi<2)return '';
 return '<div class="alignbar">'+['left','center','right','top','middle','bottom','horizontal','vertical'].map((k,i)=>button('align',['AlignHorizontalJustifyStart','AlignHorizontalJustifyCenter','AlignHorizontalJustifyEnd','AlignVerticalJustifyStart','AlignVerticalJustifyCenter','AlignVerticalJustifyEnd','AlignHorizontalSpaceBetween','AlignVerticalSpaceBetween'][i],'','ib',(i<6?'Align ':'Distribute ')+k,'data-axis="'+k+'" '+(a.multi<3&&i>=6?'disabled':''))).join('')+'</div>'
}
function layoutControls(title){
 if(title==='Layout')return `<div class="row flexBtns">${button('preset','MoveHorizontal','Row','btn small','','data-key="flex-direction" data-val="row"')}${button('preset','MoveVertical','Stack','btn small','','data-key="flex-direction" data-val="column"')}${button('preset','LayoutGrid','Grid','btn small','','data-key="display" data-val="grid"')}</div>`;
 if(title==='Typography')return '<div class="row flexBtns">'+['left','center','right','justify'].map((n,i)=>button('preset',['AlignLeft','AlignCenter','AlignRight','AlignJustify'][i],'','ib',n,'data-key="text-align" data-val="'+n+'"')).join('')+'</div>';
 return ''
}
let scrub=null;
document.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.scrubber');if(!handle)return;
 const input=handle.closest('.prop').querySelector('[data-prop]'),m=input.value.match(/^(-?[\d.]+)([a-z%]*)$/i);
 if(!m)return;
 e.preventDefault();handle.setPointerCapture(e.pointerId);batch=uid();scrub={x:e.clientX,y:e.clientY,n:+m[1],unit:m[2],input,k:input.dataset.prop};document.body.classList.add('scrubbing')
});
document.addEventListener('pointermove',e=>{
 if(!scrub)return;
 let {x,y,n,unit,input,k}=scrub,step=k==='opacity'?.01:e.shiftKey?10:e.altKey?.1:1;
 let v=+(n+(e.clientX-x-(e.clientY-y))*step).toFixed(2);
 if(!k.includes('margin')&&!['letter-spacing','rotate','z-index'].includes(k))v=Math.max(0,v);
 if(k==='opacity')v=Math.min(1,v);
 input.value=v+unit;updateField(k,input.value)
});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{scrub=null;document.body.classList.remove('scrubbing')});
function renderScan(m){
 const p=$('#panel');
 p.innerHTML=`<section class="task"><h3>Page review</h3><p>${m.rows.length} things to check</p><small>Checked ${m.total} elements at this width. Select a result to inspect it. These are review prompts, not compliance findings.</small>${button('scan','RotateCw','Run again','btn small')}</section>
 <div class="feed">${m.rows.map(r=>'<div class="reviewRow">'+button('finding','Scan',`<span><b>${esc(r.title)}</b><small>${esc(r.reason)}</small><small class="wrap">${esc(r.text||r.where)}</small></span>`,'action','','data-i="'+r.i+'"')+button('flagFinding','MessageSquare','','ib','Add a review note','data-i="'+r.i+'"')+'</div>').join('')||'<p class="muted">No flags in the inspected elements. Try the task with a keyboard and at a narrower width.</p>'}</div>`
}
function designAction(a,b){
 switch(a){
 case 'tool':edit('tool',{tool:b.dataset.tool});break;
 case 'align':edit('align',{key:b.dataset.axis});break;
 case 'preset':{const k=b.dataset.key;edit('set',{values:{...(k==='flex-direction'?{display:'flex'}:{}),[k]:b.dataset.val},source:'preset'});break}
 case 'scan':act('PANEL',{value:'scan'});side();break;
 case 'flagFinding':transition('comment');edit('finding',{i:+b.dataset.i,note:true});break;
 case 'finding':if(s.mode!=='design'||s.version==='before')transition('design');edit('finding',{i:+b.dataset.i});break;
 case 'inline':edit('inline');break;
 case 'theme':{const theme=s.theme==='system'?'light':s.theme==='light'?'dark':'system';act('THEME',{theme});applyTheme();break}
 default:panelAction(a,b)
 }
}
function applyTheme(){
 refreshView();
 post('theme',{value:s.theme});if(s.navigation==='ready')setTimeout(()=>requestLibrary(),250);if(s.selection)setTimeout(()=>edit('info'),180)
}
