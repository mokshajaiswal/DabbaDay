// Landing page, second layout. Illustrative local snapshot: Tuesday 3 November 2026, 12:15 pm.
// Add ?at=20:15 to the address to see another time that day. The clock only runs in the hour before skipping closes.
// Changes last for this preview session only, and aren't shared with the first layout.
const $ = (selector, root = document) => root.querySelector(selector)
const icon = name => `<svg aria-hidden="true" class="icon"><use href="#${name}"/></svg>`
const names = ['Breakfast', 'Lunch', 'Dinner']
const usual = ['7:30 am', '1:00 pm', '8:30 pm']
const slots = [['7:00 am','7:30 am','8:00 am'],['12:30 pm','1:00 pm','1:30 pm'],['8:00 pm','8:30 pm','9:00 pm']]
const CUTOFF = 21 * 60 // skipping tomorrow's meals closes at 9 pm
const JOURNEY = 75 // minutes from kitchen to door
const TODAY = 2 // index of 3 November
const planEnd = '30 Nov'
const [, atHour, atMinute] = new URLSearchParams(location.search).get('at')?.match(/^([01]?\d|2[0-3]):([0-5]\d)$/) || [0, 12, 15]
const openedNow = atHour * 60 + Number(atMinute), openedAt = performance.now()
let now = openedNow
const app = $('.app'), main = $('main'), stage = $('.stage'), dialog = $('dialog'), toast = $('#toast')
const calm = matchMedia('(prefers-reduced-motion:reduce)')

const dateOf = (offset, index) => new Date(2026, 10 + offset, index + 1)
const format = (date, options) => date.toLocaleDateString('en-GB', options)
const short = date => format(date, {day:'numeric', month:'short'})
const minutes = time => {
  const [, h, m, half] = time.match(/(\d+):(\d+) (am|pm)/)
  return (h % 12 + (half === 'pm' ? 12 : 0)) * 60 + Number(m)
}
const inWords = total => {
  const h = Math.floor(total / 60), m = total % 60
  return h ? [h + ' h', m && m + ' min'].filter(Boolean).join(' ') : `${m} minute${m === 1 ? '' : 's'}`
}
const progress = time => now >= minutes(time) ? 'Delivered' : now >= minutes(time) - JOURNEY ? 'On the way' : ''

const months = new Map()
function monthDays(offset){
  if(!months.has(offset)){
    const size = new Date(2026, 11 + offset, 0).getDate()
    months.set(offset, Array.from({length:size}, (_, i) => offset > 0 ? [] : names.map((name, m) => ({
      name, time:usual[m],
      status: offset < 0 ? 'Delivered'
        : (i === 4 && m === 1) || (i === 0 && m === 2) ? 'Skipped'
        : i < TODAY ? 'Delivered'
        : i === TODAY ? progress(usual[m]) : ''
    }))))
  }
  return months.get(offset)
}
const plan = monthDays(0), today = plan[TODAY]
let current = today.findIndex(meal => meal.status !== 'Delivered')
if(current < 0) current = 2
const art = (m, open) => `../landing/assets/${names[m].toLowerCase()}-${open ? 'open' : 'closed'}.png`

/* The hill */
$('#pots').innerHTML = names.map((name, m) => `<div class="pot">
  <button class="can" data-meal-at="${m}" aria-label="Today’s ${name.toLowerCase()}"><img class="shut" src="${art(m)}" alt="" draggable="false"><img class="wide" src="${art(m, true)}" alt="" draggable="false"></button>
  <span class="name" aria-hidden="true">${name}</span></div>`).join('')
const pots = [...document.querySelectorAll('.pot')]
// Where each meal stands when the hill is turned to `at`: 0 is the top, 1 is one place to the right.
function turn(at){
  pots.forEach((pot, m) => {
    const p = m - at, away = Math.min(1, Math.abs(p))
    pot.style.cssText = `--p:${p};--s:${1 - .44 * away};--o:${Math.max(0, 1 - away * 1.8)};--n:${Math.max(0, away * 2 - 1)}`
    pot.style.visibility = Math.abs(p) > 1.6 ? 'hidden' : ''
  })
}
const ARC = 13.05 // degrees from the top of the hill to either end of the road
function renderStage(){
  const meal = today[current], name = meal.name, wait = minutes(meal.time) - now
  app.dataset.meal = name.toLowerCase()
  $('meta[name=theme-color]').content = ['#fce7b8','#cfe5d9','#dadcf5'][current]
  $('#say').innerHTML = {
    '':`<h1><span class="when">${icon('scheduled')}${name} scheduled</span> <span class="at">at <button class="time" aria-label="${meal.time}. Change ${name.toLowerCase()} time">${meal.time}${icon('edit')}</button></span></h1>`,
    'On the way':`<p class="live"><i></i>By ${meal.time}</p><h1>${name} arrives<br>in ${inWords(wait)}</h1>`,
    Delivered:`<h1>${name} was<br>delivered</h1><p class="wait">At ${meal.time}</p>`
  }[meal.status]
  const done = meal.status === 'Delivered' ? 1 : meal.status ? Math.max(.06, (JOURNEY - wait) / JOURNEY) : 0
  const reach = meal.status === 'Delivered' ? 1 : done * 23 / 26.1
  $('#road').innerHTML = `<svg class="route" aria-hidden="true">${[1, reach].map((part, i) => i && !part ? '' : `<path d="M-140 16A620 620 0 0 1 140 16" pathLength="100"${i ? ` stroke-dasharray="${part * 100} 200"` : ''}/>`).join('')}</svg>
    <div class="ride" style="--a:${ARC}deg"><span class="end ${meal.status === 'Delivered' ? 'lit' : 'idle'}">${icon(meal.status === 'Delivered' ? 'ok' : 'home')}</span></div>
    ${meal.status === 'Delivered' ? '' : `<div class="ride" style="--a:${-ARC + done * 23}deg"><span class="${meal.status ? 'lit' : 'idle'}">${icon('rider')}</span></div>`}`
  const road = $('#road')
  road.setAttribute('aria-valuenow', Math.round(done * 100))
  road.setAttribute('aria-valuetext', meal.status === 'On the way' ? `On the way, ${Math.round(done * 100)}% of the journey done` : meal.status || 'Not started yet')
  pots.forEach((pot, m) => $('.can', pot).setAttribute('aria-pressed', m === current))
}
function show(m){
  current = Math.max(0, Math.min(2, m))
  stage.classList.remove('held')
  turn(current)
  renderStage()
}
let hold = null, moved = false
stage.onpointerdown = event => {
  if(event.button || event.target.closest('.time,#alerts')) return
  hold = {x:event.clientX, id:event.pointerId}
  moved = false
}
stage.onpointermove = event => {
  if(!hold || event.pointerId !== hold.id) return
  const shift = event.clientX - hold.x
  if(!moved && Math.abs(shift) < 7) return
  if(!moved){ moved = true; stage.setPointerCapture(event.pointerId); stage.classList.add('held') }
  hold.at = Math.max(-.22, Math.min(2.22, current - shift / 147))
  turn(hold.at)
}
const release = event => {
  if(!hold || event.pointerId !== hold.id) return
  const {at} = hold, from = current
  hold = null
  if(!moved) return
  // A short flick is enough to move one meal along.
  show(event.type === 'pointercancel' ? from : Math.abs(at - from) > .18 ? from + Math.sign(at - from) * Math.max(1, Math.round(Math.abs(at - from))) : from)
}
stage.onpointerup = stage.onpointercancel = release
stage.addEventListener('click', event => {
  if(moved){ moved = false; event.stopPropagation(); return }
  const can = event.target.closest('.can')
  if(can) show(Number(can.dataset.mealAt))
  if(event.target.closest('.time')) edit(today[current], current, TODAY)
}, true)

/* The week */
const closed = index => index === TODAY || (index === TODAY + 1 && now >= CUTOFF)
const secondsLeft = () => (CUTOFF - openedNow) * 60 - Math.floor((performance.now() - openedAt) / 1000)
const clockFace = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const lastHour = () => now < CUTOFF && openedNow >= CUTOFF - 60
function renderWeek(){
  $('#hint').innerHTML = lastHour() ? `<strong>Skipping for tomorrow closes in <span class="timer" role="timer">${clockFace(Math.max(0, secondsLeft()))}</span></strong>`
    : 'Tap a meal to skip it or change its time'
  $('#rows').innerHTML = plan.slice(TODAY + 1).map((meals, k) => {
    const index = TODAY + 1 + k, date = dateOf(0, index)
    return `<div class="row" data-row="${index}" role="group" aria-label="${format(date, {weekday:'long', day:'numeric', month:'long'})}">
      <div class="date"><strong>${k ? format(date, {weekday:'short'}) : 'Tomorrow'}</strong><span>${short(date)}</span></div>
      ${meals.map((meal, m) => {
        const note = meal.status === 'Skipped' ? 'Skipped' : meal.time === usual[m] ? '' : meal.time
        return `<button class="cell${meal.status ? ' off' : note ? ' moved' : ''}" data-day="${index}" data-m="${m}" aria-label="${meal.name}, ${meal.status || meal.time}"><img src="${art(m)}" alt="" draggable="false">${note}</button>`
      }).join('')}</div>`
  }).join('')
}
$('#rows').onclick = event => {
  const cell = event.target.closest('.cell')
  if(cell) edit(plan[cell.dataset.day][cell.dataset.m], Number(cell.dataset.m), Number(cell.dataset.day))
}

/* Feedback */
let timer
function notify(text, undo){
  clearTimeout(timer)
  toast.innerHTML = `<span>${text}</span><button>Undo</button>`
  $('button', toast).onclick = () => { undo(); toast.className = ''; render() }
  toast.className = 'show'
  timer = setTimeout(() => toast.className = '', 6000)
}

/* Sheets */
function sheet(title, body){
  toast.className = ''
  dialog.innerHTML = `<div class="sheetHead"><h2 id="sheetTitle">${title}</h2><button class="round close" aria-label="Close">${icon('close')}</button></div>${body}`
  $('.close', dialog).onclick = () => dialog.close()
  if(!dialog.open) dialog.showModal()
}
// Rows are redrawn after every change, so hand keyboard focus back to the same meal.
function change(meal, values, text, back){
  const before = {...meal}
  Object.assign(meal, values)
  dialog.close()
  render()
  $(back)?.focus({preventScroll:true})
  notify(text, () => Object.assign(meal, before))
}
function edit(meal, m, index){
  const name = meal.name.toLowerCase(), date = dateOf(0, index), shut = closed(index)
  const day = index === TODAY ? 'today' : index === TODAY + 1 ? 'tomorrow' : format(date, {weekday:'short', day:'numeric', month:'short'})
  const back = index === TODAY ? '.time' : `[data-day="${index}"][data-m="${m}"]`
  const until = index === TODAY + 1 ? '9 pm tonight' : `9 pm on ${format(dateOf(0, index - 1), {weekday:'short', day:'numeric', month:'short'})}`
  if(meal.status === 'Skipped'){
    sheet(`${meal.name}, ${day}`, `<p>${shut ? 'This meal is skipped. It’s too late to bring it back.' : `This meal is skipped. You can bring it back until ${until}.`}</p>
      ${shut ? '' : `<button class="primary">Bring ${name} back</button>`}`)
    if(!shut) $('.primary', dialog).onclick = () => change(meal, {status:''}, `${meal.name} is back on for ${short(date)}`, back)
    return
  }
  let chosen = meal.time
  sheet(`${meal.name}, ${day}`, `<p>${index === TODAY ? 'Choose a delivery time.' : shut ? 'Skipping has closed, but you can change the time.' : `Change the time, or skip it before ${until}.`}</p>
    <div class="options">${slots[m].map(time => `<button class="option" data-time="${time}" aria-pressed="${time === chosen}">${time}${icon('ok')}</button>`).join('')}</div>
    <button class="primary" disabled>Save time</button>${shut ? '' : `<button class="second">Skip ${name}</button>`}`)
  const save = $('.primary', dialog)
  dialog.querySelectorAll('.option').forEach(option => option.onclick = () => {
    chosen = option.dataset.time
    dialog.querySelectorAll('.option').forEach(other => other.setAttribute('aria-pressed', other === option))
    save.disabled = chosen === meal.time
  })
  save.onclick = () => change(meal, {time:chosen}, `${meal.name} scheduled at ${chosen}`, back)
  if(!shut) $('.second', dialog).onclick = () => change(meal, {status:'Skipped'}, `${meal.name} skipped. We’ve added a meal to the end of your plan.`, back)
}

const markName = {Delivered:'delivered', Skipped:'skipped'}
const mark = status => markName[status] ? `<svg class="mark ${markName[status]}"><use href="#${markName[status]}"/></svg>` : '<i class="mark"></i>'
function calendar(offset){
  const first = dateOf(offset, 0), blanks = (first.getDay() + 6) % 7
  sheet('Choose a day', `
    <div class="calHead"><button class="round" data-step="-1" aria-label="Previous month">${icon('left')}</button><strong aria-live="polite">${format(first, {month:'long', year:'numeric'})}</strong><button class="round" data-step="1" aria-label="Next month">${icon('right')}</button></div>
    <div class="cal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => `<abbr>${day}</abbr>`).join('')}${'<span></span>'.repeat(blanks)}${monthDays(offset).map((meals, i) => `<button data-index="${i}" class="${!offset && i === TODAY ? 'isToday' : ''}"${meals.length ? '' : ' disabled'} aria-label="${format(dateOf(offset, i), {weekday:'long', day:'numeric', month:'long'})}: ${meals.length ? meals.map(meal => `${meal.name} ${(meal.status || 'scheduled').toLowerCase()}`).join(', ') : 'no meals planned'}">${i + 1}${meals.length ? `<span class="marks" aria-hidden="true">${meals.map(meal => mark(meal.status)).join('')}</span>` : ''}</button>`).join('')}</div>
    ${offset > 0 ? `<p>Your current plan runs until ${planEnd}.</p>` : `<div class="key">${['Delivered', 'Skipped', 'Upcoming'].map(label => `<span>${mark(label)}${label}</span>`).join('')}</div>`}`)
  dialog.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
    calendar(offset + Number(button.dataset.step))
    $(`[data-step="${button.dataset.step}"]`, dialog).focus()
  })
  $('.cal', dialog).onclick = event => {
    const button = event.target.closest('[data-index]')
    if(button) openDay(offset, Number(button.dataset.index))
  }
}
// A coming day is already in the list, so go to it. A past one opens as a short record.
function openDay(offset, index){
  if(!offset && index >= TODAY){
    dialog.close()
    if(index === TODAY) return main.scrollTo({top:0, behavior:calm.matches ? 'instant' : 'smooth'})
    const row = $(`[data-row="${index}"]`)
    row.scrollIntoView({block:'start', behavior:calm.matches ? 'instant' : 'smooth'})
    row.classList.remove('found')
    void row.offsetWidth
    row.classList.add('found')
    return
  }
  const date = dateOf(offset, index)
  sheet(`${format(date, {weekday:'long'})}, ${short(date)}`, `<div class="past-day">${monthDays(offset)[index].map((meal, m) => `<div class="meal ${meal.status.toLowerCase()}"><div class="slot"><img src="${art(m, meal.status === 'Delivered')}" alt=""><strong>${meal.name}</strong><span>${meal.status === 'Delivered' ? `Delivered at ${meal.time}` : meal.status}</span></div></div>`).join('')}</div>`)
}
$('#monthSwitch').onclick = () => calendar(0)
$('#alerts').onclick = () => {
  $('#alerts').classList.add('read')
  sheet('Notifications', now < CUTOFF ? '<p>You can skip tomorrow’s meals until 9 pm tonight.</p>' : '<p>Skipping for tomorrow has closed.</p>')
}
dialog.onclick = event => { if(event.target === dialog) dialog.close() }
main.onscroll = () => app.classList.toggle('past', main.scrollTop > 396)

function render(){
  $('#clock').textContent = `${Math.floor(now / 60) % 12 || 12}:${String(now % 60).padStart(2, '0')}`
  renderStage()
  renderWeek()
}
$('#monthLabel').textContent = format(dateOf(0, 0), {month:'long', year:'numeric'})
turn(current)
render()
if(lastHour()){
  const ticking = setInterval(() => {
    const left = Math.max(0, secondsLeft()), minute = CUTOFF - Math.ceil(left / 60)
    const face = $('#hint .timer')
    if(face) face.textContent = clockFace(left)
    if(minute !== now){
      now = minute
      today.forEach(meal => { if(meal.status !== 'Skipped') meal.status = progress(meal.time) })
      render()
    }
    if(!left) clearInterval(ticking)
  }, 1000)
}
