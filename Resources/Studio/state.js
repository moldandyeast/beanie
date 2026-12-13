'use strict';
// All editing transitions pass through reduce. Unhandled actions fail loudly.
const initialState={mutedSites:[],workspace:"audit",retestOf:null,runId:null,testGoal:"",testScreens:false,peek:false,rules:[],retarget:null,mode:'browse',theme:'system',tool:'select',recording:false,version:'after',navigation:'idle',page:'',selection:null,panel:'changes',layers:false,pins:true,motion:'playing',viewport:0,overlay:null,capture:null,audio:'idle',history:[],future:[],ops:[],pending:null};
function reduce(s,e){
 switch(e.type){
 case 'SITE_PREVIEW':return {...s,mutedSites:e.on?s.mutedSites.filter(v=>v!==e.site):[...new Set([...s.mutedSites,e.site])]};
 case 'WORKSPACE':return {...s,workspace:e.value,panel:'changes'};
 case 'TEST_DRAFT':return {...s,testGoal:e.goal,testScreens:e.screens};
 case 'TEST_VIEW':return {...s,workspace:'playtest',runId:e.id,retestOf:e.retestOf||null,testGoal:e.goal||'',testScreens:false,panel:'changes'};
 case 'AUDIT':return {...initialState,testGoal:e.goal||'',runId:e.runId||null,workspace:e.workspace||'audit',rules:e.rules||[],ops:e.ops,mode:'browse'};
 case 'RETARGET':return {...s,retarget:e.id};case 'NAVIGATE':return {...s,mode:s.mode==='pick'?'browse':s.mode,peek:false,retarget:null,navigation:'loading',selection:null,panel:s.panel==='system'?'system':'changes',pending:e.id||null};
 case 'PAGE':return {...s,mode:s.mode==='pick'?'browse':s.mode,peek:false,retarget:null,navigation:'ready',tool:'select',page:e.url,selection:null,panel:s.panel==='system'?'system':'changes',capture:null};
 case 'FAILED':return {...s,navigation:'failed',pending:null,capture:null};
 case 'THEME':return {...s,theme:e.theme};
 case 'TOOL':return {...s,tool:e.tool};
 case 'RECORD':return {...s,recording:e.on};
 case 'MODE':return {...s,peek:false,retarget:null,tool:'select',mode:e.mode,version:'after',panel:e.mode==='design'?'inspect':'changes',selection:null};
 case 'PEEK':return {...s,peek:!!e.on};
 case 'VERSION':return {...s,peek:false,version:e.version};
 case 'MOTION':return {...s,motion:s.motion==='playing'?'paused':'playing'};
 case 'PICK_STYLE':return {...s,mode:e.on?'pick':'browse',selection:null,peek:false,version:'after',panel:'system',tool:'select',retarget:null};
 case 'PANEL':return {...s,panel:e.value};
 case 'SELECT':return {...s,selection:e.value,pending:null,panel:s.mode==='design'?'inspect':'changes'};
 case 'LAYERS':return {...s,layers:!s.layers};
 case 'PINS':return {...s,pins:!s.pins};
 case 'VIEWPORT':return {...s,viewport:e.width};
 case 'DIALOG':return {...s,overlay:e.name};
 case 'SEED':return {...s,ops:e.ops};
 case 'AUDIO':return {...s,audio:e.phase};
 case 'UNLINK':{
  const apply=list=>list.map(o=>o.stepId===e.step?{...o,stepId:null}:o);
  const stack=history=>history.map(h=>({...h,ops:apply(h.ops)}));
  return {...s,ops:apply(s.ops),history:stack(s.history),future:stack(s.future)}
 }
 case 'LINK':case 'REPLY':{
  const apply=ops=>ops.map(o=>o.id===e.id?e.update(o):o);
  const stack=history=>history.map(h=>({...h,ops:apply(h.ops)}));
  return {...s,ops:apply(s.ops),history:stack(s.history),future:stack(s.future)}
 }
 case 'CAPTURE':return {...s,capture:e.id};
 case 'SYSTEM_EDIT':{
  const prev={rules:s.rules,ops:s.ops,batch:e.batch};
  const merged=e.batch&&s.history.at(-1)?.batch===e.batch;
  return {...s,version:'after',ops:e.ops||s.ops,rules:e.rules,history:merged?s.history:[...s.history.slice(-79),prev],future:[]}
 }
 case 'COMMIT':{
  let next=s.ops.slice();for(const edit of e.edits){
   const i=next.findIndex(op=>op.id===edit.op.id);
   if(edit.remove){if(i>=0)next.splice(i,1)}
   else if(i<0)next.push(edit.op);else next[i]=edit.op
  }
  const last=s.history.at(-1),merge=e.batch&&last?.batch===e.batch;
  return {...s,ops:next,history:merge?s.history:[...s.history.slice(-79),{ops:s.ops,rules:s.rules,batch:e.batch}],future:[]}
 }
 case 'UNDO':case 'REDO':{
  const undo=e.type==='UNDO',from=undo?'history':'future',to=undo?'future':'history',entry=s[from].at(-1);if(!entry)return s;
  const retain=s.mode==='design'&&s.panel==='inspect'&&s.selection&&(!s.selection.canvas||entry.ops.some(o=>o.id===s.selection.id));
  return {...s,peek:false,rules:entry.rules||[],ops:entry.ops,[from]:s[from].slice(0,-1),[to]:[...s[to],{ops:s.ops,rules:s.rules}],version:'after',selection:retain?s.selection:null,panel:retain?'inspect':s.panel==='system'?'system':'changes'}
 }
 default:throw Error('Unknown action '+e.type)
 }
}
if(typeof module!=='undefined')module.exports={reduce,initialState};
