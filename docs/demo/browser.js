import {renderer} from './render.js'
import {shapes} from './icons.js'
import {pages,labels,headlines,suggestions,fills,ink,initial,change,undo,applyStyle,record,navigate,handoff,brief} from './model.js'

const canvas=document.querySelector('#demo')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const atlas=new OffscreenCanvas(2,2)
let g=atlas.getContext('2d',{alpha:false})
const paths=Object.fromEntries(Object.entries(shapes).map(([key,path])=>[key,new Path2D(path)]))
const art={}
const blue='#245BFF',black='#17191D',muted='#656B77',line='#E4E6EB',fog='#F3F4F7',white='#FFFFFF'
const fonts='Inter, -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
let engine,W,H,ratio,mobile,frame,scene,side,wallpaper
let s=initial(),fields=[],hover='',focus='',editor=null,drag=null,flash='',flashTimer,paintId=0
let origin=[.5,.5],full=false,changeIndex=0,commentIndex=0,sliderFrame=0
const tour={index:-1,paused:false,timer:null,restore:null,exploring:false}
const playing=()=>tour.index>=0
const bg=()=>s.screen==='share'||s.screen==='compare'
const hits=(name,x,y,w,h,act,kind='button',extra={})=>{
  fields.push({name,x,y,w,h,act,kind,...extra})
  return hover===name||focus===name
}
function box(x,y,w,h,r,fill,stroke,width=1){
  g.beginPath();g.roundRect(x,y,w,h,r)
  if(fill){g.fillStyle=fill;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function clip(x,y,w,h,r=0){g.save();box(x,y,w,h,r);g.clip()}
function txt(text,x,y,size=14,weight=500,color=black,align='left',max=999,family=fonts,gap=-.02){
  g.fillStyle=color;g.textAlign=align;g.textBaseline='middle'
  g.font=weight+' '+size+'px '+family;g.letterSpacing=(size*gap)+'px'
  g.fillText(String(text),x,y,max)
  return g.measureText(String(text)).width
}
function wrap(text,x,y,max,size=14,color=black,lines=3,leading=19){
  g.font='450 '+size+'px '+fonts;g.letterSpacing='-.2px'
  let row='',n=0
  for(const word of text.split(/\s+/)){
    const next=row?row+' '+word:word
    if(row&&g.measureText(next).width>max){
      if(n===lines-1){txt(row+'…',x,y+n*leading,size,450,color,'left',max);return}
      txt(row,x,y+n*leading,size,450,color,'left',max);n++;row=word
    }else row=next
  }
  txt(row,x,y+n*leading,size,450,color,'left',max)
}
function icon(name,x,y,size=18,color=black){
  g.save();g.translate(x-size/2,y-size/2);g.scale(size/24,size/24)
  g.strokeStyle=color;g.lineWidth=1.85;g.lineCap='round';g.lineJoin='round'
  if(paths[name])g.stroke(paths[name]);g.restore()
}
function badgeLogo(x,y,size){
  g.save();g.translate(x,y-size/2);g.scale(size/40,size/40);g.fillStyle=black
  g.fill(paths.hat,'evenodd');g.beginPath();g.arc(20,5.6,4.4,0,Math.PI*2);g.fill();g.restore()
}
function control(name,x,y,w,h,label,action,opt={}){
  const {glyph,selected,dark,soft,accent,off,plain,size=13}=opt
  const over=!off&&hits(name,x,y,w,h,action)
  const fg=off?'#BEC3CB':dark?white:accent?blue:selected?black:plain?muted:black
  const fill=dark?(over?'#373A42':black):selected?white:accent?(over?'#DCE7FF':'#EDF2FF'):over?'#E9EDF3':soft?fog:plain?null:white
  if(selected){g.save();g.shadowColor='#18284a22';g.shadowBlur=4*ratio;g.shadowOffsetY=ratio}
  box(x,y,w,h,8,fill,!plain&&!soft&&!accent&&!dark&&!selected?line:null)
  if(selected)g.restore()
  if(glyph){
    if(label){
      g.font='550 '+size+'px '+fonts
      const start=x+w/2-Math.min(w-8,g.measureText(label).width+22)/2
      icon(glyph,start+8,y+h/2,16,selected?blue:fg)
      txt(label,start+22,y+h/2+1,size,550,fg,'left',w-29)
    }else icon(glyph,x+w/2,y+h/2,opt.ico||17,fg)
  }else txt(label,x+w/2,y+h/2+1,size,540,fg,'center',w-8)
}
function group(names,active,x,y,w,h,action,glyphs){
  box(x,y,w,h,10,fog)
  const each=(w-6)/names.length
  names.forEach((n,i)=>control(n,x+3+i*each,y+3,each,h-6,n,()=>action(n),{selected:n===active,plain:true,glyph:glyphs?.[i],size:mobile?12:13}))
}
function photo(image,x,y,w,h,fx=.5,fy=.5){
  const scale=Math.max(w/image.width,h/image.height)
  g.drawImage(image,(image.width-w/scale)*fx,(image.height-h/scale)*fy,w/scale,h/scale,x,y,w,h)
}
function makeBackdrop(){
  const surface=new OffscreenCanvas(atlas.width,atlas.height),c=surface.getContext('2d')
  c.scale(ratio,ratio)
  const l=c.createLinearGradient(0,0,W*.35,H)
  l.addColorStop(0,'#d7e5ef');l.addColorStop(.35,'#f4e3ce');l.addColorStop(.72,'#b3a499');l.addColorStop(1,'#737e88')
  c.fillStyle=l;c.fillRect(0,0,W+1,H+1)
  function light(x,y,r,base){
    const glow=c.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,base);glow.addColorStop(1,base.slice(0,7)+'00')
    c.fillStyle=glow;c.fillRect(0,0,W+1,H+1)
  }
  light(W*.8,H*.2,W*.62,'#ffb279cc');light(W*.97,H*.88,W*.65,'#536880ee')
  light(W*.2,H*1.1,W*.45,'#192e37c9');light(W*.02,H*.5,W*.52,'#d2cad1aa')
  const grain=new OffscreenCanvas(160,160),nc=grain.getContext('2d'),im=nc.createImageData(160,160)
  for(let i=0;i<im.data.length;i+=4){let n=Math.random()*255;im.data.set([n,n,n,15],i)}
  nc.putImageData(im,0,0);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,W+1,H+1)
  return surface
}
function geometry(){
  const maxW=mobile?W:Math.min(W,1430)
  const margin=!full?0:mobile?9:Math.min(64,W*.055)
  const foot=mobile?78:full?72:54
  const w=maxW-2*margin
  const h=!full?H-foot:mobile?H-12-foot:Math.min(H-36-foot,Math.max(527,w*.585))
  const x=(W-w)/2,y=!full?0:mobile?10:Math.max(18,(H-h-foot)*.5)
  frame={x,y,w,h}
  const top=mobile?87:57,sideW=mobile?w:clamp(w*.323,265,312)
  const bottom=y+h,sh=mobile?Math.min(Math.max(157,h-top-344),305):h-top
  scene={x,y:y+top,w:mobile?w:w-sideW,h:sh}
  side={x:mobile?x:x+w-sideW,y:mobile?y+top+sh:y+top,w:sideW,h:mobile?bottom-y-top-sh:h-top}
}
function toolbar(){
  const {x,y,w}=frame
  const cy=y+(mobile?23:28)
  const safe=(act)=>()=>{s.menu=false;act()}
  if(!mobile&&full){
    badgeLogo(x+16,cy,23);txt('Beanie',x+44,cy+1,19,710,black,'left',63,fonts,-.057)
  }
  const left=x+(mobile?7:full?113:10)
  control('Back',left,cy-16,30,32,'',safe(()=>go(0)),{glyph:'ArrowLeft',plain:true,off:!s.page})
  if(!mobile)control('Forward',left+30,cy-16,30,32,'',safe(()=>go(1)),{glyph:'ArrowRight',plain:true,off:!!s.page})
  const ax=left+(mobile?33:66),right=x+w
  const mx=right-431,aw=(mobile?right-110:mx-12)-ax
  const over=hits('Pages',ax,cy-17,aw,34,()=>{s.menu=!s.menu;draw()})
  box(ax,cy-17,aw,34,9,over?'#e7ebf2':fog)
  icon('Globe',ax+17,cy,15,muted)
  txt(s.page&&aw<242?'Collection':pages[s.page],ax+31,cy+1,13,440,black,'left',aw-55)
  icon('ChevronDown',ax+aw-15,cy,14,muted)
  group(['Browse','Design','Comment'],bg()?'':s.mode,mobile?x+8:mx,mobile?y+44:cy-19,mobile?w-16:304,37,setMode,['Globe','MousePointer2','MessageSquare'])
  control('Compare',right-(mobile?106:119),cy-17,32,34,'',compare,{glyph:'Eye',plain:true,accent:s.screen==='compare'})
  const sw=mobile?62:76
  control('Share',right-sw-9,cy-17,sw,34,bg()?'Close':'Share',share,{glyph:bg()?'X':'Send',dark:true,size:12})
  box(x,scene.y-1,w,1,0,line)
}
function drawMenu(){
  const x=frame.x+(mobile?30:full?179:76),y=frame.y+(mobile?42:50)
  g.save();g.shadowColor='#0003';g.shadowBlur=20*ratio;box(x,y,240,94,12,white,line);g.restore()
  fields=[]
  for(let i=0;i<2;i++)control('Visit '+i,x+6,y+6+i*41,228,39,i?'Terrain collection':'Terrain home',()=>go(i),{soft:true,accent:s.page===i})
}
function website(zone,page,original=false,bare=false){
  const inset=bare||!full?0:mobile?7:14
  const x=zone.x+inset,y=zone.y+inset,w=zone.w-2*inset,h=zone.h-2*inset
  const d=original?initial().doc:s.doc,style=d.styles[page]
  const nav=mobile?34:clamp(w*.09,46,66)
  const family=d.family==='Serif'?'Georgia,serif':d.family==='Mono'?'Menlo,monospace':fonts
  if(!bare&&full){
    box(zone.x,zone.y,zone.w,zone.h,0,'#f5f6f9')
    g.fillStyle='#D2D7E1'
    for(let i=zone.x+7;i<zone.x+zone.w;i+=16)for(let j=zone.y+7;j<zone.y+zone.h;j+=16){
      if(i<x||j<y||i>x+w||j>y+h)g.fillRect(i,j,1.3,1.3)
    }
  }
  clip(x,y,w,h,full?4:0)
  box(x,y,w,h,0,white)
  const brandS=mobile?17:clamp(w*.039,19,26)
  const m=x+w*.042
  g.save();g.translate(m,y+nav/2-brandS*.35);g.scale(brandS/48,brandS/48);g.fillStyle=black
  g.fill(new Path2D('M0 33 18 2h10L10 33zm15 0L33 2h8l10 31H39L33 21l-7 12z'));g.restore()
  const logoWidth=txt('Terrain',m+brandS*1.17,y+nav/2+1,brandS,730,black,'left',125,fonts,-.052)
  txt('®',m+brandS*1.17+logoWidth+2,y+nav/2-brandS*.24,brandS*.4,500)
  const link=page?'Back to home':'Shop collection'
  const linkWidth=mobile?110:145
  const overLink=!bare&&hits('Shop navigation',x+w-linkWidth,y,linkWidth,nav,()=>go(1-page))
  txt(link,x+w-w*.042-21,y+nav/2+.5,mobile?11:13,525,overLink?blue:black,'right')
  icon(page?'ArrowLeft':'ArrowRight',x+w-w*.042-6,y+nav/2,15,overLink?blue:black)
  const sy=y+nav,sh=h-nav
  if(!page){
    photo(art.trail,x,sy,w,sh,.54)
    const shade=g.createLinearGradient(x,sy,x+w*.7,sy)
    shade.addColorStop(0,'#0309126b');shade.addColorStop(1,'#04071500');box(x,sy,w,sh,0,shade)
  }else{
    box(x,sy,w,sh*.38,0,'#1C211B')
    const picW=w*.91,picH=Math.min(picW/3,sh*.46),py=sy+sh*.445
    g.drawImage(art.gear,x+w*.045,py,picW,picH)
    ;['Ridge TR 02','Summit Shell','Aero Cap'].forEach((product,i)=>txt(product,x+w*(.05+i*.305),py+picH+sh*.038,mobile?10:14,550))
  }
  const base=(page?Math.min(sh*.133,w*.072):Math.min(sh*(mobile ? .175 : .205),w*.097))*d.scale/100
  const title=d.titles[page],lines=title==='Beyond the trail.'?['Beyond','the trail.']:[title]
  const tx=x+w*.07,ty=sy+(page ? .187 : mobile ? .35 : .415)*sh
  const maxW=page?w*.47:w*.59
  let tw=0
  lines.forEach((v,i)=>{tw=Math.max(tw,Math.min(maxW,txt(v,tx,ty+(i-(lines.length-1)/2)*base*.96,base,620,white,'left',maxW,family,-.05)))})
  const size=mobile?13:clamp(w*.023,14,18)
  g.font='580 '+size+'px '+fonts;g.letterSpacing='-.25px'
  const bw=Math.min(w*(page ? .37 : .55),g.measureText(d.text[page]).width+size*5.2)
  const bh=mobile?30:clamp(size*2.88,36,51)
  const bx=page?x+w*.935-bw:tx,by=page?ty-bh/2:Math.min(sy+sh-bh-14,sy+sh*.713)
  box(bx,by,bw,bh,Math.min(bh/2,style.radius),style.fill)
  txt(d.text[page],bx+size*1.24,by+bh/2+1,size,560,ink(style.fill),'left',bw-size*3.85)
  icon('ArrowRight',bx+bw-size*1.55,by+bh/2,size*1.16,ink(style.fill))
  if(!bare&&!bg()){
    const target=(kind,left,top,width,height)=>{
      const action=()=>{
        s.target=kind
        if(s.mode==='Browse'){go(1-page);return}
        if(s.mode==='Comment'){startText('note');return}
        s.panel='Inspect';draw(4)
      }
      const over=hits(kind,left-3,top-4,width+6,height+8,action)
      const selected=s.mode==='Design'&&kind===s.target&&s.panel==='Inspect'
      if(!over&&!selected)return
      box(left-2,top-2,width+4,height+4,0,null,blue,2)
      if(!selected)return
      for(const a of [left-2,left+width+2])for(const b of [top-2,top+height+2])box(a-3,b-3,6,6,0,white,blue,1.5)
      if(top>sy+21&&!mobile){
        box(left-3,top-23,kind==='button'?49:59,18,4,blue)
        txt(kind==='button'?'Button':'Heading',left+3,top-13,11,520,white)
      }
    }
    target('heading',tx,ty-base*lines.length*.48,tw,base*lines.length*.96)
    target('button',bx,by,bw,bh)
    for(const kind of ['button','heading']){
      const notes=d.notes.filter(n=>n.page===page&&n.target===kind)
      if(!notes.length)continue
      const size=mobile?24:28
      const px=kind==='heading'?Math.min(tx+tw+size,x+w-size):Math.min(bx+bw+size*.7,x+w-size*.65)
      const py=kind==='heading'?ty:by-size*.36
      const name=kind==='button'?'Feedback pin':'Heading pin'
      const hot=hits(name,px-17,py-17,34,34,()=>{s.target=kind;setMode('Comment')})
      const r=hot?size/2+2:size/2
      g.save();g.shadowColor='#17203f44';g.shadowBlur=6*ratio;g.shadowOffsetY=2*ratio
      box(px-r,py-r,r*2,r*2,[r,r,r,3],blue,white,2)
      g.restore()
      txt(notes.length,px,py+.5,mobile?11:13,650,white,'center')
    }
  }
  g.restore()
}
function slider(name,x,y,width,value,max,update,min=0){
  const v=(value-min)/(max-min)
  box(x,y-2,width,4,2,line);box(x,y-2,width*v,4,2,blue)
  box(x+v*width-7,y-7,14,14,7,white,blue,2)
  hits(name,x-6,y-14,width+12,28,p=>update(Math.round(min+clamp((p-x)/width,0,1)*(max-min))),'slider',{value,min,max,update})
}
function panel(){
  const {x,y,w,h}=side,L=x+16,R=x+w-16,A=R-L
  box(x,y,w,h,0,white);box(x,y,mobile?w:1,mobile?1:h,0,line)
  const unit=Math.min(1.09,(h-20)/435),u=mobile?clamp(unit,.53,.88):unit
  const at=v=>y+9+v*u
  const heading=s.target==='heading'
  const value=heading?s.doc.titles[s.page]:s.doc.text[s.page]
  const style=s.doc.styles[s.page]
  if(bg()){reviewPanel(L,at,A);return}
  group(['Inspect','System','Playtest'],s.panel,L,at(0),A,mobile?31:36,setPanel)
  const q=mobile?y+48:at(50)
  if(s.panel==='Playtest'){
    txt('Find a rain jacket',L,at(88),18,610)
    txt(s.running?'Recording visits and marks':s.events.length?'Task ended':'Follow the shop button to start.',L,at(121),13,450,muted)
    control('Record',L,at(146),A*.58,36,s.running?'Finish':'Start test',toggleTest,{dark:true,glyph:s.running?'CircleStop':'CircleDot'})
    control('Mark',L+A*.61,at(146),A*.39,36,'Stuck',()=>{record(s,'Stuck');draw(1)},{off:!s.running})
    txt('Timeline',L,at(220),14,600)
    if(!s.events.length)txt('No steps yet',L,at(269),14,450,muted)
    s.events.slice(-4).forEach((event,i)=>{
      const ty=at(265+i*43)
      txt((event.ms/1000).toFixed(1)+'s',L,ty,12,460,muted)
      txt(event.action+' · '+(event.page===pages[0]?'Home':'Collection'),L+56,ty,13,550,event.action==='Stuck'?'#C84E19':black,'left',A-56)
    })
    return
  }
  if(s.mode==='Comment'){
    const notes=s.doc.notes.filter(n=>n.page===s.page&&n.target===s.target).reverse()
    commentIndex=clamp(commentIndex,0,Math.max(notes.length-1,0))
    const current=notes[commentIndex]
    txt(heading?'Heading':'Button',L,at(81),15,600)
    if(current){
      if(notes.length>1){
        control('Previous note',R-103,at(81)-15,30,30,'',()=>{commentIndex--;draw()},{glyph:'ArrowLeft',off:!commentIndex,plain:true})
        txt((commentIndex+1)+' / '+notes.length,R-52,at(81)+1,12,510,muted,'center',40)
        control('Next note',R-30,at(81)-15,30,30,'',()=>{commentIndex++;draw()},{glyph:'ArrowRight',off:commentIndex===notes.length-1,plain:true})
      }
      box(L,at(110),A,162*u,10,'#F3F5F9')
      txt(current.author,L+12,at(110)+18,13,620,blue)
      wrap(current.note,L+12,at(110)+39,A-24,13,black,Math.floor((162*u-35)/17),17)
    }else txt('No comments here yet.',L,at(155),14,450,muted)
    control('Add comment',L,at(298),A,36,'Add comment',()=>startText('note'),{dark:true,glyph:'MessageSquare'})
    control('Edit element',L,at(366),A,35,'Edit this element',()=>setMode('Design'),{soft:true,glyph:'MousePointer2'})
    return
  }
  if(s.mode==='Browse'&&s.panel!=='System'){
    txt('Terrain',L,at(87),20,620)
    wrap('Follow the link to check both pages. Try a change in Design, then compare the buttons.',L,at(135),A,14,muted,4,19)
    control('Visit',L,at(247),A,36,s.page?'Back to home':'Shop trail gear',()=>go(1-s.page),{dark:true,glyph:'ArrowRight'})
    control('Edit button',L,at(322),A,36,'Edit button',()=>setMode('Design'),{soft:true,glyph:'MousePointer2'})
    return
  }
  const system=s.panel==='System'
  if(system||heading){
    txt(system?'Site typography':'Heading text',L,at(84),15,620)
    if(heading&&!system)control('Edit label',L,at(109),A,33,value,()=>startText('text'),{soft:true,glyph:'Pencil'})
    else txt('Shared across both pages',L,at(120),13,450,muted)
    group(['Original','Serif','Mono'],s.doc.family,L,at(166),A,34,n=>commit(d=>d.family=n,1))
    txt('Heading size',L,at(259),13,570)
    txt(s.doc.scale+'%',R,at(259),12,460,muted,'right')
    slider('Scale',L+5,at(304),A-10,s.doc.scale,115,v=>s.doc.scale=v,75)
    control('Shared buttons',L,at(363),A,34,'Edit shared buttons',()=>{
      commit(d=>{d.shared=true;d.styles[1-s.page]={...style}});s.target='button';s.mode='Design';s.panel='Inspect';draw(4)
    },{accent:true,glyph:'LayoutGrid'})
    return
  }
  const n=s.doc.notes.filter(n=>n.page===s.page&&n.target==='button').at(-1)
  const cardH=mobile?49:Math.max(81,at(143)-q)
  const noteHover=n&&hits('Feedback',L,q,A,cardH,()=>setMode('Comment'))
  box(L,q,A,cardH,9,noteHover?'#EAF1FF':'#F3F6FB')
  if(!mobile){
    if(n?.author==='Maya'){clip(L+11,q+10,21,21,11);g.drawImage(art.maya,L+11,q+10,21,21);g.restore()}
    txt(n?.author||'Component',L+(n?.author==='Maya'?39:11),q+21,13,600)
    if(n)icon('MessageSquare',R-18,q+21,15,muted)
  }
  wrap(n?.note||'Same button style, different label.',L+11,q+(mobile?16:47),A-22,13,black,2,mobile?16:18)
  const actionY=at(mobile?164:176)
  const restore=value===suggestions[s.page]
  txt('Button text',L,actionY,13,560)
  control('Try fix',R-84,actionY-14,84,28,restore?'Restore':'Try fix',()=>commit(d=>d.text[s.page]=restore?labels[s.page]:suggestions[s.page],1),{accent:true,glyph:restore?'Undo2':'Wand2',size:13})
  const ty=actionY+19
  const over=hits('Edit label',L,ty,A,34,()=>startText('text'))
  box(L,ty,A,34,7,white,over?blue:'#D9DDE5')
  txt(value,L+11,ty+17.5,13,460,black,'left',A-41)
  icon('Pencil',R-17,ty+17,14,muted)
  txt('Fill',L,at(261),13,560);txt(style.fill,R,at(261),12,460,muted,'right')
  fills.forEach((color,i)=>{
    const cx=L+13+i*(A-26)/6,cy=at(296),r=11.5
    box(cx-r,cy-r,r*2,r*2,r,color,'#15193120')
    if(color===style.fill||hover==='Color '+i)box(cx-r-3,cy-r-3,r*2+6,r*2+6,r+3,null,blue,1.7)
    if(color===style.fill)icon('Check',cx,cy,14,ink(color))
    hits('Color '+i,cx-15,cy-15,30,30,()=>commit(()=>applyStyle(s,'fill',color),1))
  })
  txt('Corners',L,at(343),13,565);txt(style.radius+' px',R,at(343),12,460,muted,'right')
  slider('Corners',L+6,at(374),A-12,style.radius,28,v=>applyStyle(s,'radius',v))
  const cy=at(418)
  box(L,cy-8,16,16,4,s.doc.shared?blue:white,s.doc.shared?blue:'#C2C7CF')
  if(s.doc.shared)icon('Check',L+8,cy,13,white)
  txt('Apply style to both pages',L+24,cy+.5,13,470,black,'left',A-24)
  hits('Shared',L,cy-15,A,30,()=>{
    commit(d=>{
      d.shared=!d.shared
      if(d.shared)d.styles[1-s.page]={...style}
    },1)
  })
}
function reviewPanel(x,at,w){
  const data=handoff(s)
  const changes=data.edits.filter(e=>!e.url||e.url===pages[s.page]).flatMap(e=>
    Object.entries(e.set).map(([field,to])=>({selector:e.selector,field,from:e.original[field],to})))
  for(const note of data.feedback){
    if(note.url===pages[s.page])changes.push({...note,field:'comment'})
  }
  changeIndex=clamp(changeIndex,0,Math.max(changes.length-1,0))
  const item=changes[changeIndex]
  txt(s.screen==='share'?'Review & export':'Before and after',x,at(24),17,620)
  group(['Home','Collection'],s.page?'Collection':'Home',x,at(55),w,34,n=>{
    changeIndex=0;s.page=+(n==='Collection');s.split=.52;draw(2)
  })
  if(item){
    txt(item.selector+'  /  '+item.field,x,at(138),12,540,black,'left',w-(changes.length>1?99:0),'Menlo, monospace')
    if(changes.length>1){
      control('Previous change',x+w-94,at(138)-15,29,30,'',()=>{changeIndex--;draw()},{glyph:'ArrowLeft',plain:true,off:!changeIndex})
      txt((changeIndex+1)+' / '+changes.length,x+w-47,at(138),12,520,muted,'center',35)
      control('Next change',x+w-29,at(138)-15,29,30,'',()=>{changeIndex++;draw()},{glyph:'ArrowRight',plain:true,off:changeIndex===changes.length-1})
    }
  }
  if(item?.note){
    box(x,at(161),w,at(260)-at(161),7,'#F3F5F9')
    wrap(item.author+' · '+item.note,x+10,at(161)+15,w-20,13,black,Math.floor((at(260)-at(161)-9)/17),17)
  }else if(item){
    const row=(v,y,sign,bg,fg)=>{
      box(x,y,w,28,5,bg)
      txt(sign,x+9,y+14,14,510,fg)
      const swatch=String(v).startsWith('#')
      if(swatch)box(x+27,y+7,14,14,4,v,'#0002')
      txt(v,x+(swatch?48:27),y+14.5,13,510,fg,'left',w-(swatch?58:38))
    }
    row(item.from,at(161),'−','#FFF1EE','#983922')
    row(item.to,at(161)+31,'+','#EAF8F0','#186545')
  }else{
    txt('No changes on this page',x,at(144),14,570)
    wrap('Add a comment or edit the design to include this page in your review.',x,at(180),w,13,muted)
  }
  const hh=at(269)
  control('Save HTML',x,hh,w,35,'Save review.html',()=>download(true),{dark:true,glyph:'Download'})
  const size=(w-8)/2
  control('Save JSON',x,hh+42,size,33,'JSON',()=>download(false),{soft:true,glyph:'Braces'})
  control('Copy brief',x+size+8,hh+42,size,33,'Copy brief',copyBrief,{soft:true,glyph:'Copy'})
  control('Continue editing',x,at(392),w,31,'Continue editing',shareClose,{plain:true,glyph:'MousePointer2'})
}
function compareScene(){
  const {x,y,w,h}=scene
  const nav=mobile?34:clamp(w*.09,46,66)
  const view=s.compareView
  website(scene,s.page,view!=='After',true)
  if(view==='Split'){
    const dx=x+w*s.split,mid=y+(h+nav)/2
    clip(dx,y+nav,x+w-dx,h-nav)
    website(scene,s.page,false,true)
    g.restore()
    box(dx-1,y+nav,2,h-nav,0,white)
    box(dx-18,mid-18,36,36,18,white,line)
    icon('MoveHorizontal',dx,mid,19)
    hits('Divider',x,y+nav,w,h-nav,p=>s.split=clamp((p-x)/w,.04,.96),'slider',
      {min:4,max:96,value:Math.round(s.split*100),update:n=>s.split=n/100})
  }
  const sw=mobile?185:226,bh=mobile?32:36
  box(x+w-sw-14,y,sw+14,nav,0,white)
  group(['Before','Split','After'],view,x+w-sw-6,y+(nav-bh)/2,sw,bh,n=>{s.compareView=n;draw(4)})
}
function transport(){
  const {x,w}=frame
  const y=frame.y+frame.h+(full?12:5),active=playing(),done=tour.index===steps.length-1
  const tips={
    Reset:'Reset edits and comments · Undo to restore',Undo:'Undo the last change',Redo:'Redo the last change',
    Compare:'Compare before and after',Share:'Review changes and export',Expand:full?'Return to the guide':'Open the full-screen demo',
    'Exit tour':'Return to your own edits',Pages:'Switch between home and collection',
    'Try fix':s.doc.text[s.page]===suggestions[s.page]?'Restore the original text':'Try “'+suggestions[s.page]+'” on this button',
    'Edit label':'Type a new label on this page',Shared:'Keep the fill and corners in sync across pages',
    heading:'Select this heading',button:'Select this button','Feedback pin':'Open feedback for this element',
    Tour:'Play the guided review · 18 seconds'
  }
  const help=playing()||mobile?'':tips[focus||hover]
  const count=handoff(s).edits.length
  const hint=bg()?(s.compareView==='Split'?'Drag the divider to compare.':'Switch between Before, Split and After.'):
    s.panel==='Playtest'?s.running?'Mark a hesitation or follow the shop link.':'Start a test to capture the shopper’s path.':
    s.panel==='System'?'Try a new heading style on both pages.':
    s.mode==='Comment'?'Select a heading or button to leave a note.':
    s.mode==='Browse'?'Follow the link to check the other page.':
    count?'Choose Share to inspect your edits.':'Try a clearer button label with Try fix.'
  const message=flash||help||(active?(tour.exploring?'Tour copy · Your earlier edits are saved.':steps[tour.index][0]):hint)
  const bh=mobile?32:38
  const pause=active&&!tour.paused&&!done
  const controlsW=mobile?Math.min(w-8,380):w-(full?0:16)
  const X=x+(w-controlsW)/2
  if(!full)box(0,y-5,W,1,0,line)
  box(X,y,controlsW,bh+4,11,white)
  control('Tour',X+3,y+2,112,bh,!active?'Play tour':done?'Replay':pause?'Pause':'Resume',toggleTour,{plain:true,glyph:pause?'Pause':done?'RotateCw':'Play',accent:!active})
  let right=X+controlsW-4
  const tool=(name,glyph,action,off=false)=>{
    right-=mobile?33:39
    control(name,right,y+2,mobile?33:39,bh,'',action,{plain:true,glyph,off})
  }
  if(full)tool('Expand','X',()=>expand(false))
  if(active){
    control('Exit tour',right-81,y+2,81,bh,'Exit tour',()=>endTour(true),{plain:true});right-=81
    tool('Next','ArrowRight',()=>runStep(tour.index+1),done)
    if(!mobile||right-X>=164)txt((tour.index+1)+' / '+steps.length,right-8,y+bh/2+3,12,550,muted,'right')
    right-=45
  }else{
    tool('Reset','RotateCw',reset)
    tool('Redo','Redo2',()=>doUndo(true),!s.future.length)
    tool('Undo','Undo2',()=>doUndo(false),!s.history.length)
  }
  if(mobile){
    txt(message,W/2,y+53,12,490,full?white:muted,'center',W-22)
  }else txt(message,(X+118+right)/2,y+bh/2+3,13,460,muted,'center',right-X-135)
}
function compose(){
  g.setTransform(1,0,0,1,0,0)
  if(full)g.drawImage(wallpaper,0,0)
  else{g.fillStyle=white;g.fillRect(0,0,atlas.width,atlas.height)}
  g.scale(ratio,ratio)
  fields=[]
  const {x,y,w,h}=frame
  g.save();if(full){g.shadowColor='#1721313D';g.shadowBlur=16*ratio;g.shadowOffsetY=4*ratio}
  box(x,y,w,h,14,white);g.restore()
  clip(x,y,w,h,full?14:0)
  toolbar()
  if(bg())compareScene()
  else website(scene,s.page)
  panel()
  if(s.menu)drawMenu()
  g.restore()
  transport()
  if(editor)drawEditor()
  const f=fields.find(a=>a.name===focus)
  if(f)box(f.x,f.y,f.w,f.h,6,null,blue,2)
}
function draw(effect=0,dir=1){
  if(!engine||!wallpaper)return
  cancelAnimationFrame(paintId)
  compose()
  engine.upload(atlas)
  const duration=(!effect||reduced.matches)?0:(playing()?[0,530,600,640,280]:[0,310,390,365,195])[effect]
  const start=performance.now(),[ox,oy]=origin
  const tick=now=>{
    const t=duration?clamp((now-start)/duration,0,1):1
    engine.draw(t,effect,ox,oy,dir)
    paintId=t<1?requestAnimationFrame(tick):0
  }
  tick(start)
}
function resize(){
  if(!engine)return
  const bounds=canvas.getBoundingClientRect()
  if(!bounds.width||!bounds.height)return
  const signature=[bounds.width,bounds.height,devicePixelRatio,full].join(':')
  if(resize.signature===signature)return
  resize.signature=signature
  mobile=bounds.width<=620||bounds.width/bounds.height<.98
  W=mobile?clamp(bounds.width,324,585):clamp(bounds.width,full?944:758,1620)
  H=W*bounds.height/bounds.width
  if(mobile&&H<680){W*=680/H;H=680}
  if(full&&!mobile&&H<610){W*=610/H;H=610}
  ratio=Math.min(Math.max(1,devicePixelRatio)*bounds.width/W,2.1,3200/W,3000/H)
  canvas.width=atlas.width=Math.round(W*ratio);canvas.height=atlas.height=Math.round(H*ratio)
  engine.resize(atlas.width,atlas.height);geometry();wallpaper=full?makeBackdrop():atlas;draw()
}
function expand(on){
  full=on
  document.body.classList.toggle('expanded',on)
  if(on&&location.hash!=='#demo')history.replaceState(null,'','#demo')
  if(!on&&location.hash==='#demo')history.replaceState(null,'',location.pathname+location.search)
  resize()
  if(on)canvas.focus({preventScroll:true})
  else if(!document.querySelector('#overview').hidden){
    document.querySelector('#open').focus({preventScroll:true})
    if(canvas.getBoundingClientRect().bottom<0)canvas.scrollIntoView({block:'center',behavior:'instant'})
  }
}
function notify(text){
  flash=text;clearTimeout(flashTimer);draw()
  flashTimer=setTimeout(()=>{flash='';draw()},2200)
}
function commit(action,fx=0){change(s,action);draw(fx)}
function doUndo(reverse){undo(s,reverse);draw(4)}
function reset(){
  // Keep the playtest timeline intact. Undo restores the previous document.
  editor=null;hover='';commentIndex=0;changeIndex=0
  commit(d=>Object.assign(d,initial().doc),3)
}
function go(page){
  s.menu=false;s.screen='edit';navigate(s,page)
  if(s.panel!=='Playtest')s.panel='Inspect'
  draw(2,page?1:-1)
}
function setMode(mode){
  commentIndex=0
  s.screen='edit';s.mode=mode;s.panel='Inspect';s.menu=false;draw(4)
}
function setPanel(panel){
  s.panel=panel;s.mode=panel==='Playtest'?'Browse':'Design';draw(4)
}
function toggleTest(){
  if(s.running){record(s,'Finish');s.running=false}
  else{s.running=true;s.started=performance.now();s.events=[];record(s,'Start')}
  draw(1)
}
function compare(){changeIndex=0;if(bg())shareClose();else{s.screen='compare';s.compareView='Split';s.split=.52;draw(3)}}
function share(){changeIndex=0;if(bg())shareClose();else{s.screen='share';s.compareView='After';s.menu=false;s.split=.52;draw(3)}}
function shareClose(){s.screen='edit';draw(3,-1)}
function startText(kind){
  const value=kind==='note'?'':s.doc[s.target==='heading'?'titles':'text'][s.page]
  editor={kind,value,selection:true,limit:kind==='note'?150:26,title:kind==='note'?'Add a comment':s.target==='heading'?'Edit heading':'Edit button text'}
  if(navigator.maxTouchPoints&&matchMedia('(pointer:coarse)').matches){
    const val=prompt(editor.title,value)
    if(val?.trim()){editor.value=val.slice(0,editor.limit);finishEditor(true)}
    else finishEditor(false)
    return
  }
  draw()
}
function finishEditor(save){
  if(!editor)return
  const {kind,value}=editor
  editor=null
  if(save&&value.trim()){
    change(s,d=>{
      if(kind==='note')d.notes.push({author:'You',page:s.page,target:s.target,note:value.trim()})
      else d[s.target==='heading'?'titles':'text'][s.page]=value.trim()
    })
    if(kind==='note'){s.mode='Comment';commentIndex=0;record(s,'Comment')}
  }
  draw(save?1:0)
}
function drawEditor(){
  fields=[]
  const w=Math.min(W-40,410),x=(W-w)/2,y=H/2-114
  box(0,0,W,H,0,'#0E142458')
  box(x,y,w,224,18,white)
  txt(editor.title,x+20,y+28,18,615)
  box(x+20,y+54,w-40,88,9,editor.selection&&editor.value?'#E7EEFF':white,blue,1.6)
  wrap(editor.value+(editor.selection&&editor.value?'':'│'),x+32,y+74,w-65,15,black,4,18)
  hits('Text',x+20,y+54,w-40,88,()=>{editor.selection=false;draw()})
  txt(editor.value.length+'/'+editor.limit,x+20,y+185,12,500,muted)
  control('Cancel',x+w-199,y+163,80,40,'Cancel',()=>finishEditor(false),{soft:true})
  control('Save',x+w-111,y+163,91,40,'Save',()=>finishEditor(true),{dark:true,off:!editor.value.trim()})
}
function insert(text){
  editor.value=((editor.selection?'':editor.value)+text.replace(/\s+/g,' ')).slice(0,editor.limit)
  editor.selection=false;draw()
}
async function copyBrief(){
  try{await navigator.clipboard.writeText(brief(handoff(s)));notify('Brief copied')}
  catch{notify('Clipboard unavailable. Use Save JSON instead.')}
}
function exportImage(page,before){
  const width=960,height=570
  const out=new OffscreenCanvas(width,height)
  const saved=mobile;mobile=false
  const screen=g
  g=out.getContext('2d')
  try{website({x:0,y:0,w:width,h:height},page,before,true)}
  finally{g=screen;mobile=saved}
  return out.convertToBlob({type:'image/jpeg',quality:.87}).then(blob=>new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)
  }))
}
async function download(html){
  const data=handoff(s),json=JSON.stringify(data,null,2)
  let content=json
  if(html){
    const images=await Promise.all([0,1].flatMap(i=>[exportImage(i,true),exportImage(i,false)]))
    const safe=str=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
    const views=pages.map((url,i)=>'<h2>'+url+'</h2><section><figure><figcaption>Before</figcaption><img src="'+images[2*i]+'"></figure><figure><figcaption>After</figcaption><img src="'+images[2*i+1]+'"></figure></section>').join('')
    content='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Terrain · Beanie review</title><style>body{font:16px/1.5 system-ui;margin:5% auto;padding:0 5%;max-width:1100px;color:#17191d}h1,h2{letter-spacing:-.04em}h2{font-size:20px;margin-top:3em}section{display:flex;flex-wrap:wrap;gap:14px}figure{margin:0;flex:1 1 320px}img{width:100%;border-radius:8px;box-shadow:0 2px 12px #0001}figcaption{color:#646875;margin-bottom:8px}pre{padding:24px;border-radius:12px;background:#f4f5f7;white-space:pre-wrap;overflow-wrap:anywhere}summary{cursor:pointer}</style><h1>Terrain · Design review</h1><p>Beanie interactive demo</p><pre>'+safe(brief(data))+'</pre>'+views+'<h2>Developer handoff</h2><details><summary>Inspect JSON</summary><pre>'+safe(json)+'</pre></details><script type="application/json" id="beanie-demo">'+json.replaceAll('<','\\u003c')+'</script>'
  }
  const link=document.createElement('a')
  link.download=html?'Terrain-demo.html':'Terrain-demo.json'
  link.href=URL.createObjectURL(new Blob([content],{type:html?'text/html':'application/json'}))
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  notify('Review prepared')
}
const steps=[
  ['A shopper pauses at “Shop the drop.”',()=>{s.mode='Comment'}],
  ['Test a more specific label.',()=>{s.mode='Design';s.doc.text[0]=suggestions[0]}],
  ['Share the fill and corners across the site.',()=>{applyStyle(s,'fill','#CAFF75');applyStyle(s,'radius',8)}],
  ['Follow the link. The label stays local.',()=>navigate(s,1)],
  ['Try a new typeface on both pages.',()=>{s.panel='System';s.mode='Design';s.doc.family='Serif'}],
  ['Compare the result and save the review.',()=>{s.screen='share';s.compareView='After';s.page=0;s.split=.52;s.path.push(pages[0])}]
]
function schedule(){
  clearTimeout(tour.timer)
  if(!tour.paused&&tour.index<steps.length-1)tour.timer=setTimeout(()=>runStep(tour.index+1),3650)
}
function runStep(i){
  if(i>=steps.length)return
  changeIndex=0;commentIndex=0
  s.screen='edit';s.menu=false
  tour.exploring=false;tour.index=i;steps[i][1]();schedule()
  origin=[.43,.47]
  draw([4,1,1,2,1,3][i])
}
function toggleTour(){
  if(!playing()||tour.index===steps.length-1){
    if(!playing()){tour.restore=s;tour.started=performance.now()}
    tour.exploring=false
    s=initial();tour.paused=false;runStep(0)
  }else{tour.exploring=false;tour.paused=!tour.paused;schedule();draw()}
}
function endTour(restore){
  clearTimeout(tour.timer)
  if(restore){s=tour.restore;if(s.running)s.started+=performance.now()-tour.started}
  tour.index=-1;tour.restore=null;draw()
}
canvas.addEventListener('pointerleave',()=>{if(hover&&!paintId&&!drag){hover='';draw()}})
const pos=e=>{
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]
}
const fieldAt=(x,y)=>fields.findLast(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h)
function activate(f,x,y){
  if(playing()&&!['Tour','Next','Exit tour','Expand'].includes(f.name)){
    clearTimeout(tour.timer);tour.paused=true;tour.exploring=true
  }
  origin=[x/W,y/H]
  f.act(x,y)
}
canvas.addEventListener('pointermove',e=>{
  const [x,y]=pos(e)
  if(drag?.field.kind==='slider'){
    drag.field.act(x,y)
    if(!sliderFrame)sliderFrame=requestAnimationFrame(()=>{sliderFrame=0;draw()})
    return
  }
  if(e.pointerType==='touch')return
  const f=fieldAt(x,y)
  canvas.style.cursor=f?.kind==='slider'?'ew-resize':f?'pointer':'default'
  const next=f?.name||''
  if(next!==hover&&!paintId&&!drag){hover=next;focus='';draw()}
})
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  const [x,y]=pos(e),field=fieldAt(x,y)
  focus=''
  if(!field){if(s.menu){s.menu=false;draw()}return}
  canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
  drag={field,prior:structuredClone(s.doc)}
  if(field.kind==='slider'){activate(field,x,y);draw()}
})
function release(e){
  if(!drag||!e.isPrimary)return
  const {field,prior}=drag
  drag=null
  const [x,y]=pos(e)
  if(field.kind==='slider'){
    if(e.type==='pointercancel'){
      s.doc=prior
      if(field.name==='Divider')s.split=field.value/100
      draw();return
    }
    field.act(x,y)
    if(field.name!=='Divider'&&JSON.stringify(prior)!==JSON.stringify(s.doc)){
      s.history.push(prior);s.future=[]
    }
    draw()
  }else if(e.type==='pointerup'&&fieldAt(x,y)?.name===field.name)activate(field,x,y)
}
canvas.addEventListener('pointerup',release)
canvas.addEventListener('pointercancel',release)
canvas.addEventListener('blur',()=>{if(focus){focus='';draw()}})
canvas.addEventListener('paste',e=>{if(editor){e.preventDefault();insert(e.clipboardData.getData('text'))}})
canvas.addEventListener('keydown',e=>{
  const k=e.key,mod=e.metaKey||e.ctrlKey
  if(k==='Tab'){
    const i=fields.findIndex(f=>f.name===focus)
    const f=fields[i<0?(e.shiftKey?fields.length-1:0):i+(e.shiftKey?-1:1)]
    if(!f&&!full){canvas.setAttribute("aria-label","Beanie demo");return}
    focus=(f||fields[e.shiftKey?fields.length-1:0]).name
    canvas.setAttribute('aria-label','Beanie demo · '+focus)
    e.preventDefault();draw();return
  }
  const f=fields.find(a=>a.name===focus)
  if(editor){
    if(k==='Escape')finishEditor(false)
    else if(k==='Enter')finishEditor(focus!=='Cancel')
    else if(mod&&k==='a'){editor.selection=true;draw()}
    else if(k==='Backspace'||k==='Delete'){
      editor.value=editor.selection?'':Array.from(editor.value).slice(0,-1).join('');editor.selection=false;draw()
    }else if(k.length===1&&!mod)insert(k)
    else return
  }else if(k==='Escape'){
    if(s.menu){s.menu=false;draw()}
    else if(playing())endTour(true)
    else if(bg())shareClose()
    else if(full)expand(false)
    else return
  }else if((k==='Enter'||k===' ')&&f)activate(f,f.x+f.w/2,f.y+f.h/2)
  else if(f?.kind==='slider'&&['ArrowRight','ArrowLeft','Home','End'].includes(k)){
    const value=k==='Home'?f.min:k==='End'?f.max:clamp(f.value+(k==='ArrowRight'?1:-1),f.min,f.max)
    commit(()=>f.update(value))
  }else if(mod&&k.toLowerCase()==='z')doUndo(e.shiftKey)
  else if(!mod&&k.toLowerCase()==='t')toggleTour()
  else return
  e.preventDefault()
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&playing()){tour.paused=true;schedule();draw()}
})
function route(){
  if(location.hash==='#demo'&&!full)expand(true)
  else if(location.hash!=='#demo'&&full)expand(false)
  if(document.querySelector('#overview').hidden&&playing()){tour.paused=true;schedule()}
}
window.addEventListener('hashchange',route)
document.querySelector('#open').onclick=e=>{e.preventDefault();expand(true)}
async function boot(){
  await Promise.all(['trail','gear','maya'].map(async name=>{
    const response=await fetch(new URL('../images/'+name+'.jpg',import.meta.url))
    art[name]=await createImageBitmap(await response.blob())
  }))
  await document.fonts.ready
  engine=await renderer(canvas,()=>{canvas.dataset.renderer='lost';flash='Graphics device lost. Reload to restart.'})
  resize();route();canvas.dataset.renderer=engine.name
  new ResizeObserver(resize).observe(canvas)
  window.addEventListener('resize',resize)
}
boot().catch(err=>{console.error(err);canvas.style.visibility="hidden";document.querySelector('#open').href='terrain.html';document.querySelector('#open').onclick=null})
