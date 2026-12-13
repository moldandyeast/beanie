const fs=require('node:fs')
const path='Resources/Studio/assets.js'
const art=JSON.parse(fs.readFileSync(path,'utf8').trim().slice('const ART='.length,-1))
art.css=fs.readFileSync('Resources/Studio/style.css','utf8')
fs.writeFileSync(path,'const ART='+JSON.stringify(art)+';')
