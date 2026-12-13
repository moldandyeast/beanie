const menu=document.querySelector('#menu')
const links=[...document.querySelectorAll('nav a[href^="#"]')]
const main=document.querySelector('main')
const range=document.querySelector('.wipe input')
range.oninput=()=>range.parentNode.style.setProperty('--split',range.value+'%')
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus()}
function setMenu(open){menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){setMenu(false);menu.focus()}
})
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)})
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))setMenu(false)})
function showSection(event){
 const current=links.find(a=>a.hash===location.hash)||links[0]
 links.forEach(a=>{
  const active=a===current
  document.querySelector(a.hash).hidden=!active
  if(active)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 })
 const next=links[(links.indexOf(current)+1)%links.length]
 const a=document.querySelector('#next')
 a.href=next.hash;a.textContent=next.textContent+' →'
 document.title=current===links[0]?'Beanie — A browser for design reviews':current.textContent+' · Beanie'
 setMenu(false)
 if(location.hash!=='#demo'){
   if(event)main.focus({preventScroll:true})
   window.scrollTo(0,0)
 }
}
window.addEventListener('hashchange',showSection)
showSection()
for(const pre of document.querySelectorAll('pre')){
 const button=document.createElement('button')
 button.className='copy';button.textContent='Copy'
 button.onclick=async()=>{
  const text=pre.querySelector('code').textContent
  try{await navigator.clipboard.writeText(text);button.textContent='Copied'}
  catch{
   const highlight=document.createRange()
   highlight.selectNodeContents(pre.querySelector('code'));getSelection().removeAllRanges();getSelection().addRange(highlight)
   button.textContent='Selected'
  }
  setTimeout(()=>button.textContent='Copy',2000)
 }
 pre.prepend(button)
}
