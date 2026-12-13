export const pages=['beanie://terrain','beanie://terrain/collection']
export const labels=['Shop the drop','Back to home']
export const headlines=['Beyond the trail.','Trail gear.']
export const suggestions=['Shop trail gear','Back to Terrain']
export const fills=['#FFFFFF','#1C1D22','#245BFF','#B8AAFF','#FA7844','#FFDA65','#CAFF75']
export const ink=fill=>['#1C1D22','#245BFF'].includes(fill)?'#FFFFFF':'#151611'
export const initial=()=>({
  page:0,mode:'Design',panel:'Inspect',target:'button',screen:'edit',menu:false,
  split:.52,compareView:'After',history:[],future:[],running:false,events:[],path:[pages[0]],
  doc:{shared:true,text:[...labels],titles:[...headlines],family:'Original',scale:100,
    styles:[0,1].map(()=>({fill:fills[0],radius:28})),
    notes:[{author:'Maya',page:0,target:'button',note:'“Shop the drop” is vague. What’s behind this link?'}]}
})
export function change(s,action){
  const before=structuredClone(s.doc)
  action(s.doc)
  if(JSON.stringify(before)===JSON.stringify(s.doc))return
  s.history.push(before)
  if(s.history.length>70)s.history.shift()
  s.future=[]
}
export function undo(s,reverse=false){
  const [from,to]=reverse?[s.future,s.history]:[s.history,s.future]
  if(!from.length)return
  to.push(s.doc)
  s.doc=from.pop()
}
export function applyStyle(s,key,value){
  s.doc.styles.forEach((v,i)=>{if(s.doc.shared||i===s.page)v[key]=value})
}
export function record(s,action){
  if(s.running)s.events.push({action,page:pages[s.page],ms:Math.round(performance.now()-s.started)})
}
export function navigate(s,page){
  s.page=page;s.mode='Browse';s.target='button';s.path.push(pages[page])
  record(s,'Visit')
}
export function handoff(s){
  const edits=[],d=s.doc
  pages.forEach((url,i)=>{
    const {fill,radius}=d.styles[i],set={}
    if(d.text[i]!==labels[i])set.text=d.text[i]
    if(fill!==fills[0])set.backgroundColor=fill
    if(ink(fill)!==ink(fills[0]))set.color=ink(fill)
    if(radius!==28)set.borderRadius=radius+'px'
    if(Object.keys(set).length)edits.push({url,selector:'.shop',original:{text:labels[i],backgroundColor:fills[0],color:ink(fills[0]),borderRadius:'28px'},set})
    if(d.titles[i]!==headlines[i])edits.push({url,selector:'h1',original:{text:headlines[i]},set:{text:d.titles[i]}})
  })
  if(d.family!=='Original'||d.scale!==100)edits.push({scope:'Both pages',selector:'h1',original:{family:'Original',scale:100},set:{...(d.family!=='Original'?{family:d.family}:{}),...(d.scale!==100?{scale:d.scale}:{})}})
  const feedback=d.notes.map((n,i)=>({
    id:'note-'+(i+1),author:n.author,url:pages[n.page],selector:n.target==='button'?'.shop':'h1',note:n.note
  }))
  for(const edit of edits){
    edit.feedbackIds=feedback.filter(n=>n.selector===edit.selector&&(!edit.url||n.url===edit.url)).map(n=>n.id)
  }
  return {format:'beanie.web-demo',site:pages[0],path:s.path,events:s.events,
    feedback,sharedAppearance:s.doc.shared,edits}
}
export function brief(data){
  return ['Terrain · Design review',...data.feedback.map(n=>n.url+' · '+n.selector+' · '+n.author+'\n'+n.note),
    ...data.edits.map(e=>(e.url||e.scope)+' · '+e.selector+'\n'+Object.entries(e.set).map(([k,v])=>k+'   '+e.original[k]+' → '+v).join('\n')),
    ...data.events.map(e=>e.ms+' ms · '+e.action+' · '+e.page)].join('\n\n')
}
