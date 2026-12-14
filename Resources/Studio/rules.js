// One data format for user scripts, the inspector and agent previews. No script evaluation.
;(function (root, factory) {
  const api = factory()
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.Beanie = api
})(globalThis, function () {
  'use strict'
  const properties = new Set(('width height min-width max-width min-height max-height margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left gap row-gap column-gap display flex-direction flex-wrap align-items justify-content background-color color font-size font-weight font-style font-family line-height letter-spacing text-align text-transform opacity border-radius border-width border-style border-color box-shadow overflow object-fit translate rotate z-index visibility grid-template-columns transition-duration transition-delay transition-timing-function animation-duration animation-delay animation-timing-function').split(' '))
  const unitless = new Set(['opacity','line-height','font-weight','z-index'])
  const fail = message => { throw new TypeError(message) }
  const sensitive = 'script,style,link,meta,noscript,template,iframe,object,embed,input,textarea,select,option,[contenteditable]:not([contenteditable=false])'
  const object = v => !!v && typeof v === 'object' && !Array.isArray(v)
  function target(selector, index) {
    if (typeof selector !== 'string' || !selector.trim() || selector.length > 512 || /[{}\0]|:visited\b/i.test(selector)) fail('Expected a CSS selector of 1–512 characters.')
    if (index !== undefined && (!Number.isSafeInteger(index) || index < 0)) fail('Use a zero-based match index.')
    return {selector:selector.trim(), ...(index === undefined ? {} : {index})}
  }
  function normalize(set) {
    if (!object(set)) fail('Expected a property map.')
    const result = {}
    for (let [name, value] of Object.entries(set)) {
      if (name==='padding'||name==='margin') {
        const parts = typeof value==='string'?value.trim().split(/\s+(?![^()]*\))/):[value]
        if(parts.length>4)fail('Expected 1–4 spacing values.')
        const [t,r=t,b=t,l=r]=parts
        for(const [side,v] of Object.entries({top:t,right:r,bottom:b,left:l}))
          Object.assign(result,normalize({[name+'-'+side]:v}))
        continue
      }
      if (/^class:[^\s\0]{1,120}$/.test(name)) {
        if(!['add','remove'].includes(value))fail('Use add or remove for a class.')
      } else if (['attr:alt','attr:aria-label','attr:title'].includes(name)) {
        if(typeof value!=='string'||value.length>512)fail('Expected a short text attribute.')
      } else if (name === 'text') {
        if (typeof value !== 'string' || value.length > 2000) fail('Expected plain text up to 2,000 characters.')
      } else {
        name = name.replace(/[A-Z]/g, c => '-'+c.toLowerCase())
        if (!properties.has(name)) fail('Unsupported CSS property: '+name)
        if (Number.isFinite(value)) value = String(value)+(unitless.has(name) ? '' : 'px')
        if (typeof value !== 'string' || !value.trim() || value.length > 512 ||
            /[\\{};<>!]|\/\*|(?:url|image|image-set|attr|paint|var)\s*\(/i.test(value) ||
            (globalThis.CSS?.supports && !CSS.supports(name,value))) fail('Invalid value for '+name)
      }
      result[name] = value
    }
    return result
  }
  function rules(input) {
    const list = Array.isArray(input) ? input : [input]
    if (!list.length || list.length > 32) fail('Supply 1–32 rules.')
    return list.map(item => {
      const r = item instanceof Selection ? item.toJSON() : item
      if (!object(r) || Object.keys(r).some(k => !['selector','index','set'].includes(k))) fail('Use only selector, index and set.')
      const set = normalize(r.set)
      if (!Object.keys(set).length) fail('Add at least one CSS or text change.')
      return {...target(r.selector,r.index),set}
    })
  }
  function select(root, spec, exclude) {
    const {selector,index} = target(spec.selector,spec.index)
    let matches
    try { matches = [...root.querySelectorAll(selector)] }
    catch { fail('Invalid CSS selector: '+selector) }
    const items = matches.filter(el => el !== exclude && el.style && !el.closest(sensitive))
    return index === undefined ? items : items.slice(index,index+1)
  }
  // Work only with direct text nodes. Retain child icons, event handlers and identity.
  function textNodes(el) {
    return [...el.childNodes].filter(n => n.nodeType === 3 && n.data.trim())
  }
  function changeAttribute(el,key,value) {
    const isClass=key.startsWith('class:'),name=key.slice(key.indexOf(':')+1)
    if(isClass) {
      const was=el.classList.contains(name),next=value==='add'
      el.classList.toggle(name,next)
      return ()=>{if(el.classList.contains(name)===next)el.classList.toggle(name,was)}
    }
    const previous=el.getAttribute(name)
    el.setAttribute(name,value)
    return ()=>{
      if(el.getAttribute(name)===value){
        if(previous===null)el.removeAttribute(name)
        else el.setAttribute(name,previous)
      }
    }
  }
  function apply(input, root=globalThis.document, exclude) {
    const plans = rules(input).map(r => ({...r, nodes:select(root,r,exclude)}))
    const undo = []
    function restore() {
      while (undo.length) undo.pop()()
    }
    try {
      for (const {nodes,set} of plans) for (const el of nodes) {
        for (const [k,v] of Object.entries(set)) {
          if (k.includes(':')) undo.push(changeAttribute(el,k,v))
          else if (k === 'text') {
            const nodes = textNodes(el)
            if (!nodes.length) fail('Text edits need an element with direct text.')
            nodes.forEach((node,i) => {
              const previous = node.data, next = i ? '' : v
              undo.push(()=>{if(node.data === next)node.data = previous})
              node.data = next
            })
          } else {
            const old = el.style.getPropertyValue(k), priority = el.style.getPropertyPriority(k)
            el.style.setProperty(k,v,'important')
            const written = el.style.getPropertyValue(k)
            undo.push(()=>{
              if(el.style.getPropertyValue(k) === written && el.style.getPropertyPriority(k) === 'important')
                el.style.setProperty(k,old,priority)
            })
          }
        }
      }
      return {counts:plans.map(p=>p.nodes.length),restore}
    } catch (e) { restore(); throw e }
  }
  class Selection {
    constructor(selector,index,set={},request) {
      this.target = Object.freeze(target(selector,index))
      this.set = Object.freeze(set)
      this.request = request
    }
    find(selector) {
      if (this.target.index !== undefined) fail('Call find before eq.')
      return new Selection(':is('+this.target.selector+') :is('+target(selector).selector+')',undefined,this.set,this.request)
    }
    eq(index) { return new Selection(this.target.selector,index,this.set,this.request) }
    first() { return this.eq(0) }
    css(name,value) {
      const map = typeof name === 'string' ? {[name]:value} : name
      return new Selection(this.target.selector,this.target.index,{...this.set,...normalize(map)},this.request)
    }
    text(value) { return this.css('text',value) }
    attr(name,value) { return this.css('attr:'+name,value) }
    addClass(names) { return this.classes(names,'add') }
    removeClass(names) { return this.classes(names,'remove') }
    classes(names,action) {
      if(typeof names!=='string'||!names.trim())fail('Provide one or more class names.')
      return this.css(Object.fromEntries(names.trim().split(/\s+/).map(n=>['class:'+n,action])))
    }
    hide() { return this.css('display','none') }
    show(display='revert') { return this.css('display',display) }
    toJSON() { return {...this.target,set:{...this.set}} }
    apply(root) { return apply(this,root) }
    async render(options={}) {
      if (!this.request) fail('Use Beanie.connect(client, page) before render().')
      const changes = options.rules ?? (Object.keys(this.set).length ? [this] : [])
      return this.request({...this.target, padding:options.padding ?? 0, rules:rulesOrEmpty(changes)})
    }
  }
  const rulesOrEmpty = input => Array.isArray(input) && !input.length ? [] : rules(input)
  function connect(client,page) {
    if (!client?.callTool || typeof page !== 'string' || !page) fail('Provide a connected MCP client and the current page key.')
    return selector => new Selection(selector,undefined,{},async args => {
      const response = await client.callTool({name:'render_region',arguments:{...args,page}})
      const info = response.content.find(c=>c.type==='text')?.text
      const image = response.content.find(c=>c.type==='image')
      if (response.isError || !image) throw Error(info || 'No region returned.')
      return {image, ...JSON.parse(info)}
    })
  }
  // Optional shorthand for the desktop editor. Only literal arguments are accepted.
  // Never run source text in the shell or the inspected page.
  function parse(source) {
    if (typeof source !== 'string' || source.length > 65536) fail('Limit rule input to 64 KiB.')
    source = source.trim()
    if (/^[{[]/.test(source)) return rules(JSON.parse(source))
    const result = []
    let i = 0
    function space(){ while (/\s/.test(source[i] || '')) i++ }
    function take(c){
      space()
      if (source[i] !== c) fail('Expected '+c+' at position '+(i+1)+'.')
      i++
    }
    function literal(){
      space()
      const start=i
      if (source[i]==='"' || source[i]==="'"){
        const quote=source[i++]
        let value=''
        while(i<source.length){
          const c=source[i++]
          if(c===quote)return value
          if(c!=='\\'){value+=c;continue}
          const escape=source[i++]
          if(escape==="'"){value+="'";continue}
          const hex=escape==='u'?source.slice(i,i+4):''
          value+=JSON.parse('"\\'+escape+hex+'"')
          i+=hex.length
        }
        fail('Unclosed string.')
      }
      if(source[i]==='{'){
        const map=Object.create(null)
        i++;space()
        while(source[i]!=='}'){
          const key=/^[a-zA-Z][\w-]*/.exec(source.slice(i))?.[0]
          if(key)i+=key.length
          else if(!['"',"'"].includes(source[i]))fail('Expected property name.')
          const name=key||literal()
          take(':')
          space()
          if(source[i]==='{')fail('Use flat CSS properties.')
          map[name]=literal();space()
          if(source[i]!==',')break
          i++;space()
        }
        take('}');return map
      }
      const n=/^-?(?:\d+\.?\d*|\.\d+)/.exec(source.slice(start))
      if(!n)fail('Expected a string, number or CSS object at position '+(i+1)+'.')
      i+=n[0].length
      return Number(n[0])
    }
    while(i<source.length){
      take('$');take('(')
      let selection=new Selection(literal())
      take(')');space()
      while(source[i]==='.'){
        i++
        const method=/^[a-zA-Z]+/.exec(source.slice(i))?.[0]
        if(!['find','eq','first','css','text','hide','show','attr','addClass','removeClass'].includes(method))fail('Unsupported rule method.')
        i+=method.length;take('(');space()
        const args=[]
        if(source[i]!==')'){
          args.push(literal());space()
          if(source[i]===','){i++;args.push(literal())}
        }
        take(')');space()
        const expected={find:[1],eq:[1],first:[0],text:[1],attr:[2],addClass:[1],removeClass:[1],hide:[0],show:[0,1],css:[1,2]}
        if(!expected[method].includes(args.length)||method==='css'&&object(args[0])!==(args.length===1))fail('Check arguments for .'+method+'().')
        selection=selection[method](...args)
      }
      result.push(selection)
      if(source[i]===';')i++
      space()
    }
    return rules(result)
  }
  function stringify(input) {
    return rules(input).map(({selector,index,set})=>{
      const {text,...style}=set
      let extra=''
      for(const [key,value] of Object.entries(style)){
        if(!key.includes(':'))continue
        const name=JSON.stringify(key.slice(key.indexOf(':')+1))
        extra+=key.startsWith('attr:')?'.attr('+name+','+JSON.stringify(value)+')':'.'+value+'Class('+name+')'
        delete style[key]
      }
      return '$('+JSON.stringify(selector)+')'+(index===undefined?'':'.eq('+index+')')+
        (Object.keys(style).length?'.css('+JSON.stringify(style,null,2)+')':'')+
        extra+(text===undefined?'':'.text('+JSON.stringify(text)+')')+';'
    }).join('\n\n')
  }
  return Object.freeze({parse,stringify,$:selector=>new Selection(selector),rules,select,apply,connect,
    attribute(el,key,value){
      if(!key.startsWith('class:')&&!key.startsWith('attr:'))fail('Unsupported attribute.')
      normalize({[key]:value})
      return changeAttribute(el,key,value)
    }})
})
