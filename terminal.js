const terminal = document.querySelector('#sc-terminal')
const launcher = document.querySelector('#sc-switch')
const unit = terminal.querySelector('.sc-unit')
const menu = terminal.querySelector('.sc-menu')
const page = terminal.querySelector('#sc-page')
const boot = terminal.querySelector('.sc-boot')
const clock = terminal.querySelector('time')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mouse = matchMedia('(hover: hover) and (pointer: fine)')

// Скриншоты поместите в public/archive/. Для каждого файла добавьте объект:
// {src:'./archive/имя.webp', title:'', date:'', description:''}
const archive = [
  {src:'./archive/toaster.webp', title:'Можно оставить тостер?'}
]
// Журнал приказов: номер, название, дата, автор, адресат, текст и статус.
// {number:'', title:'', date:'', author:'', recipient:'', text:'', status:''}
const orders = []

// Тексты истории и кодекса можно заменять целиком, сохраняя переносы строк.
const sections = [
  ['История Круга Стали', `Исторические записи отсутствуют.
Раздел находится в процессе формирования.
Ожидание поступления данных...`],
  ['Кодекс Круга Стали', `Действующая редакция кодекса ещё не загружена в систему. Ожидание утверждения документа...`],
  ['Архивы Круга Стали', `Архивное хранилище пусто.
Обнаружено файлов: 0`],
  ['Приказы командования', `Действующие приказы отсутствуют.
Ожидание распоряжений командования...`, 'Приказы'],
  // Тексты новых папок — здесь до поступления записей.
  ['Дипломатия', `Дипломатические записи отсутствуют.
Ожидание поступления данных...`, 'Дипломатия'],
  ['Статус боевых операций', `Сведения о ходе боевых операций отсутствуют.
Ожидание сводки командования...`, 'Статус боевых операций']
]

function add(parent, tag, text){
  const node = document.createElement(tag)
  node.textContent = text
  parent.append(node)
  return node
}

function showSection(index){
  const [title, message, folder] = sections[index]
  tabs.forEach((tab,i)=>{
    tab.setAttribute('aria-selected', String(i===index))
    tab.tabIndex = i===index ? 0 : -1
  })
  page.setAttribute('aria-labelledby', tabs[index].id)
  page.replaceChildren()
  const path = `SC-T04  /  0${index+1}`
  add(page,'small',folder && folder!==title ? `${path}  /  ${folder}` : path)
  add(page,'h2',title)
  if(index===2 && archive.length){
    for(const file of archive){
      const card = add(page,'article','')
      const zoom = add(card,'button','')
      zoom.setAttribute('aria-expanded','false')
      const image = add(zoom,'img','')
      image.loading='lazy'
      image.alt=file.title
      image.src=file.src
      zoom.onclick=()=>zoom.setAttribute('aria-expanded',String(zoom.getAttribute('aria-expanded')!=='true'))
      add(card,'strong',[file.date,file.title].filter(Boolean).join(' · '))
      if(file.description) add(card,'p',file.description)
    }
  }else if(index===3 && orders.length){
    for(const order of orders){
      const card = add(page,'article','')
      add(card,'strong',`№ ${order.number} · ${order.title}`)
      add(card,'p',`${order.date} · ${order.status}\nАвтор: ${order.author}\nАдресат: ${order.recipient}`)
      add(card,'p',order.text)
    }
  }else add(page,'p',message)
  page.scrollTop=0
}
const folders=add(menu,'div','')
folders.className='sc-folders'
folders.role='presentation'
const label=add(folders,'span','Оперативные папки')
label.setAttribute('aria-hidden','true')
const tabs=sections.map(([title,,folder],i)=>{
  const tab=add(folder ? folders : menu,'button','')
  tab.id=`sc-tab-${i}`
  tab.role='tab'
  tab.setAttribute('aria-controls',page.id)
  add(tab,'b',`0${i+1}`)
  if(folder) tab.classList.add('sc-folder')
  tab.append(folder || title)
  tab.onclick=()=>showSection(i)
  tab.onkeydown=event=>{
    const count=tabs.length
    const next={ArrowUp:(i+count-1)%count,ArrowDown:(i+1)%count,ArrowLeft:(i+count-1)%count,ArrowRight:(i+1)%count,Home:0,End:count-1}[event.key]
    if(next===undefined) return
    event.preventDefault()
    tabs[next].focus()
    showSection(next)
  }
  return tab
})
menu.append(folders)
showSection(0)

let hoverTimer, bootTimer, timer, leaveTimer, preview=false, started=false
try { started=sessionStorage.getItem('sc-booted')==='yes' } catch {}

// При наведении предпросмотр остаётся беззвучным.
const sound = new Audio(new URL('./sc-start.mp3',import.meta.url).href)
function playStartup(){
  if(!terminal.open || document.hidden) return
  sound.currentTime=0
  sound.play().catch(()=>{}) // Браузер может запретить звук или прервать его при закрытии.
}
function pinPreview(){
  if(!preview) return
  preview=false
  playStartup()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden) sound.pause()})
window.addEventListener('pagehide',()=>sound.pause())

function updateTime(){ clock.textContent=new Date().toLocaleTimeString('ru-RU') }
function start(){
  clearTimeout(hoverTimer)
  if(terminal.open) return
  terminal.showModal()
  if(!preview) playStartup()
  launcher.setAttribute('aria-expanded','true')
  updateTime()
  timer=setInterval(updateTime,1000)
  if(!started && !reduced.matches){
    boot.hidden=false
    bootTimer=setTimeout(()=>{boot.hidden=true},1750)
  }
  started=true
  try { sessionStorage.setItem('sc-booted','yes') } catch {}
}
function resetTilt(){
  unit.style.removeProperty('transform')
  unit.style.removeProperty('--glint')
}
function stop(){
  sound.pause()
  clearInterval(timer)
  clearTimeout(bootTimer)
  clearTimeout(leaveTimer)
  boot.hidden=true
  preview=false
  resetTilt()
  launcher.setAttribute('aria-expanded','false')
  terminal.close()
}

// В режиме наведения клик по прежнему месту модуля закрепляет устройство.
let switchRect
launcher.onpointerenter=e=>{
  if(!mouse.matches || e.pointerType!=='mouse' || terminal.open) return
  hoverTimer=setTimeout(()=>{
    switchRect=launcher.getBoundingClientRect()
    preview=true
    start()
  },400)
}
launcher.onpointerleave=()=>clearTimeout(hoverTimer)
launcher.onclick=start
unit.onpointerenter=()=>clearTimeout(leaveTimer)
unit.onpointerdown=e=>{
  if(e.button===0 && !e.target.closest('.sc-close,.sc-power')) pinPreview()
}
terminal.onkeydown=e=>{
  if(e.key!=='Escape' && !e.target.closest('.sc-close,.sc-power')) pinPreview()
}
terminal.oncancel=e=>{e.preventDefault();stop()}
terminal.querySelector('.sc-close').onclick=stop
terminal.querySelector('.sc-power').onclick=stop
terminal.onclick=e=>{
  if(e.target!==terminal) return
  if(preview && e.clientX>=switchRect.left && e.clientX<=switchRect.right && e.clientY>=switchRect.top && e.clientY<=switchRect.bottom){
    pinPreview()
    return
  }
  stop()
}

// Наклон по краю корпуса, минимальное движение над читаемым текстом.
unit.onpointermove=e=>{
  if(!mouse.matches || e.pointerType!=='mouse' || reduced.matches || innerWidth<800) return
  const rect=terminal.getBoundingClientRect()
  const x=Math.max(-1,Math.min(1,2*(e.clientX-rect.left)/rect.width-1))
  const y=Math.max(-1,Math.min(1,2*(e.clientY-rect.top)/rect.height-1))
  const angle=page.contains(e.target) ? .32 : 2.3
  unit.style.transform=`rotateX(${-y*angle}deg) rotateY(${x*angle}deg)`
  unit.style.setProperty('--glint',`${50+x*41}%`)
}
unit.onpointerleave=()=>{
  resetTilt()
  if(preview) leaveTimer=setTimeout(()=>{if(preview) stop()},800)
}
page.onscroll=resetTilt
reduced.onchange=()=>{resetTilt();boot.hidden=true}
