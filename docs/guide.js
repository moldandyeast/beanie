const menu=document.querySelector('#menu')
const links=[...document.querySelectorAll('nav a[href^="#"]')]
function setMenu(open){menu.setAttribute('aria-expanded',String(open))}
menu.onclick=()=>setMenu(menu.getAttribute('aria-expanded')!=='true')
document.addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)})
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)})
function showSection(){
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
 if(location.hash!=='#demo')window.scrollTo(0,0)
}
window.addEventListener('hashchange',showSection)
showSection()
