const captions = {
  design: 'Try a clearer label on the exact link a tester flagged.',
  playtest: 'Mark hesitation as it happens. Link a pin to that moment in the test.',
  audit: 'Read the feedback in context and choose a finding to fix.',
  system: 'Change typography, corners and tint across the site.',
  collection: 'The collection page inherits the new look. Its return button keeps its own label.'
}
const slides = Array.from(document.querySelectorAll('[data-slide]'))
const byId = id => document.getElementById(id)
let current = 0
function show(i){
  current = (i + slides.length) % slides.length
  const key = slides[current].dataset.slide
  slides.forEach((s,j) => s.setAttribute('aria-pressed',String(j===current)))
  byId('full').href = byId('shot').src = 'images/'+key+'.jpg'
  byId('shot').alt = 'Beanie · '+slides[current].textContent+'. '+captions[key]
  byId('caption').textContent = captions[key]
  byId('counter').textContent = '0'+(current+1)+' / 05'
}
slides.forEach((button,i) => button.onclick = () => show(i))
byId('next').onclick = () => show(current+1)
byId('prev').onclick = () => show(current-1)
const range = document.querySelector('.wipe input')
range.oninput = () => range.parentNode.style.setProperty('--pos',range.value+'%')
range.oninput()
