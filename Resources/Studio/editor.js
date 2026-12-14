(()=>{
'use strict';
if(window!==top||globalThis.beanieCommand)return;
const send=data=>webkit.messageHandlers.editor.postMessage(data);
const fields='min-height max-height width height min-width max-width margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left gap display flex-direction align-items justify-content background-color color font-size font-weight font-family line-height letter-spacing text-align text-transform opacity border-radius border-width border-style border-color box-shadow overflow object-fit translate rotate z-index visibility flex-wrap font-style grid-template-columns'.split(' ');
const own=e=>[...e.classList].filter(c=>!/^(active|hover|focus|selected|open|is-|js-)/i.test(c));
const esc=CSS.escape;
const all=s=>{try{return [...document.querySelectorAll(s)].filter(e=>e!==host&&e!==document.documentElement)}catch{return []}};
const tag=e=>e.localName;
const name=e=>tag(e)+(e.id?'#'+e.id:own(e)[0]?'.'+own(e)[0]:'');
const txt=e=>e.matches('input,textarea,select,[contenteditable=true]')?'':(e.innerText||'').trim().replace(/\s+/g,' ').replace(/\S+@\S+\.\S+/g,'[email]').slice(0,125);
const direct=e=>[...e.childNodes].filter(n=>n.nodeType===3&&n.data.trim());
const copy=e=>direct(e).map(n=>n.data).join('\n');
const leaf=e=>!e.isContentEditable&&!e.closest('input,textarea,select,form [contenteditable],script,style,option')&&direct(e).length>0&&!copy(e).includes('@')&&copy(e).length<3000;
const rect=e=>e.getBoundingClientRect();
const vp=()=>({width:innerWidth,height:innerHeight,scrollX:Math.round(scrollX),scrollY:Math.round(scrollY),scheme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light',locale:navigator.language});
const css=e=>getComputedStyle(e);
const read=e=>{let s=css(e);return Object.fromEntries(fields.map(k=>[k,s.getPropertyValue(k)]))};
const rnd=n=>Math.round(n*100)/100;
function path(e,xpath=false){
 const parts=[];
 for(let n=e;n;n=n.parentElement){
  let t=tag(n);if(!xpath&&n.id&&all('#'+esc(n.id)).length===1){parts.unshift('#'+esc(n.id));break}
  const siblings=n.parentElement?[...n.parentElement.children].filter(c=>tag(c)===t):[n];
  let seg=xpath?t:esc(t);
  if(!xpath&&n.classList.length&&own(n)[0])seg+='.'+esc(own(n)[0]);
  if(siblings.length>1)seg+=xpath?'['+(siblings.indexOf(n)+1)+']':':nth-of-type('+(siblings.indexOf(n)+1)+')';
  parts.unshift(seg)
 }
 return xpath?'/'+parts.join('/'):parts.join(' > ')
}
function component(e){
 const p=e.parentElement,a=own(e)[0],b=p&&own(p)[0];
 const base=esc(tag(e))+(a?'.'+esc(a):'');
 if(a&&all(base).length>1)return base;
 return (b?'.'+esc(b):p?esc(tag(p)):'body')+' > '+base
}
function anchors(e){
 const r=rect(e);
 return [{type:'CssSelector',value:path(e)},{type:'TextQuoteSelector',exact:txt(e)},{type:'XPathSelector',value:path(e,true)},{type:'BoxSelector',x:rnd(r.x+scrollX),y:rnd(r.y+scrollY),w:rnd(r.width),h:rnd(r.height),vp:innerWidth}]
}
// An ordinal CSS path alone cannot identify a row after sorting.
function neighborhood(e){
 const block=e.parentElement?.closest('article,li,tr,[role=row],[role=listitem],[data-testid],.card,section');
 if(!block)return null;
 const heading=block.querySelector('h1,h2,h3,h4,h5,h6,[role=heading],th');
 const title=heading&&!e.contains(heading)?txt(heading):'';
 const key=(block.getAttribute('data-testid')||block.id||'').slice(0,100);
 return {tag:tag(block),title,key:key.includes('@')?'':key}
}
function context(e){
 const attrs={};
 for(let a of ['id','role','aria-label','data-testid','name','type'])if(e.hasAttribute(a)&&!e.getAttribute(a).includes('@'))attrs[a]=e.getAttribute(a).slice(0,100);
 return {label:txt(e)||name(e),tag:tag(e),neighborhood:neighborhood(e),section:name(e.closest('nav,main,header,section,article,footer,aside')||document.body),attributes:attrs,classes:own(e).slice(0,10),anchor:anchors(e)}
}
function authored(e){
 let rules=[],tokens={},seen=0;
 function walk(list,href){
  for(const r of list){if(++seen>7500)return;
   try{
    if(r.media&&!matchMedia(r.conditionText).matches)continue;
    if(r.cssRules)walk(r.cssRules,href);
    if(!r.selectorText||!r.style)continue;
    if(/^(html|:root)$/.test(r.selectorText))for(let prop of r.style){if(prop.startsWith('--')&&Object.keys(tokens).length<120){const value=r.style.getPropertyValue(prop).trim();if(value.length<50&&!/url|[<@]/i.test(value))tokens[value]=prop}}
    if(!e.matches(r.selectorText))continue;
    const decl=fields.filter(p=>r.style.getPropertyValue(p)).map(p=>p+': '+r.style.getPropertyValue(p)).filter(d=>!/url\(|[<>]/i.test(d));
    if(decl.length&&rules.length<25)rules.push({selector:r.selectorText.slice(0,350),decl:decl.join('; ').slice(0,900),href})
   }catch{}
  }
 }
 for(const sheet of document.styleSheets){try{if(!sheet.disabled)walk(sheet.cssRules,sheet.href?.startsWith('http')?sheet.href.split(/[?#]/)[0]:'inline')}catch{}}
 return {authored:rules,tokens}
}
let traced=null,peekKey=false,fixFor=null;let scopeChoice=false;let motion='playing',stopped=[],measure=false;let mode='browse',after=true,ops=[],chosen=null,current=null,hover=null,drag=null,compare=null,enabled=false,showPins=true,group=[],indices={},lastTree=[],masked=[],lastPage=location.href;
let touched=new Map(),refs=new Map();
const host=document.createElement('div');host.style.cssText='all:initial!important;pointer-events:none!important;display:block!important;position:fixed!important;inset:0!important;z-index:2147483647!important';
const shadow=host.attachShadow({mode:'closed'});document.documentElement.append(host);
const style=document.createElement('style');style.textContent=`
*{box-sizing:border-box;font:12px -apple-system,sans-serif}
.outline{position:absolute;outline:1.5px solid #3475ff;pointer-events:none;color:white}
.outline.muted{outline:1px dashed #488cff}
.label,.dims{position:absolute;white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis;background:#2360ff;padding:3px 6px;border-radius:4px;line-height:15px}
.label{top:-23px;left:-1px}.dims{top:calc(100% + 6px);left:50%;transform:translateX(-50%)}
.grip{position:absolute;width:9px;height:9px;background:white;border:1.5px solid #2461ff;pointer-events:auto;transform:translate(-50%,-50%)}
.pin{box-sizing:border-box;cursor:pointer;pointer-events:auto;position:absolute;display:grid;place-items:center;min-width:31px;height:31px;border:2px solid #fff;box-shadow:0 2px 6px #10183055;border-radius:50% 50% 50% 4px;color:white;background:#2c62ff;font-size:14px;font-weight:650;transform:translate(-15%,-88%)}
.pin.hi{outline:5px solid #699bff77;background:#1037c9}
`;try{const sheet=new CSSStyleSheet();sheet.replaceSync(style.textContent);shadow.adoptedStyleSheets=[sheet]}catch{shadow.append(style)};
const root=document.createElement('div');shadow.append(root);
// The page owns its DOM. Beanie's new layers and text editor live in a closed shadow tree.
const ink=document.createElement('div');shadow.insertBefore(ink,root);
const shapes=new Map();
let tool='select',gesture={phase:'idle'},inline=null,locked=false,flowRecording=false;
const uuid=()=>crypto.randomUUID?.()||'t'+Date.now().toString(36)+Math.random().toString(36).slice(2);
const tools=['select','frame','rectangle','ellipse','text','pen','button'];
function changeTool(t){
 if(!tools.includes(t))return;
 tool=t;gesture={phase:'idle'};draftLayer.replaceChildren();schedule();send({kind:'tool',tool})
}
const draftLayer=document.createElement('div');shadow.append(draftLayer);
function shapeBase(kind,w,h){
 let styles={position:'absolute',display:'flex',width:w+'px',height:h+'px',boxSizing:'border-box',margin:'0',padding:'0',border:'none',opacity:'1',font:'500 24px/1.2 -apple-system,sans-serif',alignItems:'center',justifyContent:'center',color:'#15171c',backgroundColor:'#d8dce6',borderRadius:'0px',whiteSpace:'pre-wrap',overflowWrap:'anywhere',pointerEvents:'auto',zIndex:'1'};
 if(kind==='button')Object.assign(styles,{backgroundColor:'#1a1b20',color:'#ffffff',borderRadius:'10px',fontSize:'16px',fontWeight:'600'});
 if(kind==='frame')Object.assign(styles,{backgroundColor:'#ffffff',border:'1px solid #d5d9df'});
 if(kind==='ellipse')styles.borderRadius='50%';
 if(kind==='pen'||kind==='text')styles.backgroundColor='transparent';
 if(kind==='pen')styles.color='#ff4134';
 if(kind==='text')Object.assign(styles,{justifyContent:'flex-start',textAlign:'left'});
 return styles
}
function construct(layer,id){
 let node=document.createElement('div');
 Object.assign(node.style,layer.style);
 node.dataset.layer=id;node.className='wh-'+layer.type;
 if(layer.text)node.textContent=layer.text;
 if(layer.type==='pen'){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),poly=document.createElementNS(ns,'polyline');
  for(const [k,v] of Object.entries({points:layer.points.map(p=>p.join(',')).join(' '),fill:'none',stroke:'currentColor','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round'}))poly.setAttribute(k,v);
  svg.setAttribute('viewBox','0 0 '+layer.w+' '+layer.h);svg.setAttribute('preserveAspectRatio','none');svg.style.cssText='width:100%;height:100%;overflow:visible;pointer-events:none';svg.append(poly);node.append(svg)
 }
 return node
}
function positionShapes(){
 ink.style.display=after&&!compare?.system?'block':'none';
 for(const item of ops){
  if(!item.layer)continue;
  const n=shapes.get(item.id);if(!n)continue;
  const l=item.layer;let x=l.x-(l.fixed?0:scrollX),y=l.y-(l.fixed?0:scrollY);
  if(l.relative){
   let target=resolveTarget(item);
   n.hidden=!target;n.style.display=target?(item.set.display?.[1]||l.style.display):'none';if(target){const b=rect(target);x=b.x+l.relative.x;y=b.y+l.relative.y}
  }
  n.style.left=x+'px';n.style.top=y+'px';n.style.pointerEvents=mode==='browse'||!after?'none':'auto'
 }
}
function reconcile(){
 const ids=new Set(ops.filter(o=>o.layer).map(o=>o.id));
 for(const [id,n] of shapes)if(!ids.has(id)){n.remove();shapes.delete(id)}
 for(const op of ops){
  if(!op.layer||shapes.has(op.id))continue;
  const el=construct(op.layer,op.id);shapes.set(op.id,el);ink.append(el)
 }
 positionShapes()
}
function beginShape(e){
 const x=e.clientX,y=e.clientY;
 let anchor=hit(e);if(!anchor||anchor.dataset?.layer||anchor===document.documentElement)anchor=document.body;
 gesture={phase:'drawing',tool,x,y,xx:x,yy:y,points:[[x,y]],anchor};hover=null;chosen=null;group=[];current=null;draw()
}
function layerSpec(g,final){
 let x=Math.min(g.x,g.xx),y=Math.min(g.y,g.yy),w=Math.abs(g.x-g.xx),h=Math.abs(g.y-g.yy);
 const type=g.tool;let points=[];
 if(type==='pen'){
  const xs=g.points.map(p=>p[0]),ys=g.points.map(p=>p[1]);x=Math.min(...xs)-2;y=Math.min(...ys)-2;w=Math.max(...xs)-x+2;h=Math.max(...ys)-y+2;
  points=g.points.map(([a,b])=>[rnd(a-x),rnd(b-y)])
 }else if(final&&w<4&&h<4){w=type==='text'?220:type==='button'?156:126;h=type==='text'?42:type==='button'?48:100}
 w=Math.max(w,4);h=Math.max(h,4);
 let layer={type,x,y,w,h,points,style:shapeBase(type,w,h),text:type==='button'?'Button':type==='text'?'Type here':''};
 if(final){
  const b=rect(g.anchor);
  layer.relative={x:rnd(x-b.x),y:rnd(y-b.y)};
  layer.fixed=css(g.anchor).position==='fixed';
  if(!layer.fixed){layer.x+=scrollX;layer.y+=scrollY}
 }
 return layer
}
function drawShape(e){
 let g=gesture;g.xx=e.clientX;g.yy=e.clientY;
 if(e.shiftKey&&g.tool!=='pen')g.yy=g.y+Math.sign(g.yy-g.y||1)*Math.abs(g.xx-g.x);
 if(g.points.length<2000)g.points.push([g.xx,g.yy]);
 const spec=layerSpec(g,false),n=construct(spec,'draft');
 Object.assign(n.style,{left:spec.x+'px',top:spec.y+'px',pointerEvents:'none',outline:'1px solid #2c66ff',opacity:'.85'});
 draftLayer.replaceChildren(n)
}
function endShape(){
 const g=gesture,layer=layerSpec(g,true);
 const op=newOp(g.anchor);op.layer=layer;op.kind='insert';op.scope={kind:'canvas',selector:op.anchor[0].value,count:1,media:null};op.title='Add '+layer.type;op.label=layer.type;op.intent='change';
 op.checks=[{prop:'layer',equals:layer.type,relativeTo:op.scope.selector}];
 ops.push(op);refs.set(op.id,g.anchor);changeTool('select');apply();send({kind:'commit',op,remove:false,source:'insert'});
 select(shapes.get(op.id),op.id);if(layer.type==='text')startInline()
}
function startInline(){
 if(inline||!chosen||!leaf(chosen))return;
 const b=rect(chosen),s=css(chosen),area=document.createElement('textarea');
 inline=area;area.value=copy(chosen);const bg=s.backgroundColor;
 Object.assign(area.style,{position:'fixed',left:Math.max(0,b.left)+'px',top:Math.max(0,b.top)+'px',width:Math.max(90,b.width)+'px',height:Math.max(36,b.height)+'px',resize:'none',border:'0px',boxShadow:'0 0 0 2px #2861ff',borderRadius:s.borderRadius,background:bg==='rgba(0, 0, 0, 0)'?'#ffffff':bg,color:bg==='rgba(0, 0, 0, 0)'?'#151619':s.color,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,textAlign:s.textAlign,padding:s.padding,pointerEvents:'auto',zIndex:9,outline:'none'});
 shadow.append(area);
 function finish(save){if(inline!==area)return;inline=null;area.remove();if(save&&chosen&&area.value!==copy(chosen))edit({text:area.value},undefined,null,'inline')}
 area.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'||e.key==='Enter'&&!e.shiftKey){e.preventDefault();finish(e.key==='Enter')}});
 area.onblur=()=>finish(true);area.focus();area.select()
}
function align(key){
 if(group.length<2){
  if(!chosen)return;
  const r=rect(chosen),p=parentRect(chosen),[x,y]=translate(chosen);
  const nx=x+(({left:p.x,center:p.x+(p.width-r.width)/2,right:p.x+p.width-r.width})[key]??r.x)-r.x;
  const ny=y+(({top:p.y,middle:p.y+(p.height-r.height)/2,bottom:p.y+p.height-r.height})[key]??r.y)-r.y;
  edit({translate:rnd(nx)+'px '+rnd(ny)+'px',...(css(chosen).display==='inline'?{display:'inline-block'}:{})},undefined,null,'align');return
 }
 const items=group.map(e=>({e,r:rect(e),t:translate(e)}));
 const horizontal=['left','center','right','horizontal'].includes(key);
 const p=horizontal?'x':'y',size=horizontal?'width':'height';
 items.sort((a,b)=>a.r[p]-b.r[p]);
 const lo=items[0].r[p],hi=Math.max(...items.map(a=>a.r[p]+a.r[size]));
 const gap=(hi-lo-items.reduce((x,a)=>x+a.r[size],0))/(items.length-1);
 let cursor=lo,edits=[];
 for(const a of items){
  let to=['left','top'].includes(key)?lo:['right','bottom'].includes(key)?hi-a.r[size]:['center','middle'].includes(key)?(lo+hi-a.r[size])/2:cursor;
  cursor+=a.r[size]+gap;
  const offset=rnd(to-a.r[p]);if(!offset)continue;
  let op=ops.find(o=>match(o)===a.e&&o.kind!=='comment');
  if(!op){op=newOp(a.e);ops.push(op);refs.set(op.id,a.e)}
  if(a.e===chosen)current=op.id;
  a.t[horizontal?0:1]+=offset;op.set.translate=[op.set.translate?.[0]??css(a.e).translate,a.t.map(v=>rnd(v)+'px').join(' ')];
  if(css(a.e).display==='inline')op.set.display=['inline','inline-block'];
  updateChecks(op);edits.push({op})
 }
 if(edits.length){apply();send({kind:'batch',edits,source:'align'});info()}
}
function contrast(e){
 function lum(rgb){const components=rgb.match(/[\d.]+/g);if(!components||components.length!==3||!rgb.startsWith('rgb('))return null;
 const v=components.map(x=>+x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722}
 const text=lum(css(e).color);if(text===null)return null;
 for(let p=e;p;p=p.parentElement){
  const st=css(p);if(st.backgroundImage!=='none'||st.opacity!=='1')return null;
  let color=st.backgroundColor;if(color==='rgba(0, 0, 0, 0)')continue;
  const l=lum(color);if(l===null)return null;
  return rnd((Math.max(l,text)+.05)/(Math.min(l,text)+.05))
 }return null
}
let scanned=[],scanRows=[];
function scan(){
 let rows=[];scanned=[];scanRows=rows;
 const items=all('button,a,input,select,textarea,img,h1,h2,h3,p,label,span,[role="button"]').slice(0,1500);
 const issue=(el,title,reason)=>{if(rows.length>=120)return;const i=scanned.push(el)-1;rows.push({i,title,reason,where:name(el),text:txt(el).slice(0,72)})};
 for(const n of items){
  let r=rect(n),c=css(n);if(!r.width||!r.height||c.visibility==='hidden')continue;
  if(n.matches('input:not([type=hidden],[type=button],[type=submit],[type=reset],[type=image]),textarea,select')&&!n.labels?.length&&!n.getAttribute('aria-label')?.trim()&&!n.getAttribute('aria-labelledby')?.split(/\s+/).some(id=>document.getElementById(id)?.textContent?.trim())&&!n.title)issue(n,'Check the form label','No associated label found. Confirm the field has a meaningful name.');
  if(n.tabIndex>0)issue(n,'Check focus order','Positive tabindex '+n.tabIndex+' can change the order when tabbing. Try the task with a keyboard.');
  if(n.matches('img:not([alt])'))issue(n,'Missing alt attribute','Check whether this image needs a description or an empty alt.');
  if(n.matches('button,[role=button],a[href]')&&!txt(n)&&!n.hasAttribute('aria-label')&&!n.hasAttribute('aria-labelledby')&&!n.querySelector('img[alt],title')&&!n.title)issue(n,'Check the accessible name','No obvious text label found.');
  if(n.matches('button,[role=button],a[href],input,select')&&(r.width<24||r.height<24))issue(n,'Small pointer target',Math.round(r.width)+' × '+Math.round(r.height)+' px. Check spacing and alternatives.');
  if(leaf(n)){const ratio=contrast(n),font=parseFloat(c.fontSize);if(ratio&&ratio<((font>=24||(font>=18.67&&+c.fontWeight>=700))?3:4.5))issue(n,'Check text contrast',ratio+':1 against the nearest solid background.')}
  if(r.right>innerWidth+3&&r.left<innerWidth&&r.left>0)issue(n,'Possible overflow','Extends '+Math.round(r.right-innerWidth)+' px beyond the right edge.')
 }
 send({kind:'scan',rows,total:items.length})
}

function resolveTarget(op){
 const kept=refs.get(op.id);
 if(kept?.isConnected)return kept;
 refs.delete(op.id);
 const id=op.attributes?.id, test=op.attributes?.['data-testid'],quote=op.anchor[1].exact;
 const old=op.neighborhood;
 const same=e=>{
  if(!e||tag(e)!==op.tag)return false;
  if(test&&e.getAttribute('data-testid')!==test)return false;
  if(id&&e.id!==id)return false;
  if(old?.key||old?.title){
   const area=neighborhood(e);
   if(!area||old.key&&old.key!==area.key||old.title&&old.title!==area.title)return false
  }
  if(id||test)return true;
  if(op.attributes?.['aria-label']&&e.getAttribute('aria-label')!==op.attributes['aria-label'])return false;
  if(quote)return txt(e)===quote||!!op.text&&copy(e)===op.text[1];
  return !op.classes?.length||op.classes.some(c=>e.classList.contains(c))
 };
 const sel=op.anchor[0].value;
 let e=all(sel)[0];
 if(!same(e)){
  if(!id&&!test&&!quote&&!old?.title&&!old?.key)return null;
  let candidates=all(esc(op.tag)).filter(same);
  if(candidates.length!==1)return null;
  e=candidates[0]
 }
 refs.set(op.id,e);return e
}
function match(op){return op.layer?shapes.get(op.id):resolveTarget(op)}
let lastDetached='';
function publishStatus(force=false){
 const detached=ops.filter(o=>!resolveTarget(o)).map(o=>o.id);
 const signature=detached.join('|');
 if(force||signature!==lastDetached)send({kind:'status',detached,viewport:vp()});
 lastDetached=signature
}
function members(op){
 const one=match(op);if(!one)return [];
 if(op.scope.kind!=='component')return [one];
 return [...new Set([one,...all(op.scope.selector)])].slice(0,500)
}
// Only settle CSS transitions on properties directly written or restored by the editor.
// Site keyframes, playback controls and unrelated hover effects keep their own clocks.
const previewChanges=new Map();
function markPreview(e,prop){
 if(!previewChanges.has(e))previewChanges.set(e,new Set());
 previewChanges.get(e).add(prop)
}
function settlePreview(){
 if(!previewChanges.size)return;
 for(const a of document.getAnimations()){
  const prop=a.transitionProperty;
  if(!prop)continue;
  const keys=previewChanges.get(a.effect?.target);
  if(!keys||!keys.has(prop)&&!([...keys].some(k=>prop.startsWith(k+'-'))))continue;
  try{a.finish()}catch{}
 }
 previewChanges.clear()
}
const attrUndo=[];
function restore(){
 while(attrUndo.length)attrUndo.pop()();
 for(const [e,o] of touched){
  for(const [prop,[val,priority,written]] of Object.entries(o.style))if(e.style.getPropertyValue(prop)===written&&e.style.getPropertyPriority(prop)==='important'){markPreview(e,prop);e.style.setProperty(prop,val,priority)}
  for(const [n,v,after] of o.original||[])if(n.parentNode===e&&n.data===after)n.data=v
 }
 touched.clear()
}
function write(e,key,value){
 if(!touched.has(e))touched.set(e,{style:{}});
 const t=touched.get(e);
 if(key==='text'){
  if(!leaf(e)&&!t.original)return;
  let nodes=direct(e),parts=value.split('\n');
  if(!t.original)t.original=nodes.map(n=>[n,n.data]);
  t.original.forEach((entry,i)=>entry[2]=i===t.original.length-1?parts.slice(i).join('\n'):parts[i]||'');
  for(const [n,old,next] of t.original)if(n.data!==next)n.data=next;
  return
 }
 if((!fields.includes(key)&&!/^--[a-zA-Z0-9_-]+$/.test(key))||typeof value!=='string'||/url\s*\(|[{};<>]/i.test(value))return;
 if(!(key in t.style))t.style[key]=[e.style.getPropertyValue(key),e.style.getPropertyPriority(key)];
 markPreview(e,key);e.style.setProperty(key,value,'important');t.style[key][2]=e.style.getPropertyValue(key)
}
function put(op,e){
 for(const [key,pair] of Object.entries(op.set))write(e,key,pair[1]);
 if(op.text)write(e,'text',op.text[1])
}
function apply(){
 restore();reconcile();applyLibrary();
 if(after&&!compare?.system)for(const op of ops)for(const e of members(op))put(op,e);
 settlePreview();observer.takeRecords();collect.watch?.takeRecords();schedule()
}
function baseStyles(e){
 const s=css(e);return Object.fromEntries(['font-family','font-size','font-weight','line-height','color','background-color','border-radius','padding','display','gap'].map(k=>[k,s.getPropertyValue(k)]))
}
function newOp(e){
 const c=context(e);
 return {id:crypto.randomUUID?.()||'t'+Date.now().toString(36)+Math.random().toString(36).slice(2),...c,...authored(e),contrastBefore:contrast(e),computed:baseStyles(e),kind:'style',title:c.label.slice(0,68),note:'',scope:{kind:'element',selector:c.anchor[0].value,count:1,media:null},set:{},text:null,checks:[],viewport:vp(),at:new Date().toISOString(),point:{x:.83,y:.28}}
}
function updateChecks(op){
 const key=op.scope.selector;
 op.checks=Object.entries(op.set).map(([prop,pair])=>({selector:key,every:op.scope.kind==='component',prop,equals:pair[1]}));
 if(op.text)op.checks.push({selector:key,every:op.scope.kind==='component',prop:'ownText',equals:op.text[1]});if(op.layer)op.checks.push({prop:'layer',equals:op.layer.type,relativeTo:key});
 if(op.kind!=='comment'&&op.title===op.label.slice(0,68)&&op.text)op.title='Update “'+op.label.slice(0,48)+'”';op.kind=op.layer?'insert':op.text?'text':op.set.visibility?'visibility':Object.keys(op.set).length?'style':'comment'
}
function edit(values,scope,meta,source='field'){
 if(!chosen||!after||compare)return;
 if(group.length>1&&values&&!meta){
  const first=chosen,edits=[];
  for(const e of group){
   let op=ops.find(o=>match(o)===e&&o.kind!=='comment');
   if(!op){op=newOp(e);ops.push(op);refs.set(op.id,e)}
   if(e===first)current=op.id;
   const before=read(e);
   for(const [k,v] of Object.entries(values)){
    if(!fields.includes(k)||/url\s*\(|[{};<>]/i.test(v))continue;
    const origin=op.set[k]?.[0]??before[k];
    if(!v||origin===v)delete op.set[k];else if(CSS.supports(k,v))op.set[k]=[origin,v]
   }
   updateChecks(op);const remove=!op.layer&&!op.note&&!op.audio&&!op.text&&!Object.keys(op.set).length;
   if(remove)ops=ops.filter(item=>item!==op);
   edits.push({op,remove})
  }
  apply();send({kind:'batch',edits,source});if(source!=='field')info();return
 }
 let e=chosen,op=ops.find(o=>o.id===current);
 if(scope!==undefined)scopeChoice=scope;
 if(!op&&scope!==undefined&&!values&&!meta)return;
 if(!op){op=newOp(e);if(fixFor)op.basedOn=fixFor;ops.push(op);refs.set(op.id,e);current=op.id;if(scopeChoice)scope=true}
 let before=read(e);
 if(scope!==undefined){
  const selector=scope?component(e):op.anchor[0].value;
  if(scope&&all(selector).length>500){send({kind:'warning',text:'More than 500 matches. Select a smaller group.'});scopeChoice=false;info();return}
  if(scope){op.members=all(selector).slice(0,500).map(n=>({selector:path(n),before:baseStyles(n)}))}else delete op.members;
  op.scope={kind:scope?'component':'element',selector,count:scope?all(selector).length:1,media:null}
 }
 if(meta){if(meta.reviewPrompt)op.reviewPrompt=meta.reviewPrompt;op.note=meta.note;op.title=meta.title||op.label;op.reaction=meta.reaction;op.priority=meta.priority;op.stepId=meta.stepId;op.expected=meta.expected;op.intent=meta.intent;op.audio=meta.audio;op.status=meta.status;if(meta.point)op.point=meta.point}
 for(const [k,v] of Object.entries(values||{})){
  if(k==='text'){
   if(!op.text&&!leaf(e))continue;
   const orig=op.text?.[0]??copy(e);
   op.text=v===null||orig===v?null:[orig,v];continue
  }
  if(!fields.includes(k))continue;
  const orig=op.set[k]?.[0]??before[k];
  if(v===null||v===''||orig===v){delete op.set[k];continue}
  if(!CSS.supports(k,v)||/url\s*\(|[{};<>]/i.test(v))continue;
  op.set[k]=[orig,v]
 }
 updateChecks(op);
 const remove=!op.layer&&!op.note&&!op.audio&&!op.text&&!Object.keys(op.set).length;
 if(remove){ops=ops.filter(o=>o!==op);current=null}
 apply();op.contrastAfter=contrast(e);op.rendered=Object.fromEntries(Object.keys(op.set).map(k=>[k,css(e).getPropertyValue(k)]));send({kind:'commit',op,remove,source});if(source!=='field')info()
}
function palette(){
 let list=new Set();
 for(const n of all('body,h1,h2,p,a,nav,button,header,footer,main').slice(0,40)){
  const s=css(n);for(const v of [s.color,s.backgroundColor]){
   if(!v.startsWith('rgb('))continue;
   list.add('#'+v.match(/\d+/g).map(x=>Number(x).toString(16).padStart(2,'0')).join(''))
  }
 }
 return [...list].slice(0,5)
}
function parentRect(e){return e.parentElement&&e.getRootNode()===document?rect(e.parentElement):{x:0,y:0,width:innerWidth,height:innerHeight}}
function info(focus=''){
 if(!chosen)return;
 const e=chosen,comp=component(e),op=ops.find(o=>o.id===current),r=rect(e);
 const p=parentRect(e);send({kind:'selected',fixFor,role:(e.getAttribute('role')||'').slice(0,40),systemIds:[...collect.matches].filter(([,uses])=>uses.has(e)).map(([id])=>id),position:[rnd(r.x-p.x),rnd(r.y-p.y)],offset:translate(e),palette:palette(),scopeChoice,multi:group.length>1?group.length:0,name:op?.layer?.type||name(e),label:txt(e),selector:op?.layer?'Canvas · '+op.scope.selector:path(e),styles:read(e),ratio:contrast(e),canvas:!!op?.layer,text:op?.text?.[1]??(leaf(e)?copy(e):null),count:op?.layer?1:all(comp).length,comp,id:current,focus,box:[rnd(r.width),rnd(r.height)],parent:e.parentElement!==document.documentElement})
}
function select(e,id,focus='',scroll=false){
 if(!e||!e.isConnected||e===host||e===document.documentElement)return;
 fixFor=null;scopeChoice=false;group=[];chosen=e;current=id===undefined?ops.find(o=>match(o)===e&&(mode!=='design'||o.kind!=='comment'))?.id||null:id;
 hover=null;
 if(scroll)e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
 info(focus);schedule()
}
function block(node,klass,x,y){
 const el=document.createElement('div');el.className=klass;el.style.position='absolute';el.style.left=x+'px';el.style.top=y+'px';node.append(el);return el
}
function spacing(r,node){
 if(r.width<36||r.height<22)return;
 const s=css(node),w=r.width,h=r.height;
 const bar=(prop,x,y,vertical)=>{
  const n=block(root,'',x,y),p=parseFloat(s.getPropertyValue(prop))||0;
  n.dataset.space=prop;n.dataset.vertical=vertical?'y':'x';
  Object.assign(n.style,{background:'#eb398a',width:vertical?'19px':'6px',height:vertical?'6px':'19px',transform:'translate(-50%,-50%)',boxShadow:'0 0 0 1px white',cursor:vertical?'ns-resize':'ew-resize',pointerEvents:'auto',borderRadius:'4px'});
  n.title=prop+' · '+rnd(p)+'px';
  if(drag?.space===prop){const a=block(root,'label',x+9,y-18);a.textContent=rnd(p)+'px';a.style.background='#d42673'}
 };
 bar('padding-left',r.x+Math.max(8,parseFloat(s.paddingLeft)/2),r.y+h/2,false);
 bar('padding-right',r.right-Math.max(8,parseFloat(s.paddingRight)/2),r.y+h/2,false);
 bar('padding-top',r.x+w/2,r.y+Math.max(8,parseFloat(s.paddingTop)/2),true);
 bar('padding-bottom',r.x+w/2,r.bottom-Math.max(8,parseFloat(s.paddingBottom)/2),true);
 if(/flex|grid/.test(s.display)&&node.children.length>=2){
  const first=rect(node.children[0]),second=rect(node.children[1]);
  if(second.x>=first.right)bar('gap',(second.x+first.right)/2,first.y+first.height/2,false);
  else if(second.y>=first.bottom)bar('gap',first.x+first.width/2,(first.bottom+second.y)/2,true)
 }
}
function snapToParent(dx,dy){
 const p=parentRect(chosen),r=drag.box;
 drag.guides=[];
 function axis(key,size,d){
  const stops=[0,.5,1].map(f=>p[key]+p[size]*f-(r[key]+r[size]*f)-d);
  const nearest=stops.reduce((a,b)=>Math.abs(a)<Math.abs(b)?a:b);
  if(Math.abs(nearest)<=4){drag.guides.push([key,p[key]+p[size]*stops.indexOf(nearest)/2]);return rnd(d+nearest)}
  return d
 }
 return [axis('x','width',dx),axis('y','height',dy)]
}

function box(e,full=false,dash=false){
 const r=rect(e);if(!r.width&&!r.height||r.bottom<0||r.top>innerHeight)return;
 const b=block(root,'outline'+(dash?' muted':''),r.left,r.top);b.style.width=r.width+'px';b.style.height=r.height+'px';
 if(dash)return;
 const label=document.createElement('span');label.className='label';label.textContent=e.getAttribute('role')==='button'?'Button':name(e);if(r.top<23)label.style.top='1px';b.append(label);
 if(full){
  let d=document.createElement('span');d.className='dims';d.textContent=rnd(r.width)+' × '+rnd(r.height);b.append(d);
  for(const dir of ['nw','n','ne','e','se','s','sw','w']){
   let g=block(b,'grip',dir.includes('w')?0:dir.includes('e')?r.width:r.width/2,dir.includes('n')?0:dir.includes('s')?r.height:r.height/2);
   g.dataset.dir=dir;g.style.cursor=dir+'-resize'
  }
 }
}
let raf=0;
function nextPaint(fn){
 // WKWebView may suspend animation frames while a window is occluded.
 let timer,ran=false;
 const run=()=>{if(ran)return;ran=true;clearTimeout(timer);cancelAnimationFrame(frame);fn()};
 const frame=requestAnimationFrame(run);
 timer=setTimeout(run,90);return frame
}
function schedule(){if(!raf)raf=nextPaint(draw)}
function draw(){
 raf=0;root.replaceChildren();positionShapes();if(!enabled||compare||!after||gesture.phase==='drawing'||inline)return;
 drawLibrary();
 const target=traced&&ops.find(o=>o.id===traced),trace=target&&match(target);
 const marked=locked?chosen:trace;
 if(marked?.isConnected){
  const r=rect(marked),b=block(root,'',r.x,r.y);
  Object.assign(b.style,{width:r.width+'px',height:r.height+'px',outline:'2px solid #285dff',borderRadius:css(marked).borderRadius,background:'#285dff14',pointerEvents:'none'})
 }
 if(!drag&&mode!=='browse'&&hover&&hover!==chosen&&hover.isConnected)box(hover);
 if(mode==='design'&&chosen?.isConnected){
  const o=ops.find(o=>o.id===current);
  if(o?.scope.kind==='component')for(let e of members(o))if(e!==chosen)box(e,false,true);
  box(chosen,true);
  if(measure||drag?.space)spacing(rect(chosen),chosen);
  for(const [axis,value] of drag?.guides||[]){
   const d=block(root,'',axis==='x'?value:0,axis==='y'?value:0);Object.assign(d.style,{width:axis==='x'?'1px':'100vw',height:axis==='y'?'1px':'100vh',background:'#ff448e'})
  }
  for(let n of group)if(n!==chosen)box(n,false,true);
  if(measure&&hover&&hover!==chosen){
   const a=rect(chosen),b=rect(hover);
   let dx=Math.round(Math.max(b.left-a.right,a.left-b.right,0)),dy=Math.round(Math.max(b.top-a.bottom,a.top-b.bottom,0));
   let hint=block(root,'label',Math.max(4,b.x),Math.max(4,b.y+8));hint.textContent='↔ '+dx+' px   ↕ '+dy+' px';hint.style.background='#d63078'
  }
 }
 const pinPositions=[];
 if(showPins&&!locked&&mode!=='browse'&&mode!=='pick'&&!drag)ops.forEach((op,i)=>{if(op.layer||op.id===current&&mode==='design')return;
  let e=match(op);if(!e||mode==='design'&&e===chosen)return;
  const r=rect(e);if(!r.width&&!r.height)return;
  let x=r.left+op.point.x*r.width,y=r.top+op.point.y*r.height;
  if(mode==='design'&&r.height<=120&&r.bottom>0&&r.top<innerHeight){
   if(r.top>=37)y=r.top-6;
   else if(r.right+42<innerWidth){x=r.right+10;y=Math.max(y,r.top+31)}
   else y=r.bottom+33;
  }
  if(y<0||y>innerHeight+30||x<0||x>innerWidth)return;
  // Move the marker, never the saved point. Prefer adjacent positions on the same line.
  x=Math.max(6,Math.min(x,innerWidth-28));y=Math.min(innerHeight-6,Math.max(y,29));
  const ax=x,ay=y;
  outer:for(let ring=0;ring<=4;ring++){
   for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,-1],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]]){
    const tx=ax+dx*ring*35,ty=ay+dy*ring*35;
    if(tx<6||tx>innerWidth-28||ty<29||ty>innerHeight-6||pinPositions.some(p=>Math.abs(p.x-tx)<34&&Math.abs(p.y-ty)<34))continue;
    x=tx;y=ty;break outer
   }
  }
  pinPositions.push({x,y});
  let p=block(root,'pin'+(current===op.id?' hi':''),x,y);p.textContent=indices[op.id]||i+1;p.dataset.pin=op.id
 })
}
// The outer capture listener sees the closed shadow host. Hit-test inside our own root
// for pins, resize grips, spacing handles, layer selection and inline editing.
const original=e=>{
 const node=e.composedPath()[0];
 if(node!==host)return node;
 if(Number.isFinite(e.clientX))return shadow.elementFromPoint(e.clientX,e.clientY)||node;
 return shadow.activeElement||node
};
const stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
const hit=e=>{const shape=original(e)?.closest?.('[data-layer]');if(shape?.getRootNode()===shadow)return shape;let t=e.target;if(!(t instanceof Element)||t===host)return null;return t.closest('svg')||t};
const translate=e=>{let a=css(e).translate.split(' ');return [parseFloat(a[0])||0,parseFloat(a[1])||0]};
let retarget=null,cursor=null;
function proposeReplacement(t){
 const old=ops.find(o=>o.id===retarget);
 if(!old||t.getRootNode()!==document)return;
 if(old.text&&!leaf(t)){send({kind:'warning',text:'Choose a layer with editable text.'});return}
 const proposal={...old,...context(t),...authored(t),scope:{kind:'element',selector:path(t),count:1,media:null},viewport:vp(),computed:baseStyles(t),contrastBefore:contrast(t),set:{},point:{x:.5,y:.5}};
 const values=read(t);for(const [k,pair] of Object.entries(old.set))proposal.set[k]=[values[k],pair[1]];
 if(old.text)proposal.text=[copy(t),old.text[1]];
 delete proposal.rendered;delete proposal.contrastAfter;
 updateChecks(proposal);
 retarget=null;select(t,null);send({kind:'replacement',id:old.id,proposal})
}
function quickNote(){
 if(!enabled||locked||inline||compare||drag||!after)return;
 const t=cursor&&document.elementFromPoint(cursor.x,cursor.y);
 if(!t||t===host||t===document.documentElement){send({kind:'warning',text:'Hover over a page element and press ⇧⌘C.'});return}
 const r=rect(t);select(t,null);
 send({kind:'comment',point:{x:(cursor.x-r.left)/Math.max(r.width,1),y:(cursor.y-r.top)/Math.max(r.height,1)}})
}
function start(e){
 if(locked){stop(e);return}
 if(inline){if(original(e)===inline)return;inline.blur()}
 if(compare){stop(e);return}if(!enabled||mode==='browse'||e.button!==0)return;if(!after){stop(e);return}
 stop(e);
 if(mode==='pick')return;
 const o=original(e);if(mode==="design"&&tool!=="select"){beginShape(e);return}
 if(o.getRootNode()===shadow&&o.dataset?.space&&chosen){
  const space=o.dataset.space;
  drag={x:e.clientX,y:e.clientY,space,axis:o.dataset.vertical,number:parseFloat(css(chosen).getPropertyValue(space))||0,mods:null};return
 }
 if(o.getRootNode()===shadow&&o.dataset?.pin){
  const op=ops.find(q=>q.id===o.dataset.pin);if(op){select(match(op),mode==='design'?undefined:op.id);send({kind:'open',id:op.id})}return
 }
 const dir=o.getRootNode()===shadow?o.dataset?.dir:null,t=dir?chosen:hit(e);if(!t||t===document.documentElement)return;
 if(retarget){proposeReplacement(t);return}
 if(mode==='comment'){
  if(t.getRootNode()===shadow&&t.dataset.layer){send({kind:'open',id:t.dataset.layer});return}
  select(t,null);const r=rect(t);send({kind:'comment',point:{x:(e.clientX-r.left)/Math.max(r.width,1),y:(e.clientY-r.top)/Math.max(r.height,1)},name:name(t)});return
 }
 if(!dir&&e.shiftKey&&chosen){
  if(!group.length)group=[chosen];
  if(t!==chosen)group=group.includes(t)?group.filter(n=>n!==t):[...group,t];info();schedule();return
 }
 if(!dir&&t!==chosen)select(t);
 if(!chosen)return;
 let r=rect(chosen),s=css(chosen);
 drag={box:r,x:e.clientX,y:e.clientY,dir:dir||'move',w:parseFloat(s.width)||r.width,h:parseFloat(s.height)||r.height,translate:translate(chosen),mods:null}
}
function move(e){
 cursor={x:e.clientX,y:e.clientY};
 if(inline||locked)return;
 if(gesture.phase==='drawing'){stop(e);drawShape(e);return}
 if(tool!=='select')return;
 if(!enabled||mode==='browse'||!after||compare)return;
 if(!drag){const h=hit(e);if(h!==hover||measure!==e.altKey){measure=e.altKey;hover=h;schedule();return}if(h!==hover){hover=h;schedule()}return}
 stop(e);
 if(drag.space){
  const delta=(drag.axis==='x'?e.clientX-drag.x:e.clientY-drag.y)*(/right|bottom/.test(drag.space)?-1:1);
  const v=Math.max(0,Math.round(drag.number+delta))+'px';drag.mods={[drag.space]:v};
  if(e.shiftKey&&drag.space!=='gap')for(const side of ['left','right','top','bottom'])drag.mods['padding-'+side]=v;
  for(const k of Object.keys(drag.mods))write(chosen,k,v);settlePreview();schedule();return
 }
 let {x,y,dir,w,h,translate:[tx,ty]}=drag,dx=Math.round(e.clientX-x),dy=Math.round(e.clientY-y);
 if(!drag.mods&&Math.abs(dx)+Math.abs(dy)<3)return;
 if(dir==='move'&&!e.altKey&&!e.shiftKey)[dx,dy]=snapToParent(dx,dy);
 if(e.shiftKey&&dir==='move')Math.abs(dx)>Math.abs(dy)?dy=0:dx=0;
 let values={};
 if(dir==='move'||dir.includes('w')||dir.includes('n'))values.translate=(tx+(dir==='move'||dir.includes('w')?dx:0))+'px '+(ty+(dir==='move'||dir.includes('n')?dy:0))+'px';
 if(dir!=='move'){
  if(/[ew]/.test(dir))values.width=Math.max(2,Math.round(w+(dir.includes('w')?-dx:dx)))+'px';
  if(/[ns]/.test(dir))values.height=Math.max(2,Math.round(h+(dir.includes('n')?-dy:dy)))+'px'
 }
 if(e.shiftKey&&values.width&&values.height){values.height=rnd(parseFloat(values.width)*h/w)+'px'}
 if(css(chosen).display==='inline'||drag.mods?.display)values.display='inline-block';
 drag.mods=values;for(let [k,v] of Object.entries(values))write(chosen,k,v);settlePreview();schedule()
}
function end(e){
 if(gesture.phase==='drawing'){stop(e);endShape();return}
 if(!drag)return;
 stop(e);let {mods}=drag;drag=null;
 if(mods){apply();edit(mods,undefined,null,'drag')}schedule()
}
window.addEventListener('keydown',e=>{if(e.key==='Alt'&&!inline&&mode==='design'){measure=true;schedule()}},true);
window.addEventListener('keyup',e=>{if(e.key==='Alt'){measure=false;schedule()}},true);
window.addEventListener('pointerdown',start,true);window.addEventListener('pointermove',move,true);window.addEventListener('pointerup',end,true);
function abortGesture(){
 if(drag){drag=null;measure=false;apply();if(chosen)info()}
 if(gesture.phase==='drawing')changeTool('select')
}
window.addEventListener('pointercancel',abortGesture,true);
window.addEventListener('blur',()=>{abortGesture();if(peekKey){peekKey=false;send({kind:'peek',on:false})}},true);
window.addEventListener('keyup',e=>{if(peekKey&&e.code==='Backslash'){stop(e);peekKey=false;send({kind:'peek',on:false})}},true);
function sharedAt(t){
 const list=collect.sample?.entries||[],ids=[];
 for(let el=t,depth=0;el&&depth<4;el=el.parentElement,depth++){
  const matches=list.filter(e=>collect.matches.get(e.id)?.has(el));
  const component=matches.find(e=>e.kind==='component');
  if(component)ids.push(component.id);
  if(!depth)for(const kind of ['type','color','radius','motion','space']){
   ids.push(...matches.filter(e=>e.kind===kind).slice(0,kind==='color'?2:1).map(e=>e.id))
  }
 }
 return [...new Set(ids)]
}
for(const event of ['click','dblclick','mousedown','mouseup','dragstart','contextmenu'])window.addEventListener(event,e=>{
 if(mode==='pick'&&enabled&&!locked&&!compare&&event==='click'){
  stop(e);const t=hit(e);if(!t)return;
  const ids=sharedAt(t);send(ids.length?{kind:'stylePick',ids}:{kind:'warning',text:'No matching style. Try another element or rescan.'});return
 }
 if(inline&&original(e)===inline)return;if(locked||compare||enabled&&mode!=='browse'){stop(e);if(event==='dblclick'&&mode==='design'&&chosen&&leaf(chosen))startInline()}
},true);
window.addEventListener('keydown',e=>{
 if(mode==='pick'&&e.key==='Escape'){stop(e);send({kind:'stylePick',ids:[]});return}
 if(drag&&e.key==='Escape'){stop(e);abortGesture();return}
 if(locked||inline||!enabled||mode==='browse'||!after||compare||e.metaKey||e.ctrlKey||e.altKey||e.target?.matches?.('input,textarea,select,[contenteditable=true]'))return;
 const k=e.key;
 if(e.code==='Backslash'&&mode==='design'&&!drag&&gesture.phase==='idle'){stop(e);if(!e.repeat){peekKey=true;send({kind:'peek',on:true})}return}
 if(drag){stop(e);return}
 if(mode==='design'&&['v','r','o','t','f','p','b'].includes(k.toLowerCase())){stop(e);changeTool(({v:'select',r:'rectangle',o:'ellipse',t:'text',f:'frame',p:'pen',b:'button'})[k.toLowerCase()]);return}
 if(k==='Escape'&&retarget){stop(e);retarget=null;send({kind:'retargetCancel'});return}
 if(k==='Escape'&&(tool!=='select'||gesture.phase==='drawing')){stop(e);changeTool('select');return}
 if(k==='Escape'){stop(e);group=[];chosen=null;current=null;send({kind:'clear'});schedule();return}
 if(!chosen||mode!=='design')return;
 if(k==='Backspace'||k==='Delete'){stop(e);if(chosen.getRootNode()===shadow&&chosen.dataset.layer){const op=ops.find(o=>o.id===chosen.dataset.layer);if(op){ops=ops.filter(o=>o!==op);send({kind:'commit',op,remove:true,source:'delete'});chosen=null;group=[];current=null;apply();send({kind:'clear'});return}}edit({visibility:'hidden'},undefined,null,'hide')}
 if(k==='Enter'&&leaf(chosen)){stop(e);startInline()}
 if(k.startsWith('Arrow')){stop(e);let [x,y]=translate(chosen),n=e.shiftKey?10:1;edit({translate:(x+n*((k==='ArrowRight')-(k==='ArrowLeft')))+'px '+(y+n*((k==='ArrowDown')-(k==='ArrowUp')))+'px'},undefined,null,'nudge')}
},true)
function tree(){
 lastTree=[];const rows=[];
 function go(e,d,parent){
  if(e===host||lastTree.length>=1700||['script','style','noscript','meta','link','template'].includes(tag(e))||!e.getClientRects().length)return;
  let i=lastTree.push(e)-1;rows.push({i,d,parent,name:name(e),text:leaf(e)?txt(e).slice(0,36):'',has:e.children.length>0,selected:e===chosen});
  if(tag(e)!=='svg'&&d<35)for(let child of e.children)go(child,d+1,i)
 }
 for(const n of shapes.values())go(n,0,-1);go(document.body,0,-1);send({kind:'tree',rows})
}
let mutationFrame=0;
function routeChanged(){
 if(!enabled||lastPage===location.href)return false;
 lastPage=location.href;
 resetLibrary();
 if(region)endRegion(region.id);
 if(compare)capture({phase:'end'});
 restore();settlePreview();refs.clear();ops=[];reconcile();current=null;chosen=null;group=[];drag=null;hover=null;
 locked=false;gesture={phase:'idle'};draftLayer.replaceChildren();if(inline){inline.remove();inline=null}
 send({kind:'route',document:location.href});schedule();return true
}
function refreshTargets(){
 mutationFrame=0;
 if(routeChanged()||!enabled||drag||compare||inline)return;
 let refresh=collect.patches.some(r=>r.engine==='selector');
 for(const op of ops){
  const kept=refs.get(op.id);
  if(kept&&(!kept.isConnected||op.neighborhood?.title&&neighborhood(kept)?.title!==op.neighborhood.title||op.attributes?.['data-testid']&&kept.getAttribute('data-testid')!==op.attributes['data-testid'])){
   refs.delete(op.id);refresh=true
  }
  if(!kept&&resolveTarget(op))refresh=true;
  if(after&&op.text&&kept?.isConnected&&copy(kept)!==op.text[1])refresh=true
 }
 if(refresh){
  apply();
  const active=ops.find(o=>o.id===current);
  if(active&&chosen!==match(active)){
   chosen=match(active);group=[];
   if(chosen)info();else{current=null;send({kind:'clear'})}
  }
 }
 if(chosen&&!chosen.isConnected){chosen=null;current=null;group=[];send({kind:'clear'})}
 publishStatus();schedule()
}
const observer=new MutationObserver(records=>{
 if(!enabled||drag||compare||!ops.length&&!chosen&&!collect.patches.some(r=>r.engine==='selector')||mutationFrame)return;
 if(!records.some(r=>r.type==='childList'||r.type==='characterData'))return;
 mutationFrame=nextPaint(refreshTargets)
});
observer.observe(document,{subtree:true,childList:true,characterData:true});
addEventListener('scroll',schedule,true);addEventListener('resize',schedule);
addEventListener('popstate',routeChanged);addEventListener('hashchange',routeChanged);
setInterval(()=>{
 if(!enabled||routeChanged())return;
 if(mode!=='browse'&&document.visibilityState==='visible'&&!drag&&(ops.length||chosen))schedule()
},220);
function capture(m){
 if(m.phase==='end'){
  for(const [e,val,priority] of masked)e.style.setProperty('filter',val,priority);
  masked=[];after=compare?.was??true;compare=null;apply();return
 }
 if(!compare)compare={was:after,system:!!m.id?.startsWith('site-')};
 after=m.phase==='after';apply();draw();
 if(!masked.length){
  for(const e of document.querySelectorAll('input,textarea,select,[contenteditable=true],iframe,video,canvas,body *:not(:has(*))')){
   if(!e.matches('input,textarea,select,[contenteditable=true],iframe,video,canvas')&&!/\S+@\S+\.\S+/.test(e.textContent))continue;
   masked.push([e,e.style.filter,e.style.getPropertyPriority('filter')]);e.style.setProperty('filter','blur(15px)','important')
  }
 }
}
// The design system is sampled before local proposals. References never leave this document.
const designProps=['color','background-color','border-color','border-width','border-style','border-radius','box-shadow','opacity','font-family','font-size','font-weight','letter-spacing','line-height','padding-top','padding-right','padding-bottom','padding-left','row-gap','column-gap','display','align-items','justify-content'];
const typeProps=['font-family','font-size','font-weight','line-height','letter-spacing'];
const motionProps=['transition-duration','transition-delay','transition-timing-function','animation-duration','animation-delay','animation-timing-function'];
fields.push(...motionProps,'row-gap','column-gap','border-top-color','border-bottom-color','border-left-color','border-right-color','fill','stroke');
const collect={appearance:[],enabled:false,ticket:'',patches:[],matches:new Map(),sample:null,timer:0,mark:null,anim:new Map(),watch:null,playbacks:[]};
const plain=v=>typeof v==='string'&&v.length<280&&!/(?:url|image-set|attr|paint)\s*\(|[{};<>]/i.test(v);
const cleanValues=(style,keys)=>Object.fromEntries(keys.map(k=>[k,style.getPropertyValue(k)]).filter(([,v])=>v&&plain(v)));
function codeFor(str){
 let a=2166136261,b=5381;for(let i=0;i<str.length;i++){a=Math.imul(a^str.charCodeAt(i),16777619);b=(Math.imul(b,33)^str.charCodeAt(i))>>>0}
 return (a>>>0).toString(36)+'-'+b.toString(36)
}
function animationFrames(frames){
 const allow=/^(?:transform|opacity|offset|easing|backgroundColor|color|borderRadius|scale|translate|rotate|filter|boxShadow|letterSpacing|width|height)$/;
 return frames.slice(0,24).map(f=>Object.fromEntries(Object.entries(f).filter(([k,v])=>allow.test(k)&&(plain(v)||Number.isFinite(v)))))
}
function designRules(){
 let blocked=0,count=0,truncated=false;
 const effects={},states=[],seen=new Set();
 const walk=rules=>{
  for(const r of rules){
   if(++count>6500){truncated=true;break}
   if(r.media&&!matchMedia(r.conditionText).matches)continue;
   if(r.type===7&&r.name){
    const frames=[];
    for(const f of r.cssRules)for(const key of f.keyText.split(',')){
     const frame={offset:parseFloat(key)/100};
     for(const prop of f.style)frame[prop.replace(/-([a-z])/g,(_,a)=>a.toUpperCase())]=f.style.getPropertyValue(prop);
     if(Number.isFinite(frame.offset))frames.push(frame)
    }
    effects[r.name]=animationFrames(frames.sort((a,b)=>a.offset-b.offset));continue
   }
   if(r.cssRules?.length)walk(r.cssRules);
   if(!r.selectorText||!r.style||states.length>=250)continue;
   for(const selector of r.selectorText.split(',')){
    const state=selector.match(/:(hover|focus-visible|focus|active|disabled|checked)\b/);
    if(!state||selector.includes('(')||selector.length>180||selector.includes('@'))continue;
    const values=cleanValues(r.style,[...designProps,'transform','filter','text-decoration','outline','border']);
    if(Object.keys(values).length)states.push({base:selector.replace(state[0],'').trim(),state:state[1],values})
   }
  }
 };
 for(const sheet of [...document.styleSheets,...document.adoptedStyleSheets||[]]){
  if(seen.has(sheet)||sheet.disabled)continue;seen.add(sheet);
  try{walk(sheet.cssRules)}catch{blocked++}
 }
 return {effects,states,blocked,truncated}
}
function designIdentity(e,style){
 const role=e.getAttribute('role'),kind=tag(e);
 const cls=own(e).find(c=>/^[a-zA-Z_][\w-]{1,63}$/.test(c)&&!/^([a-z]?css-|sc-|js-)/.test(c));
 const roleSelector=role&&/^[a-z-]+$/.test(role)?'[role="'+role+'"]':'';
 const selector=kind+roleSelector+(cls?'.'+esc(cls):'')+(kind==='input'?'[type="'+e.type+'"]':'');
 const semantic=({a:'Link',button:'Button',nav:'Navigation',input:'Field',select:'Select',textarea:'Text area',article:'Card',dialog:'Dialog',header:'Header',footer:'Footer',summary:'Disclosure',label:'Label',form:'Form',table:'Table',aside:'Aside',details:'Details',figure:'Figure',video:'Video',img:'Image',section:'Section'})[kind];
 const named=roleSelector?role[0].toUpperCase()+role.slice(1):semantic;
 const visual=cls&&/(button|btn|card|chip|badge|banner|panel|logo|toggle|pill|avatar|menu|modal|icon|tile|toast|tabs?|search|sidebar|carousel|accordion)/i.test(cls);
 const action=style.cursor==='pointer'&&e.parentElement&&css(e.parentElement).cursor!=='pointer';
 if(!named&&!cls&&action){
  const parent=own(e.parentElement).find(k=>/^[a-zA-Z_][\w-]{1,63}$/.test(k));
  if(parent)return {label:kind==='svg'?'Icon':e.closest('nav')?'Nav item':'Action',selector:'.'+esc(parent)+' > '+selector,cls}
 }
 const label=named||(visual?cls.replace(/[-_]/g,' '):action&&cls?'Action':null);
 return {label,selector:selector.slice(0,140),cls}
}
function resetLibrary(){
 clearTimeout(collect.timer);collect.watch?.disconnect();collect.watch=null;collect.mark=null;collect.matches.clear();collect.appearance=[];collect.sample=null;collect.enabled=false;collect.ticket='';collect.patches=[];
 for(const a of collect.playbacks)a.cancel();collect.playbacks=[]
}
function scheduleLibrary(ms=390){
 if(!collect.enabled)return;
 clearTimeout(collect.timer);collect.timer=setTimeout(()=>{if(compare||drag||inline||locked||gesture.phase==='drawing'){scheduleLibrary();return}scanLibrary()},ms)
}
function scanLibrary(){
 if(!collect.ticket||!document.body||routeChanged())return;
 if(drag||inline||compare||locked){scheduleLibrary();return}
 restore();settlePreview();const styles=designRules(),list=new Map(),map=new Map(),families=new Map(),running=new Map();
 let overflow=false,viewed=0;
 const appearance=[],impact={text:0,corners:0,colors:0};
 const candidates=document.body.querySelectorAll('*'),max=3200;
 const remember=(kind,key,label,values,el,prop='',extra={})=>{
  const id=kind+'-'+codeFor(key);let item=list.get(id);
  if(!item){
   if(list.size>=850){overflow=true;return}
   item={id,kind,label,values,count:0,properties:{},examples:[],...extra};list.set(id,item);map.set(id,new Map())
  }
  const uses=map.get(id);
  if(!uses.has(el)){
   uses.set(el,new Set());item.count++;
   if(item.examples.length<3)item.examples.push(path(el).replace(/[^ >]*@[^ >]*/g,'[private]').slice(0,420))
  }
  if(prop){item.properties[prop]=(item.properties[prop]||0)+1;uses.get(el).add(prop)}
  return id
 };
 for(const a of document.getAnimations()){
  if(a.effect?.target&&!collect.playbacks.includes(a)){
   let arr=running.get(a.effect.target)||[];arr.push(a);running.set(a.effect.target,arr)
  }
 }
 const color=(e,p,v)=>{if(v&&plain(v)&&v!=='none'&&!/^rgba\(.+, 0\)$|^transparent$/.test(v))remember('color',v,v,{color:v},e,p)};
 const motion=(el,key,kind,label,values,extra={})=>remember('motion',key,label,values,el,'',{engine:kind,...extra});
 const stateMap=new Map();
 for(const entry of styles.states){
  if(!entry.base)continue;
  for(const n of all(entry.base).slice(0,240)){
   const a=stateMap.get(n)||{};a[entry.state]={...a[entry.state],...entry.values};stateMap.set(n,a)
  }
 }
 try{
  for(let i=-1;i<Math.min(candidates.length,max);i++){
   const el=i<0?document.body:candidates[i];
   if(el===host||/^(style|link|script|path|meta|noscript|defs|br|source|option)$/.test(tag(el))||!el.getClientRects().length)continue;
   const c=css(el);if(c.visibility==='hidden')continue;
   viewed++;
   const hasText=direct(el).length||el.matches('input,textarea,select,button');
   if(hasText){color(el,'color',c.color);const font=cleanValues(c,typeProps);remember('type',JSON.stringify(font),c.fontFamily.split(',')[0].replace(/["']/g,'')+' · '+c.fontSize,font,el)}
   color(el,'background-color',c.backgroundColor);
   if(tag(el)==='svg'){color(el,'fill',c.fill);color(el,'stroke',c.stroke)}
   for(const side of ['top','right','bottom','left']){
    if(parseFloat(c.getPropertyValue('border-'+side+'-width'))>0){const k='border-'+side+'-color';color(el,k,c.getPropertyValue(k))}
   }
   for(const k of ['column-gap','row-gap','padding-top','padding-bottom','padding-left','padding-right','margin-left','margin-right','margin-top','margin-bottom']){
    let v=c.getPropertyValue(k);
    if(parseFloat(v)>0&&parseFloat(v)<=256&&v.endsWith('px'))remember('space',v,v,{value:v},el,k)
   }
   for(const [kind,k] of [['radius','border-radius'],['shadow','box-shadow']]){
    const v=c.getPropertyValue(k);if(v&&v!=='0px'&&v!=='none'&&plain(v))remember(kind,v,v,{[k]:v},el,k)
   }
   const {label,selector,cls}=designIdentity(el,c);
   // Sample original computed values once. Repeated slider events never scale an earlier preview.
   const text=hasText&&!el.closest('code,pre,kbd,samp,svg,math')&&!/icon|symbol|awesome|glyph/i.test(c.fontFamily);
   const corners=(!c.borderRadius.includes('%')&&parseFloat(c.borderRadius)>0)||/^(Button|Card|Field|Text area|Select)$/.test(label);
   const colors={};
   if(text)colors.color=c.color;
   if(!/^transparent$|, 0\)$/.test(c.backgroundColor))colors['background-color']=c.backgroundColor;
   if(text)impact.text++;if(corners)impact.corners++;if(Object.keys(colors).length)impact.colors++;
   if(text||corners||Object.keys(colors).length)appearance.push({el,text,corners,colors,size:text?parseFloat(c.fontSize):0,line:text?parseFloat(c.lineHeight):0});
   if(label||cls){
    const states=stateMap.get(el);
    if(label||states){
     let id=remember('component',selector,(label||cls)+' · '+selector,cleanValues(c,designProps),el,'',{selector,states:states||{}});
     if(id)families.set(el,id)
    }else if(!families.has(selector))families.set(selector,[el]);else families.get(selector).push(el)
   }
   const live=running.get(el)||[];
   if(c.transitionDuration.split(',').some(t=>parseFloat(t)>0)){
    const values=cleanValues(c,motionProps.slice(0,3)),property=c.transitionProperty;
    motion(el,property+JSON.stringify(values),'transition','Transition · '+property,values,{property,selector,states:stateMap.get(el)||{}})
   }
   if(c.animationName!=='none'){
    const values=cleanValues(c,motionProps.slice(3)),name=c.animationName;
    let frames=styles.effects[name]||[];
    try{const a=live.find(a=>a.animationName===name);if(a)frames=animationFrames(a.effect.getKeyframes())}catch{}
    motion(el,name+JSON.stringify(values),'css',name,values,{selector,frames,iterations:c.animationIterationCount,direction:c.animationDirection,fill:c.animationFillMode})
   }
   for(const a of live.filter(a=>!a.animationName&&!a.transitionProperty)){
    try{
     const t=a.effect.getTiming(),frames=animationFrames(a.effect.getKeyframes());
     if(!frames.length||typeof t.duration!=='number')continue;
     const values={'animation-duration':t.duration+'ms','animation-delay':t.delay+'ms','animation-timing-function':t.easing};
     motion(el,selector+JSON.stringify([values,frames]),'web',a.id||'Web animation · '+selector,values,{selector,frames,iterations:String(t.iterations),direction:t.direction})
    }catch{}
   }
  }
  for(const [selector,els] of families)if(typeof selector==='string'&&els.length>=2){
   for(const el of els)remember('component',selector,'Pattern · '+selector,cleanValues(css(el),designProps),el,'',{selector,states:{}})
  }
  const rootStyle=css(document.documentElement),tokens=[];
  for(const k of Array.from(rootStyle)){
   if(!k.startsWith('--')||k.length>90||tokens.length>=220)continue;
   const value=rootStyle.getPropertyValue(k).trim();
   if(!plain(value)||!(/^(#[\da-f]{3,8}|(?:rgba?|hsla?|oklch|lab|color)\([^;]+\)|-?[.\d]+(?:px|rem|em|s|ms|%|deg)?|cubic-bezier\(.+\))$/i.test(value)))continue;
   tokens.push({name:k,value});
   if(/^--[a-zA-Z0-9_-]+$/.test(k))remember('variable',k,k,{value},document.documentElement,k,{variable:k})
  }
  collect.matches=map;collect.appearance=appearance;
  collect.sample={impact,entries:[...list.values()],tokens,viewport:vp(),inspected:viewed,limited:overflow||candidates.length>max||styles.truncated,blockedSheets:styles.blocked};
  send({kind:'inventory',ticket:collect.ticket,sample:collect.sample})
 }catch(err){send({kind:'warning',text:'Some visual styles could not be collected.'})}
 finally{apply()}
}
function applyAppearance(set){
 const tint=/^#[0-9a-f]{6}$/i.test(set.tint||'')?set.tint:null;
 const mix=Math.min(45,Math.max(0,+set.strength||0));
 const rgb=tint&&[1,3,5].map(i=>parseInt(tint.slice(i,i+2),16));
 const cache=new Map();
 function tone(v){
  if(cache.has(v))return cache.get(v);
  const parts=/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(v);
  if(!parts||+parts[4]===0)return null;
  const out=rgb.map((x,i)=>Math.round(+parts[i+1]+(x-parts[i+1])*mix/100));
  const result='rgba('+out.join(',')+','+(parts[4]??1)+')';
  cache.set(v,result);return result
 }
 for(const {el,text,size,line,corners,colors} of collect.appearance){
  if(!el.isConnected)continue;
  if(text&&set.family&&plain(set.family))write(el,'font-family',set.family);
  if(text&&set.scale&&size){
   const ratio=Math.max(.75,Math.min(1.5,set.scale/100));
   write(el,'font-size',rnd(size*ratio)+'px');
   if(line)write(el,'line-height',rnd(line*ratio)+'px')
  }
  if(corners&&Number.isFinite(set.radius))write(el,'border-radius',set.radius+'px');
  if(rgb&&mix)for(const [k,v] of Object.entries(colors)){
   const value=tone(v);if(value)write(el,k,value)
  }
 }
}
function applyLibrary(){
 for(const [a,t] of collect.anim)try{a.effect.updateTiming(t)}catch{}
 collect.anim.clear();
 if(!after)return;
 const measured=[];
 for(const rule of collect.patches){
  if(rule.engine==='selector'){
   try{
    const patch=Beanie.rules({selector:rule.selector,index:rule.index,set:rule.set})[0];
    const uses=applySelector(patch);
    measured.push({id:rule.id,selector:patch.selector,index:patch.index??null,uses})
   }catch(error){send({kind:'warning',text:error.message})}
   continue
  }
  if(rule.engine==='appearance'){applyAppearance(rule.set);continue}
  const uses=collect.matches.get(rule.id);if(!uses)continue;
  for(const [el,props] of uses){
   if(!el.isConnected)continue;
   for(const [key,value] of Object.entries(rule.set)){
    if(!plain(value))continue;
    if(rule.engine==='web'){
     for(const a of el.getAnimations().filter(a=>!a.animationName&&!a.transitionProperty&&!collect.playbacks.includes(a))){
      const t=a.effect.getTiming();
      if(!collect.anim.has(a))collect.anim.set(a,t);
      const n=parseFloat(value)*(value.endsWith('ms')?1:1000);
      try{a.effect.updateTiming(key.endsWith('duration')?{duration:n}:key.endsWith('delay')?{delay:n}:{easing:value})}catch{}
     }
    }else if(key==='value'){for(const k of props)if(!rule.property||rule.property===k)write(el,k,value)}
    else write(el,key,value)
   }
  }
 }
 if(collect.enabled&&collect.sample&&measured.length&&JSON.stringify(measured)!==JSON.stringify(collect.sample.selectors)){
  collect.sample.selectors=measured;
  send({kind:'selectorCoverage',ticket:collect.ticket,measured})
 }
}
function drawLibrary(){
 if(!collect.mark||compare||!after)return;
 const targets=collect.matches.get(collect.mark);if(!targets)return;
 let shown=0;for(const el of targets.keys()){
  if(shown>=90)break;
  const r=rect(el);if(!r.width||r.bottom<0||r.top>innerHeight)continue;
  const n=block(root,'',r.x,r.y);Object.assign(n.style,{width:r.width+'px',height:r.height+'px',outline:'2px solid #6c4dfc',background:'#745cff19',pointerEvents:'none'});shown++
 }
}
function previewLibrary(m){
 const entry=collect.sample?.entries.find(v=>v.id===m.id),targets=[...collect.matches.get(m.id)?.keys()||[]].filter(n=>n.isConnected);
 if(!entry||!targets.length)return;
 const el=targets[(m.index||0)%targets.length];
 if(m.type==='systemLocate'){
  el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});collect.mark=m.id;schedule();return
 }
 const values={...entry.values,...m.set};
 for(const a of collect.playbacks)a.cancel();collect.playbacks=[];
 const ms=v=>parseFloat(v)*(v?.split(',')[0].trim().endsWith('ms')?1:1000);
 const prefix=entry.engine==='transition'?'transition':'animation';
 const ease=values[prefix+'-timing-function']||'ease';
 const frames=m.state?[{},entry.states[m.state]]:entry.frames?.length?entry.frames:entry.states?.hover?[{},entry.states.hover]:[{opacity:.22,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0px)'}];
 try{
  const a=el.animate(frames,{duration:Math.max(1,ms(values[prefix+'-duration'])||350),delay:ms(values[prefix+'-delay'])||0,easing:CSS.supports('animation-timing-function',ease)&&!ease.match(/\),/) ? ease:'ease',fill:'none'});
  if(m.progress!=null){a.pause();a.currentTime=a.effect.getComputedTiming().activeDuration*m.progress+(ms(values[prefix+'-delay'])||0)}
  collect.playbacks=[a]
 }catch{send({kind:'warning',text:'This animation cannot be replayed here.'})}
}
function systemMessage(m){
 switch(m.type){
 case 'library':
  if(collect.ticket!==m.ticket){resetLibrary();collect.ticket=m.ticket}
  collect.enabled=m.enabled;collect.patches=m.patches||[];
  if(!collect.enabled){clearTimeout(collect.timer);collect.watch?.disconnect();collect.watch=null}
  if(collect.enabled&&!collect.watch){
   collect.watch=new MutationObserver(changes=>{if(changes.some(x=>x.type==='childList'&&(x.addedNodes.length||x.removedNodes.length)))scheduleLibrary(680)});
   collect.watch.observe(document.body,{subtree:true,childList:true})
  }
  if(collect.enabled||m.force||collect.patches.length)scanLibrary();else apply();
  break;
 case 'systemPatch':collect.patches=m.patches||[];apply();break;
 case 'systemMark':collect.mark=m.id;schedule();break;
 case 'systemStop':for(const a of collect.playbacks)a.cancel();collect.playbacks=[];break;
 default:previewLibrary(m)
 }
}
addEventListener('resize',()=>scheduleLibrary(480));

// Runs in the editor content world. Coordinates are CSS pixels in the current viewport.
let region=null;
function applySelector(rule,strict=false){
 const targets=Beanie.select(document,rule,host);
 if(strict&&!targets.length)throw Error('No matches for '+rule.selector);
 if(targets.length>500)throw Error('Narrow the selector to at most 500 matches.');
 for(const e of targets){
  for(const [k,v] of Object.entries(rule.set)){
   if(k.includes(':')){attrUndo.push(Beanie.attribute(e,k,v));continue}
   if(k==='text'&&!leaf(e)&&!touched.get(e)?.original){
    if(strict)throw Error('Choose an element with direct, editable text.');
    continue
   }
   write(e,k,v)
  }
 }
 return targets.length
}
function regionBox(el,pad){
 const r=rect(el),x=Math.max(0,Math.floor(r.x-pad)),y=Math.max(0,Math.floor(r.y-pad));
 const right=Math.min(innerWidth,Math.ceil(r.right+pad)),bottom=Math.min(innerHeight,Math.ceil(r.bottom+pad));
 if(!el.isConnected||!r.width||!r.height||r.right<=0||r.bottom<=0||r.left>=innerWidth||r.top>=innerHeight||css(el).visibility!=='visible')
  throw Error('Target is hidden or outside the viewport. Bring it into view and retry.');
 return {x,y,width:right-x,height:bottom-y,clipped:r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth}
}
function endRegion(id){
 if(!region||region.id!==id)return {error:'Preview expired.'};
 const old=region;region=null;clearTimeout(old.timeout);
 let stable=false;
 try{
  stable=location.href===old.url&&JSON.stringify(regionBox(old.el,old.pad))===JSON.stringify(old.crop)
 }catch{}
 capture({phase:'end'});
 return {stable}
}
function beginRegion(m){
 if(!enabled||region||compare||drag||inline||locked||!after||routeChanged())return {error:'Wait for the edited page to settle in After.'};
 try{
  const {selector,index,padding=0,rules=[]}=m.params;
  if(!Number.isInteger(padding)||padding<0||padding>96)throw Error('Use 0–96 pixels of padding.');
  if(!Array.isArray(rules))throw Error('Expected an array of preview rules.');
  const patches=rules.length?Beanie.rules(rules):[];
  const items=Beanie.select(document,{selector},host);
  if(index===undefined&&items.length>1)throw Error(items.length+' matches. Specify a zero-based index.');
  if(!Number.isSafeInteger(index??0)||(index??0)<0)throw Error('Invalid match index.');
  const el=items[index??0];
  if(!el)throw Error('No eligible element at this selector and index.');
  region={id:m.id,url:location.href,el,pad:padding,timeout:setTimeout(()=>endRegion(m.id),5000)};
  capture({phase:'after'});
  const counts=patches.map(r=>applySelector(r,true));
  // Hide common private surfaces even if a rule changed visibility.
  for(const [e] of masked)write(e,'visibility','hidden');
  settlePreview();
  const crop=region.crop=regionBox(el,padding),b=rect(el);
  return {crop,selector,index:index??0,matches:items.length,counts,
   element:{width:rnd(b.width),height:rnd(b.height),overflowsX:el.scrollWidth>el.clientWidth+1,overflowsY:el.scrollHeight>el.clientHeight+1},
   viewport:{width:innerWidth,height:innerHeight}}
 }catch(e){if(region)endRegion(m.id);return {error:String(e.message).slice(0,600)}}
}

globalThis.beanieTyping=()=>!!inline;
globalThis.beanieCommand=m=>{
 if(m.type==='selectorCheck'){
  try{
   const counts=Beanie.rules(m.rules).map(r=>{
    const nodes=Beanie.select(document,r,host);
    if(nodes.length>500)throw Error('Over 500 matches. Narrow your selector.');
    return nodes.length
   });
   send({kind:'selectorCounts',ticket:m.ticket,counts})
  }catch(e){send({kind:'selectorCounts',ticket:m.ticket,error:e.message})}
  return
 }
 if(m.type==='regionBegin')return beginRegion(m);
 if(m.type==='regionEnd')return endRegion(m.id);
 if(region&&['sync','systemPatch','library','mask','capture'].includes(m.type))endRegion(region.id);
 if(m.type==='library'||m.type.startsWith('system'))return systemMessage(m);
 if(inline&&['set','sync','tool','select','layer','capture'].includes(m.type))inline.blur();
 switch(m.type){
  case 'sync':
   if(m.patches)collect.patches=m.patches;
   // A retarget keeps its issue ID. Its cached DOM reference must not survive undo.
   const byKey=new Map(ops.map(o=>[o.id,o]));
   for(const next of m.ops){
    const old=byKey.get(next.id);
    if(!old||old.scope?.selector!==next.scope?.selector||old.anchor?.[1]?.exact!==next.anchor?.[1]?.exact||old.neighborhood?.title!==next.neighborhood?.title||old.neighborhood?.key!==next.neighborhood?.key)refs.delete(next.id)
   }
   enabled=true;after=m.after;mode=m.mode;indices=m.indices;ops=m.ops;showPins=m.show;
   if(m.paused&&motion==='playing'){
    stopped=document.getAnimations().filter(a=>a.playState==='running');for(const a of stopped)try{a.pause()}catch{}motion='paused'
   }else if(!m.paused&&motion==='paused'){
    for(const a of stopped)try{if(a.playState==='paused')a.play()}catch{}stopped=[];motion='playing'
   }
   if(m.clear){fixFor=null;traced=null;peekKey=false;retarget=null;drag=null;tool='select';gesture={phase:'idle'};draftLayer.replaceChildren();scopeChoice=false;group=[];chosen=null;hover=null;current=null;refs.clear()}
   apply();
   if(current&&!ops.find(o=>o.id===current))current=null;
   if(chosen&&m.refresh){
    if(!chosen.isConnected){chosen=null;group=[];current=null;send({kind:'clear'})}
    else{if(mode==='design')current=ops.find(o=>o.kind!=='comment'&&match(o)===chosen)?.id||null;info()}
   }
   publishStatus(true);break;
  case "routeCheck":routeChanged();break;
  case "retarget":retarget=m.id;break;
  case 'quick':quickNote();break;
  case 'tool':changeTool(m.tool);break;
  case 'lock':locked=m.locked;schedule();break;
  case 'trace':traced=m.id;schedule();break;
  case 'peek':if(!compare&&!locked&&!inline&&!drag&&mode==='design'){after=!m.on;apply()}break;
  case 'align':align(m.key);break;
  case 'scan':scan();break;
  case 'finding':{
   const t=scanned[m.i];if(!t?.isConnected){send({kind:'warning',text:'This page changed. Run Review again.'});break}
   select(t,m.note?null:undefined,'',true);
   if(m.note)send({kind:'comment',point:{x:.5,y:.5},seed:scanRows[m.i]});
   break
  }
  case 'inline':startInline();break;
  case 'flow':flowRecording=m.on;break;
  case 'mask':if(m.enable){capture({phase:after?'after':'before'})}else capture({phase:'end'});break;
  case 'numbers':indices=m.indices;schedule();break;
  case 'seed':{
   if(location.protocol!=='file:')return;
   const specs=[['.nav span:nth-child(3)',1.17,.65,'lost','I’m looking for a jacket. Is that under Women or Gear?','Group jackets under both categories','Maya Chen',2],['.hero',.84,.34,'love','This makes me want to get outside right now. Can I shop this exact outfit?','Link the runner’s outfit','James Cole',1],['.shop',.98,.4,'bail','I don’t know what “Shop the drop” means. I’d leave before digging through a whole collection.','Name the collection','Sofia Rossi',0],['article:nth-child(2) .pic',.81,.18,'idea','Show a waterproof rating right here so I can tell if it’ll handle a downpour.','Show the waterproof rating','Maya Chen',2]];
   const edits=[];
   for(const [sel,x,y,reaction,note,title,author,pic] of specs){
    const target=document.querySelector(sel);if(!target)continue;
    const op=Object.assign(newOp(target),{point:{x,y},reaction,note,title,author,pic,kind:'comment'});
    ops.push(op);refs.set(op.id,target);edits.push({op})
   }
   send({kind:'batch',edits,source:'seed'});schedule();break
  }
  case 'set':edit(m.values,m.scope,m.meta,m.source);break;
  case 'tree':tree();break;
  case 'layer':select(lastTree[m.i],undefined,'',true);break;
  case 'hover':hover=lastTree[m.i];schedule();break;
  case 'tryFix':{
   const source=ops.find(o=>o.id===m.id),el=source&&match(source);
   if(!el){send({kind:'missing'});break}
   select(el,undefined,'',true);fixFor=m.id;info();break
  }
  case 'readNote':{
   const op=ops.find(o=>o.id===m.id),el=op&&match(op);
   if(el){select(el,m.id,'',true);send({kind:'open',id:m.id,fromCard:true})}
   else send({kind:'missing'});break
  }
  case 'select':{const op=ops.find(o=>o.id===m.id);if(op){let el=resolveTarget(op)&&match(op);if(el)select(el,m.id,'',true);else send({kind:'missing'})}}break;
  case 'parent':if(chosen)select(chosen.parentElement);break;
  case 'capture':capture(m);break;
  case 'info':info();break
 }
};
window.addEventListener('click',e=>{
 if(mode!=='browse'||!flowRecording||!e.isTrusted)return;
 const target=e.target.closest('button,a,[role=button],summary,[role=tab],[role=menuitem],[role=link],[aria-expanded],[aria-controls]');
 if(target)send({kind:'step',label:txt(target).slice(0,70)||name(target),selector:path(target)})
},true);
send({kind:'ready'})
})()
