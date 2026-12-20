// Illustrative local snapshot: Saturday 14 November 2026, 12:15 pm. Lunch has left the kitchen; dinner hasn't.
// Add ?at=20:15 to the address to see another time that day, or ?on=21 for another day (14 to 21). Add &open=calendar to start on Manage with tomorrow chosen.
// The lock screen reminder opens ?on=20&at=20:00&open=calendar.
// The clock only runs in the hour before skipping closes.
// From 9 pm, with the day's meals all delivered, the top of the page moves on to tomorrow. Add &meal=lunch to start on that meal.
// Add &donated=dinner to see a meal that was given away, at whichever step the time puts it.
// Once a meal is on its way, its time can't change and it can't be donated.
// Changes last for this preview session only. No orders or donations are placed.
const $ = (selector, root = document) => root.querySelector(selector)
const icon = name => `<svg aria-hidden="true" class="icon"><use href="#${name}"/></svg>`
const names = ['Breakfast', 'Lunch', 'Dinner']
const usual = ['7:30 am', '1:00 pm', '8:30 pm']
const windows = [[6.5, 10], [12, 15], [19, 22]] // when each meal can arrive, in hours
const STEP = 15 // minutes between the times on offer
// What's in each dabba, matching the photos. The same dishes every day until there's a real menu.
const dishes = [
  {title:'Poha with curd', about:'Peanuts, curry leaves and a squeeze of lime.'},
  {title:'Dal tadka with rice', about:'Yellow dal with cumin, over steamed rice.'},
  {title:'Paneer curry with roti', about:'Paneer in tomato gravy, with soft rotis.'}
]
// Skipped and paused meals go to a balance. Every message counts it in meals; only Profile adds what they're worth.
const PRICE = 120 // rupees a meal, a stand-in until there are real prices
const count = meals => `${meals} meal${meals === 1 ? '' : 's'}`
const CUTOFF = 21 * 60 // skipping tomorrow's meals closes at 9 pm
const JOURNEY = 75 // minutes from kitchen to door
const [, atHour, atMinute] = new URLSearchParams(location.search).get('at')?.match(/^([01]?\d|2[0-3]):([0-5]\d)$/) || [0, 12, 15]
let now = atHour * 60 + Number(atMinute)
const [, onDay] = new URLSearchParams(location.search).get('on')?.match(/^(1[4-9]|2[01])$/) || [0, 14]
const TODAY = onDay - 1 // index of 14 November in the plan month
const NUDGE = 21 // index of 22 November. This person skips every second Sunday, so it's the next one due
const sundaysOff = [[-1, 10], [-1, 24], [0, 7]] // the ones already skipped: 11 and 25 October, 8 November
// Invented places, standing in until there's a real partner.
const ngos = [
  {name:'Saanjh Community Kitchen', about:'They serve hot dinners at a night shelter.'},
  {name:'Little Steps Children’s Home', about:'They serve children a warm lunch every day.'}
]
const donatedOn = [[3, 2, 0], [9, 1, 1], [12, 2, 0]] // day, meal and where it went: dinner on the 4th, lunch on the 10th, dinner on the 13th
const planEnd = '30 Nov'
const app = $('.app'), main = $('main'), dialog = $('dialog'), toast = $('#toast')

const dateOf = (offset, index) => new Date(2026, 10 + offset, index + 1)
const format = (date, options) => date.toLocaleDateString('en-GB', options)
const short = date => format(date, {day:'numeric', month:'short'})
const minutes = time => {
  const [, h, m, half] = time.match(/(\d+):(\d+) (am|pm)/)
  return (h % 12 + (half === 'pm' ? 12 : 0)) * 60 + Number(m)
}
const clock = total => `${(Math.floor(total / 60) + 11) % 12 + 1}:${String(total % 60).padStart(2, '0')} ${total < 720 ? 'am' : 'pm'}`
const duration = total => [total >= 60 && Math.floor(total / 60) + (total < 120 ? ' hour' : ' hours'), total % 60 && total % 60 + ' min'].filter(Boolean).join(' ')

const progress = time => now >= minutes(time) ? 'Delivered' : now >= minutes(time) - JOURNEY ? 'On the way' : ''
// A donated meal makes the same journey to someone else: will be donated, on its way, donated.
const giving = {'':'Pending', 'On the way':'Sharing', Delivered:'Donated'}
const isGiven = meal => Object.values(giving).includes(meal.status)

const months = new Map()
function monthDays(offset){
  if(!months.has(offset)){
    const size = new Date(2026, 11 + offset, 0).getDate()
    months.set(offset, Array.from({length:size}, (_, i) => offset > 0 ? [] : names.map((name, m) => ({
      name, time:usual[m],
      status: sundaysOff.some(([month, day]) => month === offset && day === i) ? 'Skipped'
        : offset < 0 ? 'Delivered'
        : donatedOn.some(([day, which]) => day === i && which === m) ? 'Donated'
        : (i === 0 && m === 2) || (i === 4 && m === 1) || (i === 15 && m === 1) ? 'Skipped'
        : i < TODAY ? 'Delivered'
        : i === TODAY ? progress(usual[m]) : ''
    }))))
  }
  return months.get(offset)
}
const today = monthDays(0)[TODAY]
const mealsShared = () => SHARED + [...today, ...monthDays(0)[TODAY + 1]].filter(isGiven).length // tomorrow's can be donated once skipping closes
const gaveAway = new URLSearchParams(location.search).get('donated')
today.forEach(meal => { if(meal.name.toLowerCase() === gaveAway) meal.status = giving[meal.status] })
// The day at the top of the page. Half an hour after the last delivery it moves on to tomorrow. The cards below start at tomorrow either way.
// It's settled when the page opens, so nothing changes under someone's finger. By then skipping has closed, so the way out is donating.
const AHEAD = !gaveAway && today.every(meal => ['Delivered', 'Skipped'].includes(meal.status)) && now >= minutes(today[2].time) + 30
const HERO = AHEAD ? TODAY + 1 : TODAY
const onTop = monthDays(0)[HERO]
let picked = {offset:0, index:TODAY + 1}
const startOn = gaveAway || new URLSearchParams(location.search).get('meal')
let current = onTop.findIndex(meal => meal.name.toLowerCase() === startOn)
if(current < 0) current = onTop.findIndex(meal => !['Delivered', 'Skipped'].includes(meal.status))
if(current < 0) current = 2

const when = ({offset, index}) => offset || Math.sign(index - TODAY)
const art = (m, open) => `assets/${names[m].toLowerCase()}-${open ? 'open' : 'closed'}.png`
// A tick, cross or heart once something has happened to a meal; a plain dot until then.
const markName = {Delivered:'delivered', Skipped:'skipped', Paused:'paused', Donated:'donated', Pending:'donated', Sharing:'donated'}
const mark = status => markName[status] ? `<svg class="mark ${markName[status]}"><use href="#${markName[status]}"/></svg>` : '<i class="mark"></i>'
const marks = meals => `<span class="marks" aria-hidden="true">${meals.map(meal => mark(meal.status)).join('')}</span>`
const badge = '<svg class="likely" aria-hidden="true"><use href="#maybe"/></svg>' // sits on days they might skip
const summary = meals => meals.length ? meals.map(meal => `${meal.name} ${({Pending:'will be donated', Sharing:'on its way to someone'}[meal.status] || meal.status || 'scheduled').toLowerCase()}`).join(', ') : 'no meals planned'

/* Today, or tomorrow once today is done */
function renderToday(animate){
  const meal = onTop[current]
  const name = meal.name
  app.dataset.meal = name.toLowerCase()
  $('meta[name=theme-color]').content = managing ? '#f2f2f2' : ['#fce7b8','#cfe5d9','#dadcf5'][current]
  const wait = minutes(meal.time) - now
  const left = wait < 60 ? `${wait} minute${wait === 1 ? '' : 's'}` : duration(wait)
  const done = Math.round((JOURNEY - wait) / JOURNEY * 100)
  const title = {
    '':`${name} scheduled <span class="at">at <button class="time" data-do="time" aria-label="${meal.time}. Change ${name.toLowerCase()} time">${meal.time}${icon('edit')}</button></span>`,
    'On the way':`${name} arrives<br>in <b>${left}</b>`, Delivered:`${name} was<br>delivered`,
    Pending:`${name} will<br>be donated`, Sharing:`${name} is on its<br>way to someone`, Donated:`${name} was<br>donated`, Skipped:`${name} is<br>skipped`
  }[meal.status]
  // Every message opens with one marker in the same spot: a tick, a clock or the ETA.
  const marker = {
    Delivered:`<span class="done tick${animate ? ' go' : ''}">${icon('ok')}</span>`,
    'On the way':`<p class="eta">ETA <b>${meal.time}</b></p>`,
    '':`<span class="done">${icon('scheduled')}</span>`,
    Pending:`<span class="done heart">${icon('donated')}</span>`,
    Donated:`<span class="done heart${animate ? ' go' : ''}">${icon('donated')}</span>`
  }
  marker.Sharing = marker['On the way']
  if(AHEAD) marker[''] = marker.Skipped = '<p class="eta"><b>Tomorrow</b></p>'
  const at = `<p class="wait">At ${meal.time}</p>`
  const below = {Delivered:at, Donated:at, Pending:`<p class="wait">${AHEAD ? 'Tomorrow' : ['This morning', 'This afternoon', 'Tonight'][current]} at ${meal.time}</p>`, Skipped:'<p class="wait">The meal is in your balance</p>', '':`<p class="wait">Don’t want it? <button class="link" data-do="donate" aria-label="Donate ${name.toLowerCase()}">Donate${icon('donated')}</button></p>`, 'On the way':`<div class="trip${animate ? ' go' : ''}" style="--done:${done / 100}" role="progressbar" aria-label="Delivery progress" aria-valuenow="${done}" aria-valuetext="On the way, ${done}% of the journey done">
      <span class="road"><i></i></span>${meal.status === 'Sharing' ? `<span class="end">${icon('donated')}</span>` : ''}<span class="rider">${icon('rider')}</span>
    </div>`}
  below.Sharing = below['On the way']
  $('#now').innerHTML = (marker[meal.status] || '') + `<h1>${title}</h1>` + (below[meal.status] || '')
  const dish = $('.dish')
  dish.querySelectorAll('img').forEach(img => img.src = art(current, true))
  if(animate){
    dish.classList.remove('in')
    void dish.offsetWidth
    dish.classList.add('in')
  }
  // The tabs stay in the page and only change, so the highlight can slide from one to the next.
  const tabs = $('#today')
  if(!tabs.children.length) tabs.innerHTML = onTop.map((item, m) => `<button data-today="${m}">${item.name}<small></small></button>`).join('')
  tabs.style.setProperty('--at', current)
  onTop.forEach((item, m) => {
    tabs.children[m].setAttribute('aria-pressed', m === current)
    $('small', tabs.children[m]).textContent = {Delivered:'Delivered', Pending:'Donating', Sharing:'Donating', Donated:'Donated', Skipped:'Skipped'}[item.status] || item.time
  })
}

/* Plan */
// Skipping tomorrow's meals: no countdown most of the day, a running timer in the last hour, then closed.
const openedAt = performance.now(), openedNow = now
const secondsLeft = () => (CUTOFF - openedNow) * 60 - (openedNow >= CUTOFF - 60 ? Math.floor((performance.now() - openedAt) / 1000) : 0)
const clockFace = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
// Breaks people have set in the plan month, as first and last day.
const pauses = []
const pauseOver = index => pauses.findLast(({from, to}) => index >= from && index <= to)
const span = ({from, to}) => from === to ? short(dateOf(0, from)) : `${from + 1} – ${short(dateOf(0, to))}`
const pausedIn = ({from, to}) => monthDays(0).slice(from, to + 1).flat().filter(meal => meal.status === 'Paused')
const closed = (offset, index) => !offset && index === TODAY + 1 && now >= CUTOFF
// Guessing what they might skip: the same meal, skipped every second week three times running.
const wasSkipped = (index, m) => {
  const date = dateOf(0, index)
  return monthDays((date.getFullYear() - 2026) * 12 + date.getMonth() - 10)[date.getDate() - 1][m].status === 'Skipped'
}
const habit = (index, m) => [2, 4, 6].every(weeks => wasSkipped(index - weeks * 7, m))
// Only for meals still to come, and never one they've already chosen to keep.
const likelySkips = index => monthDays(0)[index].filter((meal, m) => !meal.status && !meal.kept && habit(index, m)).map(meal => meal.name.toLowerCase())
const mightSkip = (offset, index) => !offset && index > TODAY && !closed(offset, index) && likelySkips(index).length > 0
const reason = index => {
  const meals = likelySkips(index)
  return `You usually skip ${meals.length === 3 ? 'all meals' : meals.join(' and ')} on this day`
}
function deadline(offset, index){
  const meals = monthDays(offset)[index]
  const time = when({offset, index})
  const away = time > 0 && meals.some(meal => meal.status === 'Paused') && pauseOver(index)
  if(away) return `Paused ${span(away)}. <button class="link" data-do="resume">Resume all</button>`
  if(time < 0){
    const counts = ['Delivered', 'Donated', 'Skipped', 'Paused'].map(status => [meals.filter(meal => meal.status === status).length, status.toLowerCase()])
    return counts[0][0] === 3 ? 'All 3 meals delivered' : counts.filter(([count]) => count).map(count => count.join(' ')).join(', ')
  }
  if(time === 0) return !meals.some(meal => !meal.status) ? 'No more changes today' : 'Too late to skip today'
  if(closed(offset, index)) return meals.some(meal => !meal.status) ? 'Skipping has closed, but you can donate' : 'Skipping has closed'
  if(index === TODAY + 1) return CUTOFF - now > 60 ? 'Skip before 9 pm tonight'
    : `<strong>Skipping closes in <span class="timer" role="timer">${clockFace(secondsLeft())}</span></strong>`
  if(mightSkip(offset, index)) return badge + reason(index) // the skip sheet gives the deadline
  return `Skip before 9 pm on ${format(dateOf(offset, index - 1), {weekday:'short', day:'numeric', month:'short'})}`
}
function dayCard(offset, index){
  const meals = monthDays(offset)[index]
  const date = dateOf(offset, index)
  const relative = offset ? '' : {[TODAY - 1]:'Yesterday', [TODAY]:'Today', [TODAY + 1]:'Tomorrow'}[index]
  const title = relative ? `${relative}, ${format(date, {weekday:'short', day:'numeric', month:'short'})}` : `${format(date, {weekday:'long'})}, ${short(date)}`
  const time = when({offset, index})
  const body = !meals.length ? `<p class="none">No meals planned. Your current plan runs until ${planEnd}.</p>` : `
    <p class="until">${deadline(offset, index)}</p>
    <div class="meals">${meals.map((meal, m) => {
      const {name, status} = meal
      const label = status === 'Pending' ? 'Will be donated' : status === 'Sharing' ? 'On its way to someone' : status === 'Donated' ? 'This meal was donated' : status === 'Delivered' ? `Delivered at ${meal.time}` : status || meal.time
      const tag = status ? 'div' : 'button'
      const extra = status ? '' : ` data-do="time" data-m="${m}" aria-label="${name}, ${meal.time}. Change time"`
      const open = time > 0 && !closed(offset, index)
      const action = open ? (status ? 'Restore' : 'Skip') : time > 0 && !status ? 'Donate' : '' // today's meals are donated from home
      return `<div class="meal ${status.toLowerCase()}">
        <${tag} class="slot"${extra}><img src="${art(m, status === 'Delivered')}" alt="" draggable="false">${isGiven(meal) ? '<svg class="gave" aria-hidden="true"><use href="#donated"/></svg>' : ''}<strong>${name}</strong><span>${label}${status ? '' : icon('edit')}</span></${tag}>
        ${action ? `<button class="act" data-do="${action === 'Donate' ? 'donate' : 'skip'}" data-m="${m}" aria-label="${action} ${name.toLowerCase()}, ${short(date)}">${action}${action === 'Donate' ? icon('donated') : ''}</button>` : ''}${status === 'Donated' ? `<button class="info" data-do="where" data-m="${m}" aria-label="See where ${name.toLowerCase()} went">${icon('info')}</button>` : ''}
      </div>`
    }).join('')}</div>`
  return `<article class="day" data-card="${index}" aria-label="${title}"${index === picked.index ? '' : ' inert'}>
    <div class="face"><h2>${title}</h2>${body}</div>
  </article>`
}
/* Moving between days: the strip, the calendar and the cards always show the same day. */
const strip = $('#strip'), manage = $('#manage'), me = $('#me')
const calm = matchMedia('(prefers-reduced-motion:reduce)')
let managing = false, profiling = false
// How a row of cards moves, shared by the days and the suggestions below them. Cards before the first are hidden.
function cards(rail, first = 0){
  const cardLeft = index => {
    const card = rail.children[index]
    return card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2
  }
  // Where the rail is, counted in cards: 3.5 is halfway between the fourth and fifth.
  const position = () => first + rail.scrollLeft / (rail.children[first + 1].offsetLeft - rail.children[first].offsetLeft)
  const nearest = () => Math.max(first, Math.min(rail.children.length - 1, Math.round(position())))
  // Cards shrink as they leave the centre, towards it, so the gap beside the centre card stays even.
  // Only the face scales: the card itself is what scrolling snaps to, so its box has to stay put.
  function sizeCards(){
    const now = position()
    ;[...rail.children].forEach((card, i) => {
      if(card.hidden) return
      const away = Math.max(-1, Math.min(1, i - now))
      card.firstElementChild.style.cssText = `transform:scale(${1 - .08 * Math.abs(away)});transform-origin:${away > 0 ? 'left' : 'right'}`
    })
  }
  return {cardLeft, nearest, sizeCards}
}
// A row of day cards to swipe through. Home has one and the Manage page has another; only the one in front is live.
function carousel(rail, first = 0){
  let width = rail.clientWidth
  let heading = null // the day a tap is scrolling to, so days passed on the way aren't picked
  const {cardLeft, nearest, sizeCards} = cards(rail, first)
  function settle(){
    stopRace()
    heading = null
    rail.scrollTo({left:cardLeft(picked.index), behavior:'instant'})
    sizeCards()
  }
  function pick(index){
    if(index === picked.index) return
    rail.children[picked.index].inert = true
    rail.children[index].inert = false
    const cells = [strip, ...(managing ? [$('.cal')] : [])]
    cells.forEach(group => {
      $(`[data-index="${picked.index}"]`, group).setAttribute('aria-pressed', false)
      $(`[data-index="${index}"]`, group).setAttribute('aria-pressed', true)
    })
    picked = {...picked, index}
    const cell = strip.children[index]
    const left = cell.offsetLeft - strip.scrollLeft
    if(left < 20 || left + cell.offsetWidth > strip.clientWidth - 20)
      strip.scrollTo({left:cell.offsetLeft - (strip.clientWidth - cell.offsetWidth) / 2, behavior:calm.matches ? 'instant' : 'smooth'})
  }
  function goTo(index){
    index = Math.max(first, Math.min(rail.children.length - 1, index))
    const near = Math.abs(index - nearest()) <= 3 && !calm.matches
    heading = near ? index : null
    pick(index)
    if(!near && !calm.matches) return race(index)
    stopRace()
    rail.scrollTo({left:cardLeft(index), behavior:near ? 'smooth' : 'instant'})
  }
  // A far day gets one quick scroll, like a hard flick. Past six cards it skips the middle of the trip at top speed, where it
  // can't be seen, so the cards always pass slowly enough to read as movement and the 30th takes no longer than the 22nd.
  let racing = 0
  function stopRace(){
    cancelAnimationFrame(racing)
    racing = 0
    rail.style.scrollSnapType = ''
  }
  function race(index){
    stopRace()
    heading = index
    const from = rail.scrollLeft, to = cardLeft(index), pitch = Math.abs(cardLeft(index) - cardLeft(index ? index - 1 : 1))
    const way = Math.sign(to - from), trip = Math.min(Math.abs(to - from), pitch * 6), time = 340 + 50 * trip / pitch
    let start
    rail.style.scrollSnapType = 'none'
    const step = now => {
      start ??= now
      const t = Math.min(1, (now - start) / time)
      if(t === 1) return settle()
      const u = 1 - (1 - t) ** 1.5, gone = trip * u * u * (3 - 2 * u) // gathers speed, then a longer glide to a stop
      rail.scrollLeft = gone < trip / 2 ? from + way * gone : to - way * (trip - gone)
      racing = requestAnimationFrame(step)
    }
    racing = requestAnimationFrame(step)
  }
  const self = {
    goTo,
    render(){
      stopRace()
      rail.innerHTML = monthDays(picked.offset).map((_, i) => i < first ? '<article hidden></article>' : dayCard(picked.offset, i)).join('')
      settle()
    },
    isStill:() => Math.abs(rail.scrollLeft - cardLeft(picked.index)) <= 2
  }
  rail.addEventListener('scroll', () => {
    if(shown() !== self || rail.clientWidth !== width) return // a resize moved the rail, not the person; the observer below re-centres it
    sizeCards()
    const index = nearest()
    if(heading === null) pick(index)
    else if(index === heading && Math.abs(rail.scrollLeft - cardLeft(index)) < 2) heading = null
  }, {passive:true})
  rail.addEventListener('pointerdown', () => { if(racing) settle() }) // a touch on the way finishes the trip at once
  for(const type of ['wheel', 'touchstart']) rail.addEventListener(type, () => { if(!racing) heading = null }, {passive:true})
  new ResizeObserver(() => {
    width = rail.clientWidth
    if(width && rail.children.length && shown() === self) settle()
  }).observe(rail)
  dragScroll(rail, (shift, index) => {
    const landed = nearest()
    goTo(landed === index && Math.abs(shift) > 40 ? index - Math.sign(shift) : landed)
  }, () => heading = null)
  rail.onclick = event => {
    // Neighbouring cards are inert, so a tap on one lands on the rail itself.
    if(event.target !== rail) return changeMeal(event)
    const box = rail.children[picked.index].getBoundingClientRect()
    if(event.clientX < box.left) goTo(picked.index - 1)
    if(event.clientX > box.right) goTo(picked.index + 1)
  }
  return self
}

// Touch and trackpads scroll natively. This adds click-and-drag for a mouse.
function dragScroll(rail, release, start){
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
      start?.()
      rail.classList.add('dragging')
    }
    rail.scrollLeft = from.left - shift
  })
  const end = event => {
    if(!from) return
    const {x, index} = from
    from = null
    if(!moved) return
    release?.(event.clientX - x, index)
    rail.classList.remove('dragging')
    setTimeout(() => moved = false)
  }
  addEventListener('pointerup', end)
  addEventListener('pointercancel', end)
  rail.addEventListener('click', event => { if(moved) event.stopPropagation() }, true)
}
dragScroll(strip)
// Home only looks ahead: its cards start at tomorrow. Today is at the top, and past days are in Manage's calendar.
const homeDays = carousel($('#days'), TODAY + 1), manageDays = carousel($('#chosen'))
const shown = () => managing ? manageDays : homeDays

function renderStrip(scroll){
  const {offset, index} = picked
  strip.innerHTML = monthDays(offset).map((meals, i) => {
    const date = dateOf(offset, i)
    const isToday = !offset && i === TODAY
    return `<button data-index="${i}" class="${isToday ? 'isToday' : ''}" aria-pressed="${i === index}"${when({offset, index:i}) > 0 ? '' : ' hidden'} aria-label="${isToday ? 'Today, ' : ''}${format(date, {weekday:'long', day:'numeric', month:'long'})}: ${summary(meals)}">${isToday ? 'Today' : format(date, {weekday:'short'})}<strong>${i + 1}</strong>${marks(meals)}</button>`
  }).join('')
  const month = format(dateOf(offset, 0), {month:'long'})
  $('#monthSwitch').setAttribute('aria-label', `Manage ${month} meals`)
  if(scroll){
    const first = strip.children[Math.max(0, index - 1)]
    strip.scrollLeft = first.offsetLeft - 20
  }
}
function render({scroll, animate} = {}){
  // Keep keyboard focus on the same control after its markup is replaced.
  const focused = document.activeElement
  const held = focused?.closest?.('#now, #today, #strip, #days, #manage, #me')
  const card = focused?.closest?.('[data-card]')
  const key = held && ['do','m','today','index'].filter(k => focused.dataset[k] !== undefined).map(k => `[data-${k}="${focused.dataset[k]}"]`).join('')
  const left = strip.scrollLeft
  renderToday(animate)
  renderStrip(scroll)
  if(!scroll) strip.scrollLeft = left
  if(managing) renderManage()
  if(profiling) renderProfile()
  if(!pausing) shown().render()
  renderTips()
  if(key) $(`#${held.id} ${card ? `[data-card="${card.dataset.card}"] ` : ''}${key}`)?.focus({preventScroll:true})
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
// Give it a meal and the sheet opens with that dabba, in its colour, instead of a plain title.
function sheet(title, body, food){
  toast.className = ''
  const heading = `<h2 id="sheetTitle" tabindex="-1">${title}</h2>`
  if(food) dialog.dataset.tone = names[food.m].toLowerCase()
  else delete dialog.dataset.tone
  dialog.innerHTML = '<button class="grab" aria-label="Close"></button><div class="sheet">' + (food?.gift ? `<div class="serving gift" aria-hidden="true">${food.gift}</div><div class="picker offer">${heading}` : food ? `<div class="serving"><p class="tag">${names[food.m]} <b>${food.day}</b></p>${heading}<p>${dishes[food.m].about}</p>
      <img src="${art(food.m, true)}" alt=""></div>` : `<div class="sheetHead">${heading}</div>`) + body + (food?.gift ? '</div></div>' : '</div>')
  $('.grab', dialog).onclick = () => dismiss()
  if(!dialog.open) dialog.showModal()
  $('#sheetTitle').focus({preventScroll:true}) // announces the sheet without ringing the first button
}
function changeTime(meal, m, {offset, index, top}){
  const isToday = !offset && index === TODAY
  const start = minutes(meal.time)
  let [min, max] = windows[m].map(hour => hour * 60)
  if(isToday) min = Math.max(min, Math.ceil((now + JOURNEY + 1) / STEP) * STEP) // it still has to be cooked and driven over
  let time = start
  const at = value => max > min ? (value - min) / (max - min) : 0
  const hours = Array.from({length:Math.floor(max / 60) - Math.ceil(min / 60) + 1}, (_, i) => (Math.ceil(min / 60) + i) * 60)
  sheet(dishes[m].title, `<div class="picker">
    <div class="dial"><button class="round" data-by="-1" aria-label="${STEP} minutes earlier">${icon('minus')}</button>
      <div><small>Delivery time</small><output></output></div>
      <button class="round" data-by="1" aria-label="${STEP} minutes later">${icon('plus')}</button></div>
    <input type="range" min="${min}" max="${max}" step="${STEP}" aria-label="Delivery time">
    <div class="hours" aria-hidden="true">${hours.map(hour => `<span style="--at:${at(hour)}">${clock(hour).replace(':00', '')}</span>`).join('')}</div>
    <button class="primary"></button></div>`, {m, day:isToday ? 'today' : format(dateOf(offset, index), {weekday:'short', day:'numeric', month:'short'})})
  const range = $('input', dialog), save = $('.primary', dialog)
  function show(value){
    time = Math.max(min, Math.min(max, value))
    range.value = time
    range.style.setProperty('--at', at(time))
    range.setAttribute('aria-valuetext', clock(time))
    $('output', dialog).textContent = clock(time)
    $('[data-by="-1"]', dialog).disabled = time <= min
    $('[data-by="1"]', dialog).disabled = time >= max
    save.textContent = `Deliver at ${clock(time)}`
  }
  show(start)
  range.oninput = () => show(Number(range.value))
  dialog.querySelectorAll('[data-by]').forEach(button => button.onclick = () => show(time + button.dataset.by * STEP))
  save.onclick = () => {
    if(time === start) return dismiss()
    const before = meal.time
    meal.time = clock(time)
    render()
    timeSaved(meal, m, before, {offset, index, top})
  }
}
// A quick yes: the dabba slides to the middle and gets its tick, then the sheet leaves by itself. A tap sends it off sooner.
function timeSaved(meal, m, before, {offset, index, top}){
  const {tomorrow, day} = occasion(meal, offset, index), isToday = !offset && index === TODAY
  const box = $('.sheet', dialog), height = box.offsetHeight
  const place = element => {
    const {left, top, width} = element.getBoundingClientRect()
    return {left, top:top - box.getBoundingClientRect().top, width}
  }
  const was = place($('.serving img', dialog))
  box.innerHTML = `<div class="serving gift" aria-hidden="true">${pack(m)}</div><div class="picker offer"><h2 id="sheetTitle" tabindex="-1">${meal.name} arrives at ${meal.time}</h2>
    <p>${isToday ? 'Today' : tomorrow ? 'Tomorrow' : `On ${day}`}, instead of ${before}.</p></div>`
  box.classList.add('served', 'saved')
  settle(height)
  const dabba = $('.pack', box), is = place(dabba)
  if(!calm.matches) dabba.animate([{transform:`translate(${was.left - is.left}px,${was.top - is.top}px) scale(${was.width / is.width})`}, {transform:'none'}], {duration:420, easing:'cubic-bezier(.2,.8,.2,1)'})
  for(const part of box.children) part.onclick = () => dismiss() // not on the sheet itself: the tap that saved the time is still on its way up
  setTimeout(() => dabba.isConnected && dismiss(), 2200)
  dialog.addEventListener('close', () => $(top ? '#now [data-do=time]' : `${managing ? '#chosen' : '#days'} .day:not([inert]) [data-do=time][data-m="${m}"]`)?.focus({preventScroll:true}), {once:true})
}
// The thank you and the success state are shorter than the question, so the sheet eases to its new height.
function settle(from){
  const box = $('.sheet', dialog)
  if(!calm.matches) box.animate([{height:`${from}px`}, {height:`${box.offsetHeight}px`}], {duration:380, easing:'cubic-bezier(.2,.8,.2,1)'})
  $('#sheetTitle').focus({preventScroll:true})
}
// What the skip and restore sheets share: how they name the meal, the dabba in both states, and where focus returns.
function occasion(meal, offset, index){
  const date = dateOf(offset, index)
  return {name:meal.name.toLowerCase(), date, tomorrow:!offset && index === TODAY + 1, day:`${format(date, {weekday:'long'})}, ${short(date)}`}
}
const pack = (m, look = '') => `<span class="pack ${look}"><img src="${art(m, true)}" alt=""><img src="${art(m, false)}" alt=""><b>${icon('ok')}</b></span>`
function backToCard(m){
  dialog.addEventListener('close', () => $(`${managing ? '#chosen' : '#days'} .day:not([inert]) [data-do=skip][data-m="${m}"]`)?.focus({preventScroll:true}), {once:true})
}
// Skipping takes a moment on purpose: the meal, what happens to it, then a slide to confirm.
function skip(meal, m, {offset, index}){
  const {name, date, tomorrow, day} = occasion(meal, offset, index)
  const until = tomorrow ? 'tonight' : `on ${format(dateOf(offset, index - 1), {weekday:'short', day:'numeric', month:'short'})}`
  sheet(tomorrow ? `Skip tomorrow’s ${name}?` : `Skip ${name} on ${short(date)}?`, `<ul class="steps"><li>${icon('wallet')}<div><strong>You’ll get the meal back</strong><p>It goes to your balance, for your next plan.</p></div></li>
      <li>${icon('scheduled')}<div><strong>You can change your mind</strong><p>Bring it back before 9 pm ${until}.</p></div></li></ul>
    <button class="slide" aria-label="Skip ${name}"><span>Slide to skip</span><i>${icon('right')}</i></button>
    <button class="second">Keep ${name}</button>`, {m, gift:pack(m)})
  const button = $('.second', dialog)
  button.onclick = () => dismiss()
  slideToConfirm($('.slide', dialog), () => {
    if(closed(offset, index)){
      dismiss()
      return notify('Skipping has closed for tomorrow')
    }
    const height = $('.sheet', dialog).offsetHeight
    meal.status = 'Skipped'
    render()
    $('.sheet', dialog).classList.add('packed')
    $('#sheetTitle').textContent = `${meal.name} skipped`
    $('#sheetTitle').insertAdjacentHTML('afterend', `<p>We won’t cook or send it on ${day}.</p>`)
    $('.steps', dialog).outerHTML = `<button class="plusOne" aria-label="+1 meal added to your balance. See it on your profile"><span><b>+1 meal</b> added to your balance</span>${icon('right')}</button>`
    $('.plusOne', dialog).onclick = showBalance
    $('.slide', dialog).outerHTML = '<button class="primary">Done</button>'
    $('.primary', dialog).onclick = () => dismiss()
    button.textContent = 'Bring it back'
    button.onclick = () => {
      dismiss()
      meal.kept = true
      setStatus([meal], '', `${meal.name} is back on for ${short(date)}`)
    }
    settle(height)
  })
  backToCard(m)
}
// Restoring is good news, so it's one tap: the faded dabba comes back to life once it's confirmed.
function restore(meal, m, {offset, index}){
  const {name, date, tomorrow, day} = occasion(meal, offset, index)
  sheet(tomorrow ? `Restore tomorrow’s ${name}?` : `Restore ${name} on ${short(date)}?`, `<ul class="steps"><li>${icon('scheduled')}<div><strong>Arrives at ${meal.time}</strong><p>${dishes[m].title}, cooked fresh.</p></div></li>
      <li>${icon('wallet')}<div><strong>1 meal comes out of your balance</strong><p>It’s what you got back for ${meal.status === 'Paused' ? 'pausing' : 'skipping'}.</p></div></li></ul>
    <button class="primary">Restore ${name}</button>
    <button class="second">Keep it ${meal.status.toLowerCase()}</button>`, {m, gift:pack(m, 'resting')})
  $('.second', dialog).onclick = () => dismiss()
  $('.primary', dialog).onclick = () => {
    if(closed(offset, index)){
      dismiss()
      return notify('Changes have closed for tomorrow')
    }
    const height = $('.sheet', dialog).offsetHeight
    meal.status = ''
    meal.kept = true
    render()
    $('.sheet', dialog).classList.add('served')
    $('#sheetTitle').textContent = `${meal.name} is back on`
    $('#sheetTitle').insertAdjacentHTML('afterend', `<p>It arrives on ${day} at ${meal.time}.</p>`)
    $('.steps', dialog).remove()
    $('.second', dialog).remove()
    $('.primary', dialog).textContent = 'Done'
    $('.primary', dialog).onclick = () => dismiss()
    settle(height)
  }
  backToCard(m)
}
// Drag the knob across to confirm. A tap only shows which way to go; a second one confirms, for anyone who can't drag.
function slideToConfirm(track, confirm){
  const knob = $('i', track), label = $('span', track)
  const room = () => track.clientWidth - knob.offsetWidth - 2 * knob.offsetLeft
  let grip = null, by = 0, tapped = 0, done = false
  const move = value => {
    by = Math.max(0, Math.min(room(), value))
    track.style.setProperty('--by', `${by}px`)
    track.style.setProperty('--gone', by / room())
  }
  const finish = () => {
    if(done) return
    done = true
    track.classList.remove('held')
    move(room())
    $('use', knob).setAttribute('href', '#ok')
    setTimeout(() => dialog.open && track.isConnected && confirm(), calm.matches ? 0 : 380)
  }
  track.onpointerdown = event => {
    if(done || event.button) return
    grip = {x:event.clientX, moved:false, knob:event.clientX - track.getBoundingClientRect().left < knob.offsetLeft * 2 + knob.offsetWidth + 12}
    track.setPointerCapture(event.pointerId)
  }
  track.onpointermove = event => {
    if(!grip?.knob) return
    if(Math.abs(event.clientX - grip.x) > 4) grip.moved = true
    if(grip.moved){
      track.classList.add('held')
      move(event.clientX - grip.x)
    }
  }
  track.onpointerup = track.onpointercancel = event => {
    if(!grip) return
    const {moved} = grip
    grip = null
    track.classList.remove('held')
    if(!moved) return
    tapped = -1 // the click that follows a drag isn't a tap
    if(event.type === 'pointerup' && by > room() * .85) finish()
    else move(0)
  }
  track.onclick = event => {
    if(done) return
    if(tapped === -1) return tapped = 0
    if(!event.detail || tapped && event.timeStamp - tapped > 500) return finish() // keyboard, or a second, separate tap
    if(tapped) return
    tapped = event.timeStamp
    label.textContent = 'Slide, or tap again'
    if(!calm.matches) knob.animate([{translate:'0'}, {translate:'34px', offset:.45}, {translate:'0'}], {duration:620, easing:'cubic-bezier(.2,.8,.2,1)'})
  }
}
const gift = m => '<svg class="float"><use href="#donated"/></svg>'.repeat(6) + `<span><img src="${art(m, true)}" alt=""><svg><use href="#donated"/></svg></span>`
// Giving a meal away should feel good: show the meal, what it adds up to, then say thank you in the same sheet.
function donate(meal, day = 'today'){
  const m = names.indexOf(meal.name), name = meal.name.toLowerCase()
  const dish = dishes[m].title[0].toLowerCase() + dishes[m].title.slice(1)
  const when = day === 'today' ? ['this morning', 'this afternoon', 'tonight'][m] : day
  const total = mealsShared() + 1
  const hearts = Math.min(total, 6)
  sheet(`Donate your ${name}?`, `<p>Your ${dish} will go to someone who needs a meal ${when}.</p>
    <div class="tally"><span aria-hidden="true">${icon('donated').repeat(hearts)}</span><b>${total === 1 ? 'Your first donated meal' : `This makes ${total} meals donated`}</b></div>
    <button class="primary">Donate ${name}</button><button class="second">Keep ${name}</button>
    <small>Donated meals don’t add to your balance.</small>`, {m, gift:gift(m)})
  $('.second', dialog).onclick = () => dismiss()
  $('.primary', dialog).onclick = () => {
    const before = meal.status, height = $('.sheet', dialog).offsetHeight
    meal.status = 'Pending'
    render()
    $('.sheet', dialog).classList.add('thanked')
    $('#sheetTitle').textContent = 'Thank you, Moksha!'
    $('.offer p', dialog).textContent = `Someone will have a good ${name} ${when} because of you.`
    $('.tally b', dialog).textContent = total === 1 ? 'Your first donated meal' : `${total} meals donated`
    $('.second', dialog).remove()
    $('small', dialog).remove()
    $('.primary', dialog).textContent = 'Done'
    $('.primary', dialog).onclick = () => dismiss()
    settle(height)
    dialog.addEventListener('close', () => notify(`${meal.name} will be donated`, () => meal.status = before), {once:true})
  }
}

// Where a donated meal ended up, with a quiet note of what they've given so far.
function whereItWent(meal, m, {offset, index}){
  const name = meal.name.toLowerCase(), ngo = ngos[donatedOn.find(([day, which]) => day === index && which === m)?.[2] ?? 0]
  const day = !offset && index === TODAY ? 'today' : `on ${format(dateOf(offset, index), {weekday:'short', day:'numeric', month:'short'})}`
  sheet(`<span>Your ${name} went to</span> ${ngo.name}`, `<p>${ngo.about} Yours reached them ${day} at ${meal.time}.</p>
    <button class="primary">Got it</button>
    <small class="total">${icon('donated')}${shared() === 1 ? 'Your first donated meal' : `${shared()} meals donated so far`}</small>`, {m, gift:gift(m)})
  $('.primary', dialog).onclick = () => dismiss()
}

/* Manage: the whole month on its own page, with the same day cards underneath. It shares the chosen day with home. */
let cameFrom
let pausing = null // while choosing a break: {from, to, step}, where step says what the next tap sets
const canPause = index => index > TODAY && !closed(0, index)
function renderManage(){
  const {offset, index} = picked
  const first = dateOf(offset, 0)
  $('#calMonth').textContent = format(first, {month:'long', year:'numeric'})
  $('.cal').innerHTML = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name => `<abbr>${name}</abbr>`).join('') + '<span></span>'.repeat((first.getDay() + 6) % 7)
    + monthDays(offset).map((meals, i) => {
      const maybe = mightSkip(offset, i)
      return `<button data-index="${i}" aria-label="${format(dateOf(offset, i), {weekday:'long', day:'numeric', month:'long'})}: ${summary(meals)}${maybe ? `. ${reason(i)}` : ''}">${i + 1}${maybe ? badge : ''}${marks(meals)}</button>`
    }).join('')
  paintDays()
}
const dayButtons = () => document.querySelectorAll('.cal button')
// Which days are chosen. It changes the buttons in place, so a finger can keep dragging across them.
function paintDays(){
  const {offset, index} = picked
  dayButtons().forEach((day, i) => {
    day.className = dayClass(offset, i)
    day.disabled = !!pausing && !canPause(i)
    day.setAttribute('aria-pressed', pausing ? inBreak(i) : i === index)
  })
  $('#manageTitle').textContent = pausing ? 'Pause meals' : 'Manage meals'
  manage.classList.toggle('pausing', !!pausing)
  $('#break').innerHTML = pausing ? breakCard() : ''
  const hint = !pausing ? '' : pausing.from === pausing.to ? 'Drag to add days' : hints[pausing.step]
  if($('#hint').textContent !== hint) $('#hint').textContent = hint // only when it changes, so it isn't read out on every step of a drag
}
const inBreak = i => i >= pausing.from && i <= pausing.to
// A break is a week unless they say otherwise, cut short where the month ends.
const weekFrom = from => ({from, to:Math.min(from + 6, monthDays(0).length - 1)})
function dayClass(offset, i){
  const base = when({offset, index:i}) < 0 ? 'gone' : !offset && i === TODAY ? 'isToday' : ''
  if(!pausing || !inBreak(i)) return base
  return `in${i === pausing.from ? ' from' : ''}${i === pausing.to ? ' to' : ''}`
}
const hints = {open:'Drag across your days off', last:'Now pick your last day', done:'Drag an end to adjust'}
function breakCard(){
  const {from, to} = pausing, count = toPause().length, days = to - from + 1
  const weekday = (index, length) => format(dateOf(0, index), {weekday:length})
  const length = days % 7 ? `${days} day${days === 1 ? '' : 's'}` : `${days / 7} week${days === 7 ? '' : 's'}`
  return `<article class="face break"><svg class="case" aria-hidden="true"><use href="#suitcase"/></svg>
    <h2>${span(pausing)}</h2>
    <p>${length} off, ${days === 1 ? weekday(from, 'long') : `${weekday(from, 'short')} to ${weekday(to, 'short')}`}</p>
    <ul><li>${icon('calendar')}Meals are back on ${format(dateOf(0, to + 1), {weekday:'short', day:'numeric', month:'short'})}</li>
      ${count ? `<li>${icon('wallet')}${count === 1 ? '1 meal goes' : `${count} meals go`} to your balance</li>` : ''}</ul>
    <button class="primary" data-do="break"${count ? '' : ' disabled'}>${count ? `Pause ${count} meal${count === 1 ? '' : 's'}` : 'Nothing to pause'}</button></article>`
}
// Meals already skipped stay skipped.
const toPause = () => monthDays(0).slice(pausing.from, pausing.to + 1).flat().filter(meal => !meal.status)
function startPause(){
  const days = monthDays(0), free = days.findIndex((meals, i) => canPause(i) && meals.some(meal => !meal.status))
  pausing = {...weekFrom(free < 0 ? days.findIndex((meals, i) => canPause(i)) : free), step:'open'}
  toast.className = ''
  if(picked.offset) picked = {offset:0, index:TODAY + 1}
  render({scroll:true})
  manage.scrollTop = 0
  fadeClosedDays()
  $('#back').focus({preventScroll:true})
}
// Days that can't be paused fade away as the calendar switches over.
function fadeClosedDays(){
  if(!calm.matches) document.querySelectorAll('.cal button:disabled').forEach(day => {
    const fade = {duration:450, easing:'ease-out'}
    day.animate([{opacity:1}, {}], fade)
    day.querySelector('.marks')?.animate([{opacity:1}, {}], fade)
  })
}
function endPause(){
  pausing = null
  render()
  $('#pause').focus({preventScroll:true})
}
function tapBreak(index){
  const {from, step} = pausing
  pausing = step === 'last' && index >= from ? {from, to:index, step:'done'} : {...weekFrom(index), step:'last'}
  paintDays()
  showBreak()
}
const showBreak = () => $('#break').scrollIntoView({block:'nearest', behavior:calm.matches ? 'instant' : 'smooth'})
// Dragging across the calendar chooses the break in one go, even before tapping Pause meals.
// Picking up either end of a chosen break moves that end; starting anywhere else begins a new one.
let sweep = null, swept = false
function dayUnder({clientX, clientY}){
  const days = dayButtons(), first = days[0].getBoundingClientRect(), next = days[7].getBoundingClientRect(), box = $('.cal').getBoundingClientRect()
  const column = Math.max(0, Math.min(6, Math.floor((clientX - box.left) / box.width * 7)))
  const row = Math.floor((clientY - first.top) / (next.top - first.top))
  const index = row * 7 + column - (dateOf(0, 0).getDay() + 6) % 7
  return Math.max([...days].findIndex((_, i) => canPause(i)), Math.min(days.length - 1, index))
}
$('.cal').addEventListener('pointerdown', event => {
  swept = false
  const day = event.target.closest('[data-index]'), index = Number(day?.dataset.index)
  if(!day || event.button || !event.isPrimary || picked.offset || !canPause(index)) return
  const anchor = !pausing ? index : index === pausing.to ? pausing.from : index === pausing.from && pausing.step === 'done' ? pausing.to : index
  sweep = {id:event.pointerId, anchor, at:index}
})
$('.cal').addEventListener('pointermove', event => {
  if(event.pointerId !== sweep?.id) return
  const index = dayUnder(event), {anchor, at} = sweep
  if(index === at) return
  const starting = !pausing
  sweep.at = index
  if(!swept){
    swept = true
    $('.cal').setPointerCapture(event.pointerId)
    toast.className = ''
  }
  pausing = {from:Math.min(anchor, index), to:Math.max(anchor, index), step:'done'}
  paintDays()
  if(starting) fadeClosedDays()
})
for(const type of ['pointerup', 'pointercancel']) $('.cal').addEventListener(type, event => {
  if(event.pointerId !== sweep?.id) return
  sweep = null
  if(swept) showBreak()
})
function confirmBreak(){
  const {from, to} = pausing, meals = toPause()
  pauses.push({from, to})
  pausing = null
  picked = {offset:0, index:from}
  setStatus(meals, 'Paused', `Paused ${span({from, to})}. ${count(meals.length)} added to your balance.`)
  $('#pause').focus({preventScroll:true})
}
function openManage(){
  managing = true
  cameFrom = picked
  toast.className = ''
  render()
  manage.scrollTop = 0
  manage.inert = false
  main.inert = true
  app.classList.add('managing')
  fadeTop()
  $('#back').focus({preventScroll:true})
}
function closeManage(){
  if(pausing) return endPause()
  managing = false
  toast.className = ''
  // Home has no card for today, a past day or a month without meals, so it goes back to where it was.
  if(when(picked) < 1 || !monthDays(picked.offset)[picked.index].length) picked = cameFrom
  render({scroll:true})
  manage.inert = true
  main.inert = false
  app.classList.remove('managing')
  fadeTop()
  $('#monthSwitch').focus({preventScroll:true})
}
function choose(offset, index){
  if(offset === picked.offset) shown().goTo(index)
  else {
    picked = {offset, index}
    render({scroll:true})
  }
  $('#chosen').scrollIntoView({block:'nearest', behavior:calm.matches ? 'instant' : 'smooth'})
}

/* Profile: who you are and how the plan is going. */
function renderProfile(){
  const meals = monthDays(0).flat(), count = (...states) => meals.filter(meal => states.includes(meal.status)).length
  const used = count('Delivered', 'Donated', 'Pending', 'Sharing'), skipped = count('Skipped'), paused = count('Paused'), back = skipped + paused
  $('#planEnd').textContent = planEnd
  $('#plan').innerHTML = `<div class="face"><h2>${meals.length - used - back} meals left</h2><p>${[`${used} used`, skipped && `${skipped} skipped`, paused && `${paused} paused`].filter(Boolean).join(', ')}</p>
      <div class="left" aria-hidden="true"><i style="width:${used / (meals.length - back) * 100}%"></i></div></div>
    <div class="face given purse"><span><strong>${back ? `${back} meal${back === 1 ? '' : 's'}` : 'No meals'} in your balance</strong><small>${back ? `Worth ₹${(back * PRICE).toLocaleString('en-IN')} off your next plan` : 'Meals you skip in time land here'}</small></span>${icon('wallet')}</div>
    <div class="face"><h2>Your usual times</h2><ul class="usual">${names.map((name, m) => `<li><img src="${art(m, false)}" alt="">${name}<span>${usual[m]}</span></li>`).join('')}</ul></div>
    <button class="face given" data-do="about"><span><strong>${shared()} meal${shared() === 1 ? '' : 's'} donated</strong><small>How donating a meal works</small></span>${icon('donated')}</button>`
}
function openProfile(){
  profiling = true
  toast.className = ''
  renderProfile()
  me.scrollTop = 0
  me.inert = false
  main.inert = manage.inert = true
  app.classList.add('profiling')
  fadeTop()
  $('#leave').focus({preventScroll:true})
}
// Profile can open over home or over Manage, and goes back to whichever it covered.
function closeProfile(){
  profiling = false
  toast.className = ''
  me.inert = true
  ;(managing ? manage : main).inert = false
  app.classList.remove('profiling')
  fadeTop()
  $(managing ? '#back' : '#hello').focus({preventScroll:true})
}
// From a skipped meal straight to the balance it joined, which lights up for a moment on arrival.
function showBalance(){
  dialog.addEventListener('close', () => $('#leave').focus({preventScroll:true}), {once:true})
  dismiss()
  openProfile()
  if(!calm.matches) $('.purse').animate([{backgroundColor:'#d3e6db'}, {}], {duration:1100, delay:420, easing:'ease-out', fill:'backwards'})
}

/* Suggestions at the end of home: plan ahead, going away, and what donated meals add up to. */
const tips = $('#tips'), nudges = cards(tips)
const SHARED = donatedOn.length // meals donated before today; 0 shows the first-time message instead
const shared = () => SHARED + today.filter(meal => meal.status === 'Donated').length
const trio = `<span class="three">${[0, 2, 1].map(m => `<img src="${art(m, false)}" alt="" draggable="false">`).join('')}<svg><use href="#donated"/></svg></span>`
// What donating does and what it costs, in that order.
function aboutDonating(){
  const steps = [
    ['scheduled', 'Too late to skip?', 'Tap Donate under today’s meal, any time before it leaves the kitchen.'],
    ['rider', 'It goes to someone else', 'We deliver it to a person who needs it, instead of to you.'],
    ['wallet', 'It isn’t credited', 'Donated meals don’t add to your balance, so skip early when you can.']
  ]
  sheet('Donating meals', `<div class="impact">${trio}${shared() ? `<strong>${shared()} meal${shared() === 1 ? '' : 's'} donated so far</strong><p>Each one reached someone who needed it.</p>` : ''}</div>
    <ul class="steps">${steps.map(([name, title, text]) => `<li>${icon(name)}<div><strong>${title}</strong><p>${text}</p></div></li>`).join('')}</ul>
    <button class="primary">Got it</button>`)
  $('.primary', dialog).onclick = () => dismiss()
}
const upcomingBreak = () => pauses.findLast(one => pausedIn(one).length)
function renderTips(){
  const planned = monthDays(0)[NUDGE].some(meal => meal.status), sunday = short(dateOf(0, NUDGE))
  const given = today.filter(meal => ['Pending', 'Sharing'].includes(meal.status)).map(meal => meal.name.toLowerCase())
  const away = upcomingBreak()
  const list = [
    {kind:'ahead', title:planned ? 'Sunday is sorted' : NUDGE === TODAY + 1 ? 'Skipping tomorrow?' : 'Skipping next Sunday?', text:planned ? `You can still change ${sunday} until 9 pm the night before.` : `You usually skip every second Sunday${NUDGE === TODAY + 1 ? '.' : ', so plan it ahead.'}`, action:`${planned ? 'See' : 'Plan'} ${sunday}`,
      art:'<span class="leaf"><b>Sun</b>' + (NUDGE + 1) + '</span>'},
    {kind:'away', title:away ? 'Enjoy your break' : 'Going on a holiday?', text:away ? `Your meals are paused ${span(away)}.` : 'Pause your meals and pick up when you’re back.', action:away ? 'See dates' : 'Choose dates', art:'<svg><use href="#suitcase"/></svg>'},
    {kind:'give', title:shared() ? `You’ve donated ${shared()} meal${shared() === 1 ? '' : 's'}` : 'Can’t eat a meal? Donate it',
      text:given.length ? `Today’s ${given.join(' and ')} will make it ${shared() + given.length}. Thank you.` : shared() ? 'Each one reached someone who needed it.' : 'It reaches someone who needs it.',
      action:'Learn more', art:trio}
  ]
  const html = list.map(({kind, title, text, action, art}) => `<article class="nudge"><div class="tip ${kind}"><h3>${title}</h3><p>${text}</p><button data-tip="${kind}">${action}</button>
    <span class="pic" aria-hidden="true">${art}</span></div></article>`).join('')
  if(tips.dataset.html === html) return
  const left = tips.scrollLeft
  tips.innerHTML = tips.dataset.html = html
  tips.scrollLeft = left
  nudges.sizeCards()
}
const nudgeTo = index => tips.scrollTo({left:nudges.cardLeft(Math.max(0, Math.min(tips.children.length - 1, index))), behavior:calm.matches ? 'instant' : 'smooth'})
let nudgeFrom = 0, nudgeAt = 0, tipsWidth = tips.clientWidth
tips.addEventListener('scroll', () => {
  if(tips.clientWidth !== tipsWidth) return
  nudges.sizeCards()
  nudgeAt = nudges.nearest()
}, {passive:true})
new ResizeObserver(() => {
  if(tips.clientWidth === tipsWidth) return
  tipsWidth = tips.clientWidth
  tips.scrollTo({left:nudges.cardLeft(nudgeAt), behavior:'instant'})
  nudges.sizeCards()
}).observe(tips)
dragScroll(tips, shift => {
  const landed = nudges.nearest()
  nudgeTo(landed === nudgeFrom && Math.abs(shift) > 40 ? nudgeFrom - Math.sign(shift) : landed)
}, () => nudgeFrom = nudges.nearest())
tips.onclick = event => {
  // A tap on the card peeking in from the side brings it over first. The keyboard goes straight to the button.
  const card = [...tips.children].indexOf(event.target.closest('.nudge'))
  if(event.detail && card >= 0 && card !== nudges.nearest()) return nudgeTo(card)
  const kind = event.target.closest('[data-tip]')?.dataset.tip
  if(kind === 'ahead'){
    openManage()
    choose(0, NUDGE)
  }
  if(kind === 'away'){
    const away = upcomingBreak()
    openManage()
    if(away) choose(0, away.from)
    else startPause()
  }
  if(kind === 'give') aboutDonating()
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
  if(action === 'time') changeTime(onTop[current], current, {offset:0, index:HERO, top:true})
  if(action === 'donate') donate(onTop[current], AHEAD ? 'tomorrow' : 'today')
}
strip.onclick = event => {
  const button = event.target.closest('[data-index]')
  if(button) shown().goTo(Number(button.dataset.index))
}
function changeMeal(event){
  const button = event.target.closest('[data-do]')
  if(!button) return
  if(button.dataset.do === 'break') return confirmBreak()
  if(button.dataset.do === 'resume'){
    const away = pauseOver(picked.index), meals = pausedIn(away)
    return setStatus(meals, '', `Meals are back on for ${span(away)}. ${count(meals.length)} came out of your balance.`)
  }
  const meals = monthDays(picked.offset)[picked.index]
  const m = Number(button.dataset.m)
  const meal = meals[m]
  if(button.dataset.do === 'where') whereItWent(meal, m, picked)
  if(button.dataset.do === 'time') changeTime(meal, m, picked)
  if(button.dataset.do === 'donate') donate(meal, 'tomorrow')
  if(button.dataset.do === 'skip'){
    if(meal.status) restore(meal, m, picked)
    else skip(meal, m, picked)
  }
}
$('#monthSwitch').onclick = openManage
$('#back').onclick = closeManage
$('#hello').onclick = openProfile
$('#leave').onclick = closeProfile
$('#plan').onclick = event => { if(event.target.closest('[data-do=about]')) aboutDonating() }
$('#pause').onclick = startPause
$('#break').onclick = changeMeal
$('.cal').onclick = event => {
  if(swept && event.detail) return // the click that ends a drag
  const button = event.target.closest('[data-index]')
  if(button && pausing) tapBreak(Number(button.dataset.index))
  else if(button) choose(picked.offset, Number(button.dataset.index))
}
manage.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
  const offset = picked.offset + Number(button.dataset.step)
  choose(offset, offset ? 0 : TODAY + 1)
})
addEventListener('keydown', event => {
  if(event.key !== 'Escape' || !(managing || profiling) || dialog.open) return
  event.stopImmediatePropagation() // go back one page, not out of full screen
  if(profiling) closeProfile()
  else closeManage()
}, true)
$('#alerts').onclick = () => {
  $('#alerts').classList.add('read')
  sheet('Notifications', (now < CUTOFF ? '<p>You can skip tomorrow’s meals until 9 pm tonight.</p>' : '<p>Skipping for tomorrow has closed.</p>'))
}
$('#account').onclick = openProfile
$('#toHome').onclick = () => {
  picked = {offset:0, index:TODAY + 1}
  render({scroll:true})
  main.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'})
}
// Sheets go away with a tap on the pill, a tap outside, or a pull down from the top.
let leaving = null
function dismiss(from = 0){
  if(leaving || !dialog.open) return
  if(calm.matches) return dialog.close()
  const timing = {duration:220, easing:'ease-in', fill:'forwards'}
  const fade = dialog.animate([{opacity:1}, {opacity:0}], {...timing, pseudoElement:'::backdrop'})
  leaving = dialog.animate([{transform:`translateY(${from}px)`}, {transform:`translateY(${dialog.offsetHeight + 40}px)`}], timing)
  leaving.onfinish = () => {
    dialog.close()
    leaving.cancel()
    fade.cancel()
    leaving = null
  }
}
let pull = null, pulled = false, pressedOutside = false
dialog.addEventListener('pointerdown', event => {
  pulled = false
  pressedOutside = event.target === dialog
  if(!event.button && !leaving && event.target.closest('.grab, .serving, .sheetHead')) pull = {y:event.clientY, by:0, at:event.timeStamp}
})
addEventListener('pointermove', event => {
  if(!pull) return
  pull.by = Math.max(0, event.clientY - pull.y)
  if(pull.by > 5) pulled = true
  if(pulled) dialog.style.translate = `0 ${pull.by}px`
})
for(const type of ['pointerup', 'pointercancel']) addEventListener(type, event => {
  if(!pull) return
  const {by, at} = pull, quick = by > 45 && by / (event.timeStamp - at) > .6
  pull = null
  if(!pulled) return
  dialog.style.translate = ''
  if(type === 'pointerup' && (by > 90 || quick)) dismiss(by)
  else if(!calm.matches) dialog.animate([{translate:`0 ${by}px`}, {translate:'0 0'}], {duration:240, easing:'cubic-bezier(.2,.8,.2,1)'})
})
dialog.addEventListener('click', event => { if(pulled) event.stopPropagation() }, true)
dialog.onclick = event => { if(event.target === dialog && pressedOutside) dismiss() }
// How far the page in front has moved under the clock; the blur there eases in with it.
function fadeTop(){
  app.classList.toggle('past', main.scrollTop > $('.plan').offsetTop - 44)
  const page = profiling ? me : managing ? manage : main
  const off = Math.min(1, page.scrollTop / 28)
  // On Manage and Profile the blur sits behind the title that stays in place, so the one under the clock steps aside.
  $('.status').style.setProperty('--off', page === main ? off : 0)
  if(page !== main) $('.bar', page).style.setProperty('--off', off)
}
main.onscroll = manage.onscroll = me.onscroll = fadeTop
names.forEach((_, m) => { new Image().src = art(m, true) })
const showClock = () => $('#clock').textContent = `${(Math.floor(now / 60) + 11) % 12 + 1}:${String(now % 60).padStart(2, '0')}`
showClock()
if(AHEAD){
  $('.hero').setAttribute('aria-label', 'Tomorrow’s meals')
  $('#today').setAttribute('aria-label', 'Choose one of tomorrow’s meals')
}
render({scroll:true, animate:true})
// From the reminder, the calendar is simply there, with home waiting behind its back button.
if(new URLSearchParams(location.search).get('open') === 'calendar'){
  openManage()
  document.activeElement.blur() // a fresh page starts without a ring around its back button
  for(const motion of document.getAnimations()) if(motion instanceof CSSTransition) motion.finish()
}

const ticking = now >= CUTOFF - 60 && now < CUTOFF && setInterval(() => {
  const left = Math.max(0, secondsLeft())
  document.querySelectorAll('.timer').forEach(timer => timer.textContent = clockFace(left))
  // Each minute, move the rest of the screen on too, unless someone is mid-swipe.
  const minute = CUTOFF - Math.ceil(left / 60)
  if(minute === now || !pausing && !shown().isStill()) return
  now = minute
  today.forEach(meal => {
    if(isGiven(meal)) meal.status = giving[progress(meal.time)]
    else if(['', 'On the way'].includes(meal.status)) meal.status = progress(meal.time)
  })
  showClock()
  render()
  if(!left) clearInterval(ticking)
}, 1000)
