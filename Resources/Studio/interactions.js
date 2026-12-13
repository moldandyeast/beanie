'use strict';

function targetLabel(o){
 const label=o?.label||'';
 if(label&&label!==o.tag&&!/^(div|span|img|section|article|svg)([.#].*)?$/.test(label))return label;
 return o.neighborhood?.title||({img:'Image',svg:'Icon',div:'Container',span:'Text',a:'Link',button:'Button'})[o.tag]||o.tag||'Selected element'
}
function modeGuide(){
 if(s.version==='before')return '<div class="guide"><b>Original page</b>'+button('after','Eye','Show edits','footlink')+'</div>';
 if(s.mode==='comment')return '<div class="guide writing" data-guidance="comment">'+ic('MessageSquare')+'<span>Click an element to leave a comment.</span>'+button('browse','','Done','footlink')+'</div>';
 if(s.mode==='design')return '<div class="guide" data-guidance="design">'+ic('MousePointer2')+'<span>Click an element to edit it.</span>'+button('browse','','Done','footlink')+'</div>';
 return '<div class="guide" data-guidance="browse"><span>'+(s.recording?'Recording screens as you browse.':'Browse normally. Links are live.')+'</span>'+button('comment','MessageSquare','Add comment','footlink','Click a page element to comment · ⌘3')+'</div>'
}

function focusCard(id,fallback=0){
 const cards=$$('.card[data-id]');
 const row=cards.find(c=>c.dataset.id===id)||cards[Math.min(cards.length-1,Math.max(0,fallback))];
 if(!row){$('#reviewQuery')?.focus();return}
 row.focus({preventScroll:true});row.scrollIntoView({block:'nearest'})
}
function traceCard(card){
 const o=card&&byId(card.dataset.id);
 edit('trace',{id:o?.url===s.page?o.id:null})
}
for(const [start,end] of [['focusin','focusout'],['pointerover','pointerout']]){
 for(const type of [start,end])document.addEventListener(type,e=>{
  const card=e.target.closest('.card[data-id]');if(!card||card.contains(e.relatedTarget))return;
  traceCard(type===start?card:null)
 })
}
document.addEventListener('keydown',e=>{
 if(s.overlay||s.panel!=='changes'||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
 const t=e.target,cards=$$('.card[data-id]'),i=cards.indexOf(t);
 if(t.id==='reviewQuery'&&e.key==='ArrowDown'&&cards.length){e.preventDefault();focusCard(null);return}
 if(i<0)return;
 if(e.key==='Escape'||(i===0&&e.key==='ArrowUp')){e.preventDefault();$('#reviewQuery')?.focus();return}
 if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault();focusCard(null,e.key==='Home'?0:e.key==='End'?cards.length-1:i+(e.key==='ArrowDown'?1:-1));return
 }
 if(e.key.toLowerCase()==='r'&&!e.repeat){e.preventDefault();changeStatus(byId(t.dataset.id))}
});

// Compare without changing the persistent Before/After choice or moving the canvas.
function showOriginal(on){
 if(on===s.peek||on&&(s.version!=='after'||s.overlay||s.capture||s.navigation!=='ready'||s.mode!=='design'))return;
 act('PEEK',{on});edit('peek',{on});
 $('#stage')?.classList.toggle('peeking',on)
}
document.addEventListener('pointerdown',e=>{
 const peek=e.target.closest('[data-peek]');
 if(!peek||e.button!==0)return;
 e.preventDefault();peek.setPointerCapture(e.pointerId);showOriginal(true)
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,e=>{
 if(e.target.closest('[data-peek]'))showOriginal(false)
});
document.addEventListener('keydown',e=>{
 if(s.mode!=='design'||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||e.target.matches('input,textarea,select,[contenteditable=true]'))return;
 if(e.code==='Backslash'||e.target.matches('[data-peek]')&&[' ','Enter'].includes(e.key)){
  e.preventDefault();if(!e.repeat)showOriginal(true)
 }
});
document.addEventListener('keyup',e=>{if(s.peek&&['Backslash','Enter','Space'].includes(e.code))showOriginal(false)});
window.addEventListener('blur',()=>{if(s.peek)showOriginal(false)});

let noteBaseline=null;
function noteSnapshot(){
 const form=$('dialog.note form');
 if(!form)return null;
 return JSON.stringify([...[...form.querySelectorAll('input,textarea,select')].map(e=>e.type==='checkbox'?e.checked:e.value),$('.reactions .selected')?.dataset.k,voiceDraft])
}
function dismissDialog(){
 if(s.overlay!=='note'||s.audio==='idle'&&noteSnapshot()===noteBaseline){close();return}
 const footer=$('dialog.note .footer');
 if(footer.querySelector('.draftChoice')){finishDismiss('keepDraft');return}
 footer.insertAdjacentHTML('beforeend','<div class="draftChoice"><b>Discard your changes?</b><div class="row">'+button('keepDraft','','Keep editing','btn dark')+button('discardDraft','','Discard','btn clear red')+'</div></div>');
 footer.classList.add('confirming');$('[data-a=keepDraft]').focus()
}
function finishDismiss(action){
 if(action==='discardDraft'){close();return}
 $('.draftChoice')?.remove();$('dialog.note .footer')?.classList.remove('confirming');$('#note')?.focus()
}
