const assert=require('node:assert/strict'),{initialState,reduce}=require('./Resources/Studio/state.js');
let s=initialState
const act=(type,args)=>s=reduce(s,{type,...args})
act("MODE",{mode:"design"});act("TOOL",{tool:"frame"})
act("PAGE",{url:"beanie://terrain"});assert.equal(s.tool,"select")
const commit=(value,batch)=>act("COMMIT",{batch,edits:[{op:{id:"button",value}}]})
commit(1,"a");commit(2,"b");commit(3,"b")
act("REPLY",{id:"button",update:o=>({...o,status:"acknowledged"})})
act("UNDO");assert.equal(s.ops[0].value,1);assert.equal(s.ops[0].status,"acknowledged")
act("REDO");assert.equal(s.ops[0].value,3)
act("UNDO");commit(4,"c");assert.equal(s.future.length,0)
assert.throws(()=>act("absent"))
console.log("Passed editor transitions, grouped undo, replies and redo")
