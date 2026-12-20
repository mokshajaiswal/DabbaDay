// Illustrative local snapshot: Tuesday 3 November 2026, 12:15 pm. Lunch has left the kitchen; dinner hasn't.
// Add ?at=20:15 to the address to see another time that day. The clock only runs in the hour before skipping closes.
// Once a meal is on its way, its time can't change and it can't be donated.
// Changes last for this preview session only. No orders or donations are placed.
const $ = (selector, root = document) => root.querySelector(selector)
const icon = name => `<svg aria-hidden="true" class="icon"><use href="#${name}"/></svg>`
const names = ['Breakfast', 'Lunch', 'Dinner']
const slots = [['7:00 am','7:30 am','8:00 am'],['12:30 pm','1:00 pm','1:30 pm'],['8:00 pm','8:30 pm','9:00 pm']]
const CUTOFF = 21 * 60 // skipping tomorrow's meals closes at 9 pm
const JOURNEY = 75 // minutes from kitchen to door
const DONATING = false // paused while the idea is rethought; true brings back every button, heart and message
const [, atHour, atMinute] = new URLSearchParams(location.search).get('at')?.match(/^([01]?\d|2[0-3]):([0-5]\d)$/) || [0, 12, 15]
let now = atHour * 60 + Number(atMinute)
const TODAY = 2 // index of 3 November in the plan month
const planEnd = '30 Nov'
const app = $('.app'), main = $('main'), dialog = $('dialog'), toast = $('#toast')

const dateOf = (offset, index) => new Date(2026, 10 + offset, index + 1)
const format = (date, options) => date.toLocaleDateString('en-GB', options)
const short = date => format(date, {day:'numeric', month:'short'})
const minutes = time => {
  const [, h, m, half] = time.match(/(\d+):(\d+) (am|pm)/)
  return (h % 12 + (half === 'pm' ? 12 : 0)) * 60 + Number(m)
}
const duration = total => [Math.floor(total / 60) && Math.floor(total / 60) + ' h', total % 60 && total % 60 + ' min'].filter(Boolean).join(' ')

const progress = time => now >= minutes(time) ? 'Delivered' : now >= minutes(time) - JOURNEY ? 'On the way' : ''

const months = new Map()
function monthDays(offset){
  if(!months.has(offset)){
    const size = new Date(2026, 11 + offset, 0).getDate()
    months.set(offset, Array.from({length:size}, (_, i) => offset > 0 ? [] : names.map((name, m) => ({
      name, time:slots[m][1],
      status: offset < 0 ? 'Delivered'
        : (i === 4 && m === 1) || (i === 0 && m === 2) ? 'Skipped'
        : (i === 0 && m === 1) || (i === 1 && m !== 1) ? (DONATING ? 'Donated' : 'Delivered')
        : i < TODAY ? 'Delivered'
        : i === TODAY ? progress(slots[m][1]) : ''
    }))))
  }
  return months.get(offset)
}
const today = monthDays(0)[TODAY]
let picked = {offset:0, index:TODAY + 1}
let current = today.findIndex(meal => meal.status !== 'Delivered')
if(current < 0) current = 2

const when = ({offset, index}) => offset || Math.sign(index - TODAY)
const art = (m, open) => `assets/${names[m].toLowerCase()}-${open ? 'open' : 'closed'}.png`
// A tick, cross or heart once something has happened to a meal; a plain dot until then.
const markName = {Delivered:'delivered', Skipped:'skipped', Donated:'donated', Pending:'donated'}
const mark = status => markName[status] ? `<svg class="mark ${markName[status]}"><use href="#${markName[status]}"/></svg>` : '<i class="mark"></i>'
const marks = meals => `<span class="marks" aria-hidden="true">${meals.map(meal => mark(meal.status)).join('')}</span>`
const summary = meals => meals.length ? meals.map(meal => `${meal.name} ${(meal.status || 'scheduled').toLowerCase()}`).join(', ') : 'no meals planned'

/* Today */
function renderToday(animate){
  const meal = today[current]
  const name = meal.name
  app.dataset.meal = name.toLowerCase()
  $('meta[name=theme-color]').content = ['#fce7b8','#cfe5d9','#dadcf5'][current]
  const wait = minutes(meal.time) - now
  const left = wait < 60 ? `${wait} minute${wait === 1 ? '' : 's'}` : duration(wait)
  const done = Math.round((JOURNEY - wait) / JOURNEY * 100)
  const title = {
    '':`${name} scheduled <span class="at">at <button class="time" data-do="time" aria-label="${meal.time}. Change ${name.toLowerCase()} time">${meal.time}${icon('edit')}</button></span>`,
    'On the way':`${name} arrives<br>in ${left}`, Delivered:`${name} was<br>delivered`, Pending:`${name} donation<br>requested`
  }[meal.status]
  $('#now').innerHTML = (meal.status === 'Delivered' ? `<span class="done${animate ? ' go' : ''}">${icon('ok')}</span>` : '') + `<h1>${title}</h1>` + ({Delivered:`<p class="wait">At ${meal.time}</p>`, '':DONATING ? `<button class="pill" data-do="donate">${icon('donated')}Donate</button>` : '', 'On the way':`<p class="wait">By ${meal.time}</p>
    <div class="trip${animate ? ' go' : ''}" style="--done:${done / 100}" role="progressbar" aria-label="Delivery progress" aria-valuenow="${done}" aria-valuetext="On the way, ${done}% of the journey done">
      <span class="road"><i></i></span><span class="end">${icon('home')}</span><span class="rider">${icon('rider')}</span>
    </div>`}[meal.status] || '')
  const dish = $('.dish')
  dish.querySelectorAll('img').forEach(img => img.src = art(current, true))
  if(animate){
    dish.classList.remove('in')
    void dish.offsetWidth
    dish.classList.add('in')
  }
  $('#today').innerHTML = today.map((item, m) => `<button data-today="${m}" aria-pressed="${m === current}">${item.name}</button>`).join('')
}

/* Plan */
// Skipping tomorrow's meals: no countdown most of the day, a running timer in the last hour, then closed.
const openedAt = performance.now(), openedNow = now
const secondsLeft = () => (CUTOFF - openedNow) * 60 - (openedNow >= CUTOFF - 60 ? Math.floor((performance.now() - openedAt) / 1000) : 0)
const clockFace = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const closed = (offset, index) => !offset && index === TODAY + 1 && now >= CUTOFF
function deadline(offset, index){
  const meals = monthDays(offset)[index]
  const time = when({offset, index})
  if(time < 0){
    const counts = ['Delivered', 'Donated', 'Skipped'].map(status => [meals.filter(meal => meal.status === status).length, status.toLowerCase()])
    return counts[0][0] === 3 ? 'All 3 meals delivered' : counts.filter(([count]) => count).map(count => count.join(' ')).join(', ')
  }
  if(time === 0) return !meals.some(meal => !meal.status) ? 'No more changes today' : DONATING ? 'Too late to skip, but you can still donate' : 'Too late to skip today’s meals'
  if(closed(offset, index)) return DONATING && meals.some(meal => !meal.status) ? 'Skipping has closed, but you can still donate' : 'Skipping has closed'
  if(index === TODAY + 1) return CUTOFF - now > 60 ? 'Skip before 9 pm tonight'
    : `<strong>Skipping closes in <span class="timer" role="timer">${clockFace(secondsLeft())}</span></strong>`
  return `Skip before 9 pm on ${format(dateOf(offset, index - 1), {weekday:'short', day:'numeric', month:'short'})}`
}
function dayCard(offset, index){
  const meals = monthDays(offset)[index]
  const date = dateOf(offset, index)
  const relative = offset ? '' : {[TODAY - 1]:'Yesterday', [TODAY]:'Today', [TODAY + 1]:'Tomorrow'}[index]
  const title = `${relative || format(date, {weekday:'long'})}, ${short(date)}`
  const time = when({offset, index})
  const body = !meals.length ? `<p class="none">No meals planned. Your current plan runs until ${planEnd}.</p>` : `
    <p class="until">${deadline(offset, index)}</p>
    <div class="meals">${meals.map((meal, m) => {
      const {name, status} = meal
      const label = status === 'Pending' ? 'Donating' : status === 'Delivered' ? `Delivered at ${meal.time}` : status || meal.time
      const tag = status ? 'div' : 'button'
      const extra = status ? '' : ` data-do="time" data-m="${m}" aria-label="${name}, ${meal.time}. Change time"`
      const open = time > 0 && !closed(offset, index)
      const action = open ? (status ? 'Restore' : 'Skip') : DONATING && time >= 0 && !status ? 'Donate' : ''
      return `<div class="meal ${status.toLowerCase()}">
        <${tag} class="slot"${extra}><img src="${art(m, status === 'Delivered')}" alt="" draggable="false"><strong>${name}</strong><span>${label}${status ? '' : icon('edit')}</span></${tag}>
        ${action ? `<button class="act" data-do="${action === 'Donate' ? 'donate' : 'skip'}" data-m="${m}" aria-label="${action} ${name.toLowerCase()}, ${short(date)}">${action}</button>` : ''}
      </div>`
    }).join('')}</div>`
  return `<article class="day" data-card="${index}" aria-label="${title}"${index === picked.index ? '' : ' inert'}>
    <div class="face"><h2>${title}</h2>${body}</div>
  </article>`
}
function renderDays(){
  days.innerHTML = monthDays(picked.offset).map((_, i) => dayCard(picked.offset, i)).join('')
  days.scrollTo({left:cardLeft(picked.index), behavior:'instant'})
  sizeCards()
}

/* Moving between days: the strip and the cards always show the same day. */
const days = $('#days'), strip = $('#strip')
const calm = matchMedia('(prefers-reduced-motion:reduce)')
let heading = null // the day a tap is scrolling to, so days passed on the way aren't picked
const cardLeft = index => {
  const card = days.children[index]
  return card.offsetLeft - (days.clientWidth - card.offsetWidth) / 2
}
// Where the rail is, counted in cards: 3.5 is halfway between the fourth and fifth.
const position = () => days.scrollLeft / (days.children[1].offsetLeft - days.children[0].offsetLeft)
const nearest = () => Math.max(0, Math.min(days.children.length - 1, Math.round(position())))
// Cards shrink as they leave the centre, towards it, so the gap beside the centre card stays even.
// Only the face scales: the card itself is what scrolling snaps to, so its box has to stay put.
function sizeCards(){
  const now = position()
  ;[...days.children].forEach((card, i) => {
    const away = Math.max(-1, Math.min(1, i - now))
    card.firstElementChild.style.cssText = `transform:scale(${1 - .08 * Math.abs(away)});transform-origin:${away > 0 ? 'left' : 'right'}`
  })
}
function pick(index){
  if(index === picked.index) return
  days.children[picked.index].inert = true
  days.children[index].inert = false
  strip.children[picked.index].setAttribute('aria-pressed', false)
  strip.children[index].setAttribute('aria-pressed', true)
  picked = {...picked, index}
  const cell = strip.children[index]
  const left = cell.offsetLeft - strip.scrollLeft
  if(left < 20 || left + cell.offsetWidth > strip.clientWidth - 20)
    strip.scrollTo({left:cell.offsetLeft - (strip.clientWidth - cell.offsetWidth) / 2, behavior:calm.matches ? 'instant' : 'smooth'})
}
function goTo(index){
  index = Math.max(0, Math.min(days.children.length - 1, index))
  const near = Math.abs(index - nearest()) <= 3 && !calm.matches
  heading = near ? index : null
  pick(index)
  days.scrollTo({left:cardLeft(index), behavior:near ? 'smooth' : 'instant'})
}
let width = days.clientWidth
days.addEventListener('scroll', () => {
  if(days.clientWidth !== width) return // a resize moved the rail, not the person; the observer below re-centres it
  sizeCards()
  const index = nearest()
  if(heading === null) pick(index)
  else if(index === heading && Math.abs(days.scrollLeft - cardLeft(index)) < 2) heading = null
}, {passive:true})
for(const type of ['wheel', 'touchstart']) days.addEventListener(type, () => heading = null, {passive:true})
new ResizeObserver(() => {
  width = days.clientWidth
  heading = null
  days.scrollTo({left:cardLeft(picked.index), behavior:'instant'})
  sizeCards()
}).observe(days)

// Touch and trackpads scroll natively. This adds click-and-drag for a mouse.
function dragScroll(rail, release){
  let from = null, moved = false
  rail.addEventListener('pointerdown', event => {
    if(event.pointerType !== 'mouse' || event.button) return
    from = {x:event.clientX, left:rail.scrollLeft, index:picked.index}
    moved = false
  })
  addEventListener('pointermove', event => {
    if(!from) return
    const shift = event.clientX - from.x
    if(!moved && Math.abs(shift) < 5) return
    if(!moved){
      moved = true
      heading = null
      rail.classList.add('dragging')
    }
    rail.scrollLeft = from.left - shift
  })
  const end = event => {
    if(!from) return
    const {x, index} = from
    from = null
    if(!moved) return
    const shift = event.clientX - x
    const landed = nearest()
    release?.(landed === index && Math.abs(shift) > 40 ? index - Math.sign(shift) : landed)
    rail.classList.remove('dragging')
    setTimeout(() => moved = false)
  }
  addEventListener('pointerup', end)
  addEventListener('pointercancel', end)
  rail.addEventListener('click', event => { if(moved) event.stopPropagation() }, true)
}
dragScroll(days, goTo)
dragScroll(strip)

function renderStrip(scroll){
  const {offset, index} = picked
  strip.innerHTML = monthDays(offset).map((meals, i) => {
    const date = dateOf(offset, i)
    const isToday = !offset && i === TODAY
    return `<button data-index="${i}" class="${isToday ? 'isToday' : ''}" aria-pressed="${i === index}" aria-label="${isToday ? 'Today, ' : ''}${format(date, {weekday:'long', day:'numeric', month:'long'})}: ${summary(meals)}">${isToday ? 'Today' : format(date, {weekday:'short'})}<strong>${i + 1}</strong>${marks(meals)}</button>`
  }).join('')
  $('#monthLabel').textContent = format(dateOf(offset, 0), {month:'long', year:'numeric'})
  if(scroll){
    const first = strip.children[Math.max(0, index - 1)]
    strip.scrollLeft = first.offsetLeft - 20
  }
}
function render({scroll, animate} = {}){
  // Keep keyboard focus on the same control after its markup is replaced.
  const held = document.activeElement?.closest?.('#now, #today, #strip, [data-card], #days')
  const key = held && ['do','m','today','index'].filter(k => document.activeElement.dataset[k] !== undefined).map(k => `[data-${k}="${document.activeElement.dataset[k]}"]`).join('')
  const left = strip.scrollLeft
  renderToday(animate)
  renderStrip(scroll)
  if(!scroll) strip.scrollLeft = left
  renderDays()
  if(key) $(held.dataset.card ? `[data-card="${held.dataset.card}"] ${key}` : key)?.focus({preventScroll:true})
}

/* Feedback */
let timer
function notify(text, undo){
  clearTimeout(timer)
  toast.innerHTML = `<span>${text}</span>${undo ? '<button>Undo</button>' : ''}`
  if(undo) $('button', toast).onclick = () => { undo(); toast.className = ''; render() }
  toast.className = 'show'
  timer = setTimeout(() => toast.className = '', 6000)
}
function setStatus(meals, status, text){
  const before = meals.map(meal => meal.status)
  meals.forEach(meal => meal.status = status)
  render()
  notify(text, () => meals.forEach((meal, i) => meal.status = before[i]))
}

/* Sheets */
function sheet(title, body){
  toast.className = ''
  dialog.innerHTML = `<div class="sheetHead"><h2 id="sheetTitle">${title}</h2><button class="round close" aria-label="Close">${icon('close')}</button></div>${body}`
  $('.close', dialog).onclick = () => dialog.close()
  if(!dialog.open) dialog.showModal()
}
function changeTime(meal, m, date){
  let chosen = meal.time
  sheet(`${meal.name}, ${short(date)}`, `<p>Choose a delivery time.</p>
    <div class="options">${slots[m].map(time => `<button class="option" data-time="${time}" aria-pressed="${time === chosen}">${time}${icon('ok')}</button>`).join('')}</div>
    <button class="primary" disabled>Save time</button>`)
  const save = $('.primary', dialog)
  dialog.querySelectorAll('.option').forEach(option => option.onclick = () => {
    chosen = option.dataset.time
    dialog.querySelectorAll('.option').forEach(other => other.setAttribute('aria-pressed', other === option))
    save.disabled = chosen === meal.time
  })
  save.onclick = () => {
    const before = meal.time
    meal.time = chosen
    dialog.close()
    render()
    notify(`${meal.name} scheduled at ${chosen}`, () => meal.time = before)
  }
}
function donate(meal, day = 'today'){
  const name = meal.name.toLowerCase()
  sheet(`Donate ${day}’s ${name}?`, `<p>Someone else will receive it instead of you. Donated meals aren’t credited back to your plan.</p>
    <button class="primary">Donate ${name}</button><button class="second">Keep ${name}</button>`)
  $('.second', dialog).onclick = () => dialog.close()
  $('.primary', dialog).onclick = () => {
    dialog.close()
    setStatus([meal], 'Pending', `${meal.name} donation requested`)
  }
}
function calendar(offset){
  const first = dateOf(offset, 0)
  const blanks = (first.getDay() + 6) % 7
  sheet('Choose a day', `
    <div class="calHead"><button class="round" data-step="-1" aria-label="Previous month">${icon('left')}</button><strong aria-live="polite">${format(first, {month:'long', year:'numeric'})}</strong><button class="round" data-step="1" aria-label="Next month">${icon('right')}</button></div>
    <div class="cal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => `<abbr>${day}</abbr>`).join('')}${'<span></span>'.repeat(blanks)}${monthDays(offset).map((meals, i) => `<button data-index="${i}" class="${!offset && i === TODAY ? 'isToday' : ''}" aria-pressed="${offset === picked.offset && i === picked.index}" aria-label="${format(dateOf(offset, i), {weekday:'long', day:'numeric', month:'long'})}: ${summary(meals)}">${i + 1}${marks(meals)}</button>`).join('')}</div>
    ${offset > 0 ? `<p>Your current plan runs until ${planEnd}.</p>` : `<div class="key">${['Delivered', 'Skipped', ...(DONATING ? ['Donated'] : []), 'Upcoming'].map(label => `<span>${mark(label)}${label}</span>`).join('')}</div>`}`)
  dialog.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
    calendar(offset + Number(button.dataset.step))
    $(`[data-step="${button.dataset.step}"]`, dialog).focus()
  })
  $('.cal', dialog).onclick = event => {
    const button = event.target.closest('[data-index]')
    if(!button) return
    picked = {offset, index:Number(button.dataset.index)}
    dialog.close()
    render({scroll:true})
  }
}

/* Events */
$('#today').onclick = event => {
  const button = event.target.closest('[data-today]')
  if(!button || Number(button.dataset.today) === current) return
  current = Number(button.dataset.today)
  render({animate:true})
}
$('#now').onclick = event => {
  const action = event.target.closest('[data-do]')?.dataset.do
  if(action === 'time') changeTime(today[current], current, dateOf(0, TODAY))
  if(action === 'donate') donate(today[current])
}
strip.onclick = event => {
  const button = event.target.closest('[data-index]')
  if(button) goTo(Number(button.dataset.index))
}
days.onclick = event => {
  // Neighbouring cards are inert, so a tap on one lands on the rail itself.
  if(event.target === days){
    const box = days.children[picked.index].getBoundingClientRect()
    if(event.clientX < box.left) goTo(picked.index - 1)
    if(event.clientX > box.right) goTo(picked.index + 1)
    return
  }
  const button = event.target.closest('[data-do]')
  if(!button) return
  const meals = monthDays(picked.offset)[picked.index]
  const date = dateOf(picked.offset, picked.index)
  const m = Number(button.dataset.m)
  const meal = meals[m]
  if(button.dataset.do === 'time') changeTime(meal, m, date)
  if(button.dataset.do === 'donate') donate(meal, picked.index === TODAY ? 'today' : 'tomorrow')
  if(button.dataset.do === 'skip'){
    if(meal.status) setStatus([meal], '', `${meal.name} is back on for ${short(date)}`)
    else setStatus([meal], 'Skipped', `${meal.name} skipped. We’ve added a meal to the end of your plan.`)
  }
}
$('#monthSwitch').onclick = () => calendar(picked.offset)
$('#alerts').onclick = () => {
  $('#alerts').classList.add('read')
  sheet('Notifications', (now < CUTOFF ? '<p>You can skip tomorrow’s meals until 9 pm tonight.</p>' : '<p>Skipping for tomorrow has closed.</p>')
    + (DONATING ? '<p>Your last donated meal reached someone. That makes three this month.</p>' : ''))
}
$('#account').onclick = () => sheet('Your plan', `<p>Monthly plan, active until ${planEnd}</p><p>Breakfast, lunch and dinner every day</p>`)
$('#toHome').onclick = () => {
  picked = {offset:0, index:TODAY + 1}
  render({scroll:true})
  main.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'})
}
dialog.onclick = event => {
  if(event.target === dialog && event.clientY < dialog.getBoundingClientRect().top) dialog.close()
}
main.onscroll = () => app.classList.toggle('past', main.scrollTop > $('.plan').offsetTop - 44)
names.forEach((_, m) => { new Image().src = art(m, true) })
const showClock = () => $('#clock').textContent = `${(Math.floor(now / 60) + 11) % 12 + 1}:${String(now % 60).padStart(2, '0')}`
showClock()
render({scroll:true, animate:true})

const ticking = now >= CUTOFF - 60 && now < CUTOFF && setInterval(() => {
  const left = Math.max(0, secondsLeft())
  days.querySelectorAll('.timer').forEach(timer => timer.textContent = clockFace(left))
  // Each minute, move the rest of the screen on too, unless someone is mid-swipe.
  const minute = CUTOFF - Math.ceil(left / 60)
  if(minute === now || Math.abs(days.scrollLeft - cardLeft(picked.index)) > 2) return
  now = minute
  today.forEach(meal => { if(['', 'On the way'].includes(meal.status)) meal.status = progress(meal.time) })
  showClock()
  render()
  if(!left) clearInterval(ticking)
}, 1000)
