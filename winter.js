const sky = document.querySelector('.snowfall')
const ctx = sky.getContext('2d')
const lights = document.querySelector('.lights')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const rand = (a,b) => a + Math.random()*(b-a)
const clamp = x => Math.max(0,Math.min(1,x))
const tau = Math.PI*2
let width, height, mobile, time=0, quality=1, wind=0, gust=0, nextGust=0, gustStart=0

// Провод и патроны строятся по одной параболе при изменении ширины.
function garland(){
  const colors=['#ffd166','#e5484d','#72c7ff','#ffb86b','#4caf79','#eaf6ff']
  const spans=Math.max(2,Math.round(width/(mobile?135:178)))
  const step=width/spans, depth=mobile?11:17
  let wire='M0 1', snow=''
  const y=t=>1+4*depth*t*(1-t)
  const bulbs=document.createDocumentFragment()
  for(let i=0;i<spans;i++){
    wire+=`q${step/2} ${2*depth} ${step} 0`
    if(i%3!==1) snow+=`M${step*(i+.22)} ${y(.22)-1}q${step*.09} ${depth*.2} ${step*.18} ${y(.4)-y(.22)}`
    for(let n=0;n<4;n++){
      const t=(n+.5)/4, lamp=document.createElement('span')
      lamp.className='lamp'
      lamp.style.cssText=`left:${step*(i+t)-3}px;top:${y(t)}px;color:${colors[(i*4+n)%6]};--period:${rand(1.7,3.8)}s;--delay:${rand(-6,0)}s`
      lamp.innerHTML='<i><b></b></i>'
      bulbs.append(lamp)
    }
  }
  lights.innerHTML=`<svg fill="none" stroke-linecap="round"><path d="${wire}" stroke="#111916" stroke-width="3"/><path d="${wire}" stroke="#596152"/><path d="${snow}" stroke="#cfdeea" stroke-width="2.5"/></svg>`
  lights.append(bulbs)
}
let nextWave=5, waves=0
function wave(){
  const bulbs=lights.querySelectorAll('b'), reverse=++waves%4===0
  bulbs.forEach((lamp,i)=>lamp.animate([{opacity:.36},{opacity:.94},{opacity:.36}],{
    delay:2200*(reverse?bulbs.length-1-i:i)/bulbs.length,duration:950,easing:'ease-in-out'
  }))
  nextWave=time+rand(12,20)
}

// Дальний, средний и ближний планы: количество, размер, прозрачность, скорость (px/c).
const layers=[[36,16,1,2,.1,.25,9,21],[21,10,2,4,.25,.45,21,38],[8,4,4,7,.35,.6,36,61]]
const flakes=layers.map(([count,,s,S,a,A,v,V],level)=>Array.from({length:count},()=>({
  x:Math.random(),y:Math.random(),size:rand(s,S),alpha:rand(a,A),speed:rand(v,V),
  phase:rand(0,tau),spin:rand(-1,1),drift:rand(-3,3),sway:rand(.45,1.3),breeze:rand(.4,1)*(level+.4)
})))
function crystal(c,x,y,size,angle,arms=6){
  c.save(); c.translate(x,y); c.rotate(angle)
  for(let i=0;i<arms;i++){
    c.fillRect(-.55,0,1.1,size/2)
    if(size>5) c.fillRect(-1.25,size*.27,2.5,.85)
    c.rotate(tau/arms)
  }
  c.restore()
}
function snowfall(dt){
  // Сила ветра плавно затухает между порывами.
  if(time>nextGust){gust=rand(10,21)*(gust>0?-1:1);gustStart=time;nextGust=time+rand(7,15)}
  wind+=(gust*Math.exp(-.6*(time-gustStart))-wind)*dt*1.6
  ctx.clearRect(0,0,width,height)
  ctx.fillStyle='#e4f2ff'
  flakes.forEach((layer,l)=>{
    const count=Math.floor(layers[l][mobile?1:0]*quality)
    for(let i=0;i<count;i++){
      const f=layer[i], p=f.phase+time*f.sway
      f.x+=(f.drift+Math.sin(p)*(2+l*4)+wind*f.breeze)*dt/width
      f.y+=f.speed*(1+.09*Math.sin(p*.7))*dt/height
      if(f.x>1) f.x--; else if(f.x<0) f.x++
      if(f.y>1){f.y=0;f.x=Math.random()}
      ctx.globalAlpha=f.alpha*clamp(Math.min(f.y,1-f.y,f.x,1-f.x)*30)*(l===2?.86+.14*Math.sin(3*p):1)
      const x=f.x*width,y=f.y*height
      if(l===2) crystal(ctx,x,y,f.size,time*f.spin,i%2?6:4)
      else if(i%3) ctx.fillRect(x,y,f.size,f.size)
      else {ctx.beginPath();ctx.arc(x,y,f.size/2,0,tau);ctx.fill()}
    }
  })
}
function resize(){
  const w=document.documentElement.clientWidth
  mobile=w<=768
  if(w!==width){width=w;garland()}
  height=innerHeight
  const scale=Math.min(devicePixelRatio,1.25,1920/width)
  sky.width=width*scale;sky.height=height*scale
  ctx.setTransform(scale,0,0,scale,0,0)
}
// Координаты всех локальных эффектов заданы в сетке сцены, а не окна.
const scene=document.querySelector('.holiday-tree')
const canvas=scene.querySelector('canvas'), c=canvas.getContext('2d')
const frames=new Image()
frames.src=new URL('./guard-frames.png',import.meta.url).href
let visible=false, clock=0, emission=0
new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  scene.classList.toggle('moving',visible)
}).observe(scene)
new ResizeObserver(([entry])=>{
  const scale=Math.min(1.5,entry.contentRect.width/570*Math.min(devicePixelRatio,2))
  canvas.width=Math.round(570*scale);canvas.height=Math.round(424*scale)
  c.setTransform(canvas.width/570,0,0,canvas.height/424,0,0)
}).observe(scene)

const pool=n=>Array.from({length:n},()=>({life:0}))
const stream=pool(70), debris=pool(20)
function spawn(p,x,y,vx,vy,size,alpha,life,gravity,kind){
  p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.size=size;p.alpha=alpha;p.life=p.total=life
  p.gravity=gravity;p.kind=kind;p.angle=rand(0,tau);p.spin=rand(-4,4);p.wind=rand(.3,1.3)
}
function burst(x,y,n,kind='dust'){
  const limit=Math.floor((mobile?10:20)*quality)
  for(let i=0;i<limit && n;i++){
    const p=debris[i]
    if(p.life>0) continue
    const falling=kind==='clump'
    spawn(p,x,y,rand(-64,64),falling?rand(2,30):rand(-100,8),rand(1,kind==='dust'?3:6),rand(.5,1),rand(.45,1.2),180,kind)
    n--
  }
}
function particle(p,dt){
  p.life-=dt
  if(p.life<=0 || p.y>399){p.life=0;return}
  p.angle+=dt*p.spin
  p.vx+=wind*dt*p.wind;p.vy+=p.gravity*dt
  p.x+=dt*p.vx;p.y+=dt*(p.vy+6*Math.sin(p.angle))
  const {kind,x,y,size:s}=p
  c.globalAlpha=p.alpha*clamp(p.life*4)
  c.fillStyle='#ebf7ff'
  if(kind==='gold'){
    c.fillStyle='#ffe1a0';c.globalAlpha*=Math.sin(Math.PI*p.life/p.total)
    crystal(c,x,y,s*1.6,p.angle,4)
  }else if(kind==='crystal') crystal(c,x,y,s,p.angle)
  else if(kind==='spark'){
    c.globalAlpha*=Math.sin(Math.PI*p.life/p.total)
    crystal(c,x,y,s*2,p.angle,4)
  }else{
    if(kind==='clump'){c.fillStyle='#a8bfd6';c.fillRect(x-1,y+1,s,s);c.fillStyle='white'}
    c.fillRect(x,y,s,s*.8)
  }
}
function spray(dt,y){
  // Интенсивность в частицах/с и предел одновременного потока.
  const limit=Math.floor((mobile?35:70)*quality)
  const boost=clamp((boostUntil-clock)*1.6)
  emission=Math.min(12,emission+dt*limit*(1.94+boost*1.35+.18*Math.sin(clock*3)))
  for(let i=0;i<stream.length;i++){
    const p=stream[i]
    if(p.life<=0 && i<limit && emission>=1){
      emission--
      const r=Math.random(), dust=r<.26
      const kind=dust?'dust':r<.84?'snow':r<.91?'clump':r<.98?'crystal':'spark'
      const size=dust?rand(1,2):kind==='snow'?rand(2,4):kind==='spark'?rand(1,3):rand(4,6)
      const speed=rand(295,410)+boost*60, spread=rand(-1,1)*(dust?1.9:1)*(82+20*Math.sin(clock*2))
      const offset=rand(0,dt)
      spawn(p,221+(offset-dt)*speed,y+rand(-4,4)-(offset-dt)*195,speed,spread-195+16*Math.sin(clock*2),size,
        dust?rand(.15,.45):rand(.65,1),dust?rand(.22,.75):rand(.7,1),rand(300,420),kind)
      p.depth=rand(-3,39)
    }
    if(p.life<=0) continue
    // Упрощённая левая кромка кроны. Дальние хлопья прячутся за ветками.
    const edge=343+Math.max(0,225-p.y)*.45
    if(p.x>edge+p.depth || p.y>345){
      if(p.kind==='clump'||Math.random()<.055) burst(p.x,p.y,p.kind==='clump'?4:1)
      if(Math.random()<.025) burst(391,338,1,'crystal')
      p.life=0
    }else{
      if(p.x>edge+8) p.alpha*=.62
      particle(p,dt)
    }
  }
}
// Прозрачные снежные шапки: кончик, ширина, задержка накопления.
const caps=[ [346,247,34,0],[356,224,31,2],[340,283,31,3],[362,296,26,6],
  [376,192,27,5],[371,259,34,8],[346,319,37,9],[389,346,22,10],
  [431,347,22,12],[456,204,21,11],[481,240,23,13],[383,147,21,12] ]
const drift=new Path2D('M0 0 Q3 -5 9 -5 Q15 -11 23 -6 Q29 -7 33 -2 Q27 0 23 -1 Q21 6 18 0 Q13 2 9 -1 Q2 3 0 0')
function cap(x,y,w,amount){
  if(amount<=0) return
  c.save();c.translate(x,y);c.scale(w/33,amount*w/33)
  c.globalAlpha=clamp(amount*2.6);c.fillStyle='#173d3280';c.translate(0,3);c.fill(drift)
  c.fillStyle='#a8b9ca';c.translate(0,-2);c.fill(drift)
  c.fillStyle='#edf5fa';c.translate(0,-2);c.fill(drift);c.restore()
}
// Ореол рисуется один раз, на кадрах меняются только размер и прозрачность.
const halo=document.createElement('canvas')
halo.width=halo.height=120
const h=halo.getContext('2d'), gradient=h.createRadialGradient(60,60,0,60,60,60)
gradient.addColorStop(0,'#fff8cd');gradient.addColorStop(.32,'#ffcb64a0');gradient.addColorStop(1,'#ffbb4500')
h.fillStyle=gradient;h.fillRect(0,0,120,120)
function shine(x,y,r,alpha){
  c.globalAlpha=clamp(alpha);c.drawImage(halo,x-r,y-r,r*2,r*2)
}
const bulbs=[[408,306],[469,298],[493,282],[449,288],[382,273],[389,244],[437,249],[480,241],
  [440,211],[413,199],[377,176],[419,166],[465,154],[424,124],[448,112],[426,93]]
const balls=[[399,162],[432,181],[461,162],[446,140],[385,214],[415,231],[446,242],[431,290],[399,317],[365,267]]
const bottle=scene.querySelector('.bottle')
let bottleSnow=0, nextHit=8, lastShed=0
function shake(){
  bottleSnow=0
  bottle.classList.remove('snowy')
  bottle.animate({transform:['rotate(-3deg)','rotate(5deg)','rotate(-8deg)','rotate(2deg)','rotate(-3deg)']},{duration:540})
  burst(522,263,5,'crystal')
}
function decorations(dt){
  // Цикл в секундах: нарастание до 18, затем осыпание до 30.
  const phase=clock%30, waveY=355-((clock+12)%15)*104
  for(const [x,y,w,delay] of caps){
    const level=clamp((phase-delay)/(12-delay*.55))*clamp((28+delay*.14-phase)/9)
    cap(x,y,w,level*(1-.76*clamp((treeUntil-clock)/3)))
  }
  if(phase>18 && phase<28 && clock-lastShed>.32){
    const [x,y]=caps[Math.floor(rand(0,7))]
    burst(x+10,y,3,'clump');lastShed=clock
  }
  for(const [x,y] of bulbs){
    const pulse=.31+.16*Math.sin(clock*2+x)+.48*clamp(1-Math.abs(y-waveY)/67)+.47*clamp(treeUntil-clock-1.6)
    shine(x,y,21,pulse);shine(x,y,4,pulse+.15)
  }
  for(const [x,y] of balls) shine(x-3+2*Math.sin(clock+x),y-3,3,.34+.32*Math.sin(clock*1.7+y))
  for(const x of [385,450]) shine(x,369,6,clamp(Math.sin(clock*1.3+x)-.72)*3)
  const peak=clamp(1-Math.abs(waveY-62)/75)
  shine(430,62,60,.23+.1*Math.sin(clock*1.65)+.32*peak+.4*clamp(starUntil-clock))
  if(Math.random()<dt*.55) burst(rand(409,450),rand(45,82),1,'gold')
  if(clock>nextHit){
    nextHit=clock+rand(10,16);bottleSnow=clock+3
    bottle.classList.add('snowy')
    burst(522,261,3,'dust')
  }
  if(bottleSnow){
    if(clock>bottleSnow) shake()
  }
  cap(69,147,15,.55)
  if(Math.random()<dt*.7) burst(rand(44,119),375,2)
}
function drawScene(dt){
  if(!frames.naturalWidth) return
  if(!scene.classList.contains('animated')) scene.classList.add('animated')
  clock+=dt
  c.clearRect(0,0,570,424);c.globalAlpha=1
  // В исходном цикле 18 кадров по 80 мс, четыре повторяющиеся позы.
  const frame=Math.floor(clock/.08)%18%4
  c.drawImage(frames,frame*220,0,220,272,0,126,231,285.6)
  decorations(dt)
  spray(dt,126+[160,159,164,170][frame]*1.05)
  for(const p of debris) if(p.life>0) particle(p,dt)
}

// Пасхалки: зоны совпадают с рисунком при любом масштабе.
let boostUntil=0, treeUntil=0, starUntil=0, lastMascot=-1
const cooldown=new Map()
function hit(event){
  const rect=scene.getBoundingClientRect()
  const x=(event.clientX-rect.left)*570/rect.width,y=(event.clientY-rect.top)*424/rect.height
  if(x>485 && x<565 && y>250 && y<405) return 'bottle'
  if(Math.hypot(x-430,y-62)<44) return 'star'
  if(y>335 && y<405 && x>327 && x<490) return 'gifts'
  if(y>95 && y<345 && Math.abs(x-430)<y*.31+9) return 'tree'
  if((x>21 && x<159 && y>143 && y<388)||(x>140 && x<225 && y>255 && y<322)) return 'guard'
}
scene.addEventListener('pointermove',event=>scene.classList.toggle('active',!!hit(event)))
scene.addEventListener('click',event=>{
  const key=hit(event)
  if(!key || reduce.matches || clock<cooldown.get(key)) return
  cooldown.set(key,clock+(key==='guard'?3:1.2))
  if(key==='guard') boostUntil=clock+2.7
  if(key==='star'){starUntil=clock+1;burst(430,60,10,'gold')}
  if(key==='tree'){
    treeUntil=clock+3
    for(let i=0;i<5;i++) burst(caps[i][0]+10,caps[i][1],2,'clump')
  }
  if(key==='gifts'){burst(426,363,4,'gold');burst(403,360,6,'crystal')}
  if(key==='bottle') shake()
})
document.querySelector('#divisions').addEventListener('click',event=>{
  if(!event.target.matches('.cappy')) return
  event.stopPropagation()
  if(reduce.matches || time-lastMascot<1) return
  lastMascot=time
  event.target.animate({transform:['none','translateY(-9px) rotate(13deg)','rotate(-7deg)','none']},{duration:610})
},true)

// Общие часы: 30 кадров/с, при длительных просадках сокращаем оба пула.
let raf,last=0,due=0,slow=0
function tick(now){
  raf=requestAnimationFrame(tick)
  if(now<due) return
  due=Math.max(now+1,due+1000/30)
  const dt=Math.min(.09,(now-last)/1000)
  last=now;time+=dt
  slow=Math.max(0,slow+(dt>.052?dt:-dt))
  if(slow>2){quality=Math.max(.5,quality*.75);slow=0}
  snowfall(dt)
  if(visible) drawScene(dt)
  if(time>=nextWave && !lights.classList.contains('paused')) wave()
}
function playback(){
  cancelAnimationFrame(raf)
  const stop=document.hidden||reduce.matches
  if(reduce.matches){scene.classList.remove('animated');c.clearRect(0,0,570,424)}
  document.body.classList.toggle('paused',stop)
  if(stop){
    for(const root of [lights,scene,document.querySelector('#divisions')]){
      for(const effect of root.getAnimations({subtree:true})){
        if(!(effect instanceof CSSAnimation)) effect.cancel()
      }
    }
  }
  else {last=due=performance.now();raf=requestAnimationFrame(tick)}
}
new IntersectionObserver(([entry])=>lights.classList.toggle('paused',!entry.isIntersecting)).observe(lights)
window.addEventListener('resize',resize)
document.addEventListener('visibilitychange',playback)
reduce.addEventListener('change',playback)
resize();playback()
