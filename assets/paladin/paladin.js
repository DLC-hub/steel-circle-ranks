import './paladin.css'
import defaults from './paladin-config.json'
import ink from './ink.svg?raw'
import logo from '../../steel_circle_logo.png'

export const scene = document.querySelector('.gift-scene')
const box = scene.querySelector('.p-box')
const hit = scene.querySelector('.p-hit')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let inView = false, readyAt = 0

// Mount the authored paths at the same depth as the corresponding bitmap layers.
const sheet = new DOMParser().parseFromString(ink,'image/svg+xml').documentElement
sheet.querySelector('.case-mark').setAttribute('href',logo)
function layer(anchor,...names){
  const svg = sheet.cloneNode(false)
  for(const name of names) svg.append(sheet.querySelector(name))
  scene.querySelector(anchor).before(svg)
  return svg
}
layer('.p-dust','defs','#p-ink-legs')
const armor=layer('.p-cold','#p-ink-arm','#p-ink-torso')
// The elbow cup and vambrace cross in front of the abdominal plates.
const front=armor.querySelector('.p-forearm')
const near=armor.querySelector('.p-arm-joint').cloneNode(false)
near.classList.add('p-front-arm','p-metal')
near.append(front)
armor.append(near)
layer('.p-case','#p-ink-sprig','#p-ink-box').classList.add('p-case-art')
layer('.p-tag','#p-ink-tag')
layer('.p-hands','#p-ink-gloves')

// Coordinates are in the 570 x 390 source image, including editor exports.
export function apply(settings) {
  const c = {...defaults,...settings}
  const values = {...c,x:c.x/5.7+'%',y:c.y/3.9+'%',dx:c.dx/5.7+'%',dy:c.dy/3.9+'%',
    angle:c.angle+'deg',turn:c.turn+'deg',lift:(c.idle ? -c.lift : 0)+'px',
    period:6.6/c.speed+'s',interval:c.interval+'s',opacity:c.steam ? c.opacity : 0,
    elbow:c.elbow+'px',bend:c.bend+'deg',armX:c.armX+'px',armY:c.armY+'px',
    gripX:c.gripX+'px',gripY:c.gripY+'px'}
  scene.classList.toggle('p-cel',c.cel)
  for(const key of Object.keys(values)){
    const v = values[key]
    scene.style.setProperty('--p-'+key, typeof v==='boolean' ? Number(v) : v)
  }
  scene.querySelector('.p-unit').hidden = !c.visible
  scene.classList.toggle('p-active',c.interactive)
  scene.classList.toggle('p-swing',c.swing)
}
apply(defaults)

function playback(){
  scene.classList.toggle('p-paused', !inView || document.hidden)
}
new IntersectionObserver(([entry])=>{inView=entry.isIntersecting; playback()}).observe(scene)
document.addEventListener('visibilitychange',playback)

// Reuse twelve particles, with no timers or per-frame script.
for(let i=0;i<12;i++){
  const p=document.createElement('i')
  p.className=i%2?'p-flake':'p-spark'
  p.style.left=(35.74+i*1.75)+'%'
  p.style.setProperty('--drift',(i%3-1)*480+'%')
  p.style.setProperty('--wait',(i%5)*.08+'s')
  box.append(p)
}
hit.addEventListener('click',()=>{
  if(!scene.classList.contains('p-active') || scene.classList.contains('p-edit') ||
     performance.now()<readyAt || reduce.matches) return
  readyAt=performance.now()+2200
  box.classList.add('p-open')
})
box.addEventListener('animationend',e=>{
  if(e.animationName==='p-flash') box.classList.remove('p-open')
})
reduce.addEventListener('change',()=>box.classList.remove('p-open'))

