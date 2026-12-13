'use strict';
// The control model uses canvas values. CSS conversion is confined to sendValue.
let panelState={key:'',lock:false,edges:false,ratio:1,more:false},scrubbing=null;
const numberOf=(v,f=0)=>Number.isFinite(parseFloat(v))?parseFloat(v):f;
const trimmed=v=>Number(Number(v).toFixed(2));
const pretty=v=>String(v).replace(/^-?\d+(?:\.\d+)?(?=px$|deg$|$)/,n=>trimmed(n).toString()).replace(/px$|deg$/,'');
const valueOf=k=>current()?.set[k]?.[1]??s.selection.styles[k]??'';
function values(k){
 const a=s.selection;
 if(k==='x'||k==='y')return trimmed((a.position||[0,0])[k==='x'?0:1]);
 if(k==='opacity')return trimmed(numberOf(valueOf(k),1)*100);
 if(k==='rotate')return trimmed(numberOf(valueOf(k)));
 if(k==='padX'||k==='padY'){
  const [first,second]=k==='padX'?['left','right']:['top','bottom'];
  return valueOf('padding-'+first)===valueOf('padding-'+second)?pretty(valueOf('padding-'+first)):'Mixed'
 }
 if(k==='gap'&&valueOf('gap')==='normal')return 0;
 if(k==='border-radius'&&valueOf(k).includes(' '))return 'Mixed';
 if(['width','height'].includes(k)&&['fit-content','max-content','100%','auto'].includes(valueOf(k)))return ({'fit-content':'Hug','max-content':'Hug','100%':'Fill',auto:'Auto'})[valueOf(k)];
 if(k==='line-height'&&valueOf(k)==='normal')return 'Auto';
 if(k==='letter-spacing'&&valueOf(k)==='normal')return 0;
 return pretty(valueOf(k))
}
function iconAction(a,i,title,selected=false,data=''){return button(a,i,'','ib mini '+(selected?'active':''),title,data)}
function unit(k,i,label,suffix=''){
 const val=values(k),id='data-unit="'+k+'"',size=['width','height'].includes(k);
 return `<div class="scalar" data-box="${k}"><span class="dragHandle" title="${esc(label)} · Drag to adjust">${ic(i)||esc(i)}</span><input aria-label="${esc(label)}" ${id} value="${esc(val)}" spellcheck="false">${size?`<select aria-label="${k} sizing" data-sizing="${k}"><option disabled selected>⌄</option><option value="fixed">Fixed</option><option value="fit-content">Hug contents</option><option value="100%">Fill parent</option><option value="auto">Auto</option></select>`:'<small>'+esc(suffix)+'</small>'}</div>`
}
function section(name,rest,tools=''){return '<section class="pane"><div class="line panehead"><b>'+name+'</b><div class="row switches">'+tools+'</div></div>'+rest+'</section>'}
function duo(a,b,c=''){return '<div class="controlrow">'+a+b+'<div class="aux">'+c+'</div></div>'}
function paint(k,label){
 const v=valueOf(k),transparent=v==='rgba(0, 0, 0, 0)'||v==='transparent',hex=colorHex(v);
 const shades=[...new Set([...(s.selection.palette||[]),'#161719','#ffffff','#e4e6ed','#305eff','#a36bff','#ff6f56','#ffbf48','#27ba89'])].slice(0,10);
 return `<div class="paint"><div class="colorbox"><label class="picker ${transparent?'clearfill':''}" style="--sw:${hex}"><input type="color" aria-label="${label} picker" data-color="${k}" value="${hex}"></label>
 <input data-hex="${k}" aria-label="${label} hex" value="${transparent?'None':hex.slice(1).toUpperCase()}" maxlength="9"><span>${esc(label)}</span></div>
 ${iconAction('noFill','Minus','Clear '+label,false,'data-property="'+k+'"')}</div>
 <div class="palette">${shades.map(c=>`<button data-a="paint" data-property="${k}" data-hexval="${c}" style="background:${c}" title="${c}"></button>`).join('')}</div>`
}
function alignment(){
 const d=valueOf('flex-direction').startsWith('column'),j=valueOf('justify-content'),a=valueOf('align-items');
 const axis=k=>({center:1,'flex-start':0,start:0,end:2,'flex-end':2})[k]??0;
 let body='';
 for(let y=0;y<3;y++)for(let x=0;x<3;x++){
  const sel=(d?axis(a):axis(j))===x&&(d?axis(j):axis(a))===y;
  body+='<button type="button" class="'+(sel?'active':'')+'" title="'+['Top','Center','Bottom'][y]+' '+['left','center','right'][x]+'" data-a="place" data-x="'+x+'" data-y="'+y+'"><i></i></button>'
 }
 return '<div class="alignment">'+body+'</div>'
}
function layoutSection(){
 const d=valueOf('display'),vertical=valueOf('flex-direction').startsWith('column');
 const layout=d.includes('flex')?(vertical?'column':'row'):d.includes('grid')?'grid':'block';
 const buttons=[['block','SquareDashed','Free'],['row','ArrowRight','Horizontal stack'],['column','ArrowDown','Vertical stack'],['grid','LayoutGrid','Grid']].map(([key,i,t])=>iconAction('layoutType',i,t,key===layout,'data-layout="'+key+'"')).join('');
 const pads=panelState.edges?duo(unit('padding-left','L','Left padding'),unit('padding-right','R','Right padding'))+duo(unit('padding-top','T','Top padding'),unit('padding-bottom','B','Bottom padding')):duo(unit('padX','MoveHorizontal','Horizontal padding'),unit('padY','MoveVertical','Vertical padding'),iconAction('edges','Scan','Independent padding',false));
 return section('Layout',`<div class="arrange">${alignment()}<div class="column">${unit('gap','BetweenHorizontalStart','Gap')}<div class="switches row">${iconAction('spacing','AlignHorizontalSpaceBetween','Space between',valueOf('justify-content')==='space-between')}${iconAction('wrap','WrapText','Wrap children',valueOf('flex-wrap')==='wrap')}${iconAction('clipChildren','Crop','Clip content',valueOf('overflow')==='hidden')}</div></div></div><div class="line subline">Padding${panelState.edges?iconAction('edges','Scan','Combine padding',true):''}</div>${pads}`,'<div class="switches row">'+buttons+'</div>')
}
function typography(a){
 const font=valueOf('font-family').split(',')[0].replaceAll('"','').trim();
 const fonts=[...new Set([font,'Helvetica Neue','Arial','Inter','Georgia','Times New Roman','Menlo','system-ui'])];
 const align=['left','center','right','justify'].map((n,i)=>iconAction('textalign',['AlignLeft','AlignCenter','AlignRight','AlignJustify'][i],n,valueOf('text-align')===n,'data-value="'+n+'"')).join('');
 return section('Typography',`<select class="picklist" data-prop="font-family" aria-label="Typeface">${fonts.map(f=>'<option>'+esc(f)+'</option>').join('')}</select>
 <div class="controlrow"><select class="picklist" aria-label="Weight" data-prop="font-weight">${['Thin','Extra light','Light','Regular','Medium','Semibold','Bold','Extra bold','Black'].map((f,i)=>'<option value="'+(i+1)*100+'" '+(Math.round(numberOf(valueOf('font-weight'),400)/100)===(i+1)?'selected':'')+'>'+f+'</option>').join('')}</select>${unit('font-size','T','Font size')}${iconAction('italic','Italic','Italic',valueOf('font-style')==='italic')}</div>
 ${duo(unit('line-height','MoveVertical','Line height'),unit('letter-spacing','MoveHorizontal','Letter spacing'))}<div class="row textActions"><div class="switches row">${align}</div>${a.ratio?'<span class="metric">'+a.ratio+':1</span>':''}</div>
 ${paint('color','Text')}`,button('inline','Type','Edit text','footlink'))
}
function inspectPro(a,o,p){
 const key=s.page+'|'+a.selector+'|'+a.multi;
 const previous=panelState.key===key;
 const y=previous?panelState.scroll:0;
 if(!previous)panelState={key,lock:false,edges:false,ratio:a.box[0]/a.box[1]||1,scroll:0};
 const name=a.multi>1?a.multi+' layers':a.canvas?a.name[0].toUpperCase()+a.name.slice(1):a.name.split('.')[0];
 const media=/^(img|svg|video|picture)/.test(name);
 const human=a.multi>1||a.canvas?name:a.role==='button'?'Button':({h1:'Heading',h2:'Heading',h3:'Heading',p:'Paragraph',img:'Image',button:'Button',a:'Link',input:'Input',span:'Text',nav:'Navigation',section:'Section',div:a.text!==null?'Text':'Container'})[name]||name;
 const subject=a.multi>1?'':a.canvas?'Canvas':a.label||a.name;
 const text=a.text!==null&&!a.multi;
 const geom=duo(unit('x','X','X position'),unit('y','Y','Y position'),iconAction('align','AlignHorizontalJustifyCenter','Center horizontally',false,'data-axis="center"'))+
 duo(unit('width','W','Width'),unit('height','H','Height'),iconAction('lockRatio',panelState.lock?'Link':'Unlink','Constrain proportions',panelState.lock))+
 duo(unit('rotate','RotateCw','Rotation','°'),unit('border-radius','Radius','Corner radius'),iconAction('resetGeometry','Undo2','Reset geometry'));
 const actions=['left','center','right','top','middle','bottom','horizontal','vertical'].map((key,i)=>iconAction('align',['AlignHorizontalJustifyStart','AlignHorizontalJustifyCenter','AlignHorizontalJustifyEnd','AlignVerticalJustifyStart','AlignVerticalJustifyCenter','AlignVerticalJustifyEnd','AlignHorizontalSpaceBetween','AlignVerticalSpaceBetween'][i],(i<6?'Align ':'Distribute ')+key,false,'data-axis="'+key+'" '+(i>=6&&a.multi<3?'disabled':''))).join('');
 const paintPane=section('Appearance',duo(unit('opacity','Blend','Opacity','%'),unit('border-width','Square','Stroke width'),iconAction('stroke','Plus','Add a border'))+paint('background-color','Fill')+(numberOf(valueOf('border-width'))?paint('border-color','Stroke'):''),iconAction('toggleVisible',valueOf('visibility')==='hidden'?'EyeOff':'Eye','Toggle visibility'));
 const source=byId(a.fixFor||o?.basedOn);
 const heading=`<section class="pane inshead">${source?'<div class="fixSource"><b>Finding #'+index(source.id)+'</b><p>'+esc(source.note||source.title)+'</p></div>':''}<div class="row">${ic(text?'Type':media?'Image':'Frame')}<b class="clip" title="${esc(a.selector)}">${esc(human)}</b><span class="clip tiny muted grow">${esc(subject)}</span>${iconAction('parent','ArrowUp','Select parent')}${iconAction('remove','Trash2','Revert this change')}</div>
 <div class="quickrow">${button('reason','MessageSquare',o?.note?'Edit note':'Comment','btn small')}${button('capture','Camera','Capture','btn small')}${iconAction('copy','CodeXml','Copy CSS')}</div>
 <button type="button" class="peekButton" data-peek title="Hold to see the original">${ic('Eye')}<span>Hold to see original</span><kbd>&#92;</kbd></button>
 ${stylesForSelection(a)}${a.count>1&&!a.multi?`<label class="scope"><input id="scope" type="checkbox" ${o?.scope.kind==='component'||a.scopeChoice?'checked':''}>Apply to all ${a.count} matches on this page</label>`:''}</section>`;
 p.innerHTML=heading+section('Position & size',(a.multi>1?'<div class="alignbar">'+actions+'</div>':'')+geom+(a.multi>1?'':'<details class="alignDisclosure"><summary>Align to parent</summary><div class="alignbar">'+actions+'</div></details>'))+
 (text?typography(a):'')+paintPane+(media||a.canvas&&['text','pen','ellipse','rectangle'].includes(a.name)?'':layoutSection())+
 (a.canvas&&a.name==='pen'?section('Ink',paint('color','Pen')):'')+
 `<details class="pane more" ${panelState.more?'open':''}><summary>Advanced</summary>
 <p class="tiny muted wrap">${esc(a.selector)}</p>${text?'<textarea data-prop="text" rows="2">'+esc(o?.text?.[1]??a.text)+'</textarea>':''}
 <div class="props">${['min-width','max-width','margin-top','margin-right','margin-bottom','margin-left','display','overflow','justify-content','align-items','object-fit','border-style','box-shadow','z-index'].map(control).join('')}</div></details><div class="delta" id="diff"></div>`;
 $('.more').ontoggle=()=>panelState.more=$('.more')?.open;
 p.onscroll=()=>panelState.scroll=p.scrollTop;updateDiff();p.scrollTop=y||0
}
function sendValue(input){
 const k=input.dataset.unit,v=input.value.trim(),n=Number(v);
 if(!v||!Number.isFinite(n))return;
 let obj={};
 if(k==='x'||k==='y'){
  let offset=s.selection.offset||[0,0],pos=s.selection.position||[0,0];
  obj.translate=['x','y'].map((key,i)=>trimmed(offset[i]+numberOf($('[data-unit='+key+']').value,pos[i])-pos[i])+'px').join(' ')
 }else if(['padX','padY'].includes(k)){
  for(const edge of k==='padX'?['left','right']:['top','bottom'])obj['padding-'+edge]=Math.max(0,n)+'px'
 }else if(k==='opacity')obj[k]=String(Math.min(100,Math.max(0,n))/100);
 else if(k==='rotate')obj[k]=n+'deg';
 else{
  obj[k]=(k==='letter-spacing'?n:Math.max(0,n))+'px';
  if(k==='border-width'&&n>0&&valueOf('border-style')==='none')obj['border-style']='solid';
  if(k==='gap'&&!/flex|grid/.test(valueOf('display')))obj.display='flex';
  if(panelState.lock&&['width','height'].includes(k)){
   const other=k==='width'?'height':'width',val=trimmed(k==='width'?n/panelState.ratio:n*panelState.ratio);
   obj[other]=val+'px';$('[data-unit='+other+']').value=val
  }
  if(['width','height'].includes(k)&&valueOf('display')==='inline')obj.display='inline-block'
 }
 edit('set',{values:obj,source:'field'})
}
function setP(values){edit('set',{values,source:'controls'})}
function panelAction(a,b){
 switch(a){
 case 'lockRatio':panelState.lock=!panelState.lock;panelState.ratio=numberOf($('[data-unit=width]').value,s.selection.box[0])/numberOf($('[data-unit=height]').value,s.selection.box[1])||1;inspect();break;
 case 'edges':panelState.edges=!panelState.edges;inspect();break;
 case 'resetGeometry':setP({translate:null,width:null,height:null,rotate:null,'border-radius':null});break;
 case 'layoutType':{const k=b.dataset.layout;setP(['row','column'].includes(k)?{display:'flex','flex-direction':k}:k==='grid'?{display:'grid','grid-template-columns':'repeat(2, minmax(0, 1fr))'}:{display:'block'});break}
 case 'place':{let col=valueOf('flex-direction').startsWith('column'),options=['flex-start','center','flex-end'];
 setP({display:'flex','justify-content':options[col?b.dataset.y:b.dataset.x],'align-items':options[col?b.dataset.x:b.dataset.y]});break}
 case 'spacing':setP({display:'flex','justify-content':valueOf('justify-content')==='space-between'?'flex-start':'space-between'});break;
 case 'wrap':setP({display:'flex','flex-wrap':valueOf('flex-wrap')==='wrap'?'nowrap':'wrap'});break;
 case 'clipChildren':setP({overflow:valueOf('overflow')==='hidden'?'visible':'hidden'});break;
 case 'stroke':setP({'border-style':'solid','border-width':'1px','border-color':'#17181b'});break;
 case 'toggleVisible':setP({visibility:valueOf('visibility')==='hidden'?'visible':'hidden'});break;
 case 'italic':setP({'font-style':valueOf('font-style')==='italic'?'normal':'italic'});break;
 case 'textalign':setP({'text-align':b.dataset.value});break;
 case 'paint':setP({[b.dataset.property]:b.dataset.hexval});break;
 case 'noFill':setP({[b.dataset.property]:'transparent'});break;
 default:flowAction(a,b)
 }
}
document.addEventListener('focusin',e=>{if(e.target.dataset.unit||e.target.dataset.color||e.target.dataset.hex){batch=uid();if(e.target.type==='text')e.target.select()}});
document.addEventListener('input',e=>{
 let t=e.target;
 if(t.dataset.unit)sendValue(t);
 if(t.dataset.color){
  t.parentElement.style.setProperty('--sw',t.value);t.parentElement.classList.remove('clearfill');t.closest('.colorbox').querySelector('[data-hex]').value=t.value.slice(1).toUpperCase();
  updateField(t.dataset.color,t.value)
 }
});
document.addEventListener('change',e=>{
 let t=e.target;
 if(t.dataset.sizing){const k=t.dataset.sizing;setP({[k]:t.value==='fixed'?s.selection.box[k==='width'?0:1]+'px':t.value})}
 if(t.dataset.hex){const color='#'+t.value.replace(/^#/,'');if(CSS.supports('color',color))setP({[t.dataset.hex]:color});else edit('info')}
 if(t.dataset.unit&&(!t.value.trim()||!Number.isFinite(Number(t.value))))t.value=values(t.dataset.unit)
});
document.addEventListener('keydown',e=>{
 const t=e.target;if(!t.dataset.unit)return;
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();t.value=trimmed(numberOf(t.value)+(e.key==='ArrowUp'?1:-1)*(e.altKey?.1:e.shiftKey?10:1));sendValue(t)}
 if(e.key==='Enter'){t.blur();edit('info')}
});
document.addEventListener('pointerdown',e=>{
 let h=e.target.closest('.dragHandle');if(!h)return;e.preventDefault();h.setPointerCapture(e.pointerId);
 const t=h.nextElementSibling;
 batch=uid();scrubbing={t,x:e.clientX,origin:numberOf(t.value,t.dataset.unit==='width'?s.selection.box[0]:t.dataset.unit==='height'?s.selection.box[1]:0)};document.body.classList.add('scrubbing')
});
document.addEventListener('pointermove',e=>{
 if(!scrubbing)return;
 const {t,x,origin}=scrubbing;let value=trimmed(origin+(e.clientX-x)*(e.shiftKey?10:e.altKey?.1:1));
 if(!['x','y','rotate','letter-spacing'].includes(t.dataset.unit))value=Math.max(0,value);
 t.value=t.dataset.unit==='opacity'?Math.min(100,value):value;sendValue(t)
});
for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{if(scrubbing){scrubbing=null;document.body.classList.remove('scrubbing');flush();edit('info')}});
