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
// Nutrients are per serving: kcal, then protein, carbs and fat in grams. Stand-ins until the kitchen's own figures.
const dishes = [
  {title:'Poha with curd', nutrients:[330, 10, 52, 9]},
  {title:'Dal tadka with rice', nutrients:[450, 15, 72, 10]},
  {title:'Paneer curry with roti', nutrients:[560, 22, 52, 28]}
]
const nutrients = m => {
  const [kcal, ...grams] = dishes[m].nutrients
  // Non-breaking spaces keep each figure with its label and its dot, so a line only ever breaks after a dot.
  return `<p>${[`${kcal} kcal`, ...['protein', 'carbs', 'fat'].map((name, i) => `${grams[i]}g ${name}`)].map(part => part.replace(' ', '&nbsp;')).join('&nbsp;· ')}</p>`
}
// Skipped and paused meals go to a balance.
const PRICE = 120 // rupees a meal, a stand-in until there are real prices
const count = meals => `${meals} meal${meals === 1 ? '' : 's'}`
const credit = meals => `₹${(meals * PRICE).toLocaleString('en-IN')}`
const inBalance = meal => meal.status === 'Skipped' || meal.status === 'Paused'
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
// Older installs can still launch the bare meal URL. Rough work opts into the original artwork.
const glossyCards = new URLSearchParams(location.search).get('card-art') !== 'original'
// The meal tiffins on the day cards, the calendar, Profile and the balance: realistic photos by default, or the illustrated set.
// The board's design options switch it (data-tiffins on <html>), as does ?tiffins=illustrated.
const illustrated = () => document.documentElement.dataset.tiffins === 'illustrated'
function redrawTiffins(){
  render()
  if(app.classList.contains('profiling')) renderProfile()
  if(app.classList.contains('balancing')) renderBalance()
}
const visualExploration = new URLSearchParams(location.search).get('iteration') === '04'
// The meal balance page now lives in Rough work only (?balance-page). Without it, mentions of the balance are plain text.
const balancePageOn = new URLSearchParams(location.search).has('balance-page')
// The notifications page is parked in Rough work: the bell shows its dot but opens nothing unless ?notifications-page is set.
const inboxPageOn = new URLSearchParams(location.search).has('notifications-page')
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
  const below = {Delivered:`<p class="wait">Today at ${meal.time}</p>`, Donated:at, Pending:`<p class="wait">${AHEAD ? 'Tomorrow' : ['This morning', 'This afternoon', 'Tonight'][current]} at ${meal.time}</p>`, Skipped:'<p class="wait">The meal is in your balance</p>', '':`<p class="wait offerGive">Don’t want it? <button class="link" data-do="donate" aria-label="Donate ${name.toLowerCase()}">Donate${icon('donated')}</button></p>`, 'On the way':`<div class="trip${animate ? ' go' : ''}" style="--done:${done / 100}" role="progressbar" aria-label="Delivery progress" aria-valuenow="${done}" aria-valuetext="On the way, ${done}% of the journey done">
      <span class="road"><i></i></span>${meal.status === 'Sharing' ? `<span class="end">${icon('donated')}</span>` : ''}<span class="rider">${icon(glossyCards ? 'courier-scooter' : 'rider')}</span>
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
  if(closed(offset, index)) return 'Skipping has closed'
  if(index === TODAY + 1) return CUTOFF - now > 60 ? 'Skip before 9 pm tonight'
    : `<strong>Skipping closes in <span class="timer" role="timer">${clockFace(secondsLeft())}</span></strong>`
  if(mightSkip(offset, index)) return badge + reason(index) // the skip sheet gives the deadline
  return 'Skip any meal until 9 pm the day before' // later days are in no hurry; only tomorrow names the deadline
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
      const action = open ? (status ? 'Restore' : 'Skip') : '' // meals are donated from home, not from the day cards
      const picture = illustrated()
        ? `<i class="glossy-tiffin ${name.toLowerCase()}" aria-hidden="true"></i>`
        : `<img src="${art(m, status === 'Delivered')}" alt="" draggable="false">`
      return `<div class="meal ${status.toLowerCase()}">
        <${tag} class="slot"${extra}>${picture}${isGiven(meal) ? '<svg class="gave" aria-hidden="true"><use href="#donated"/></svg>' : ''}<strong>${name}</strong><span>${label}${status ? '' : icon('edit')}</span></${tag}>
        ${action ? `<button class="act" data-do="${action === 'Donate' ? 'donate' : 'skip'}" data-m="${m}" aria-label="${action} ${name.toLowerCase()}, ${short(date)}">${action}${action === 'Donate' ? icon('donated') : ''}</button>` : ''}${status === 'Donated' ? `<button class="info" data-do="where" data-m="${m}" aria-label="See where ${name.toLowerCase()} went">${icon('info')}</button>` : ''}
      </div>`
    }).join('')}</div>`
  return `<article class="day" data-card="${index}" aria-label="${title}"${index === picked.index ? '' : ' inert'}>
    <div class="face"><h2>${title}</h2>${body}</div>
  </article>`
}
/* Moving between days: the strip, the calendar and the cards always show the same day. */
const strip = $('#strip'), manage = $('#manage'), me = $('#me'), balancePage = $('#mealBalance'), inboxPage = $('#inbox')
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
// Each card is a slot: one day, or a whole break, which gets a single card so a swipe passes it in one go.
function carousel(rail, first = 0){
  let width = rail.clientWidth
  let heading = null // the slot a tap is scrolling to, so slots passed on the way aren't picked
  let slots = []
  const slotOf = day => Math.max(0, slots.findIndex(({from, to}) => day >= from && day <= to))
  const {cardLeft, nearest, sizeCards} = cards(rail, first)
  function settle(){
    stopRace()
    heading = null
    rail.scrollTo({left:cardLeft(slotOf(picked.index)), behavior:'instant'})
    sizeCards()
  }
  // Landing on a break picks its first day, unless the chosen day is already inside it.
  function pick(slot){
    const was = slotOf(picked.index)
    if(slot === was) return
    const index = slots[slot].from
    rail.children[was].inert = true
    rail.children[slot].inert = false
    const cells = [strip, ...(managing ? [$('.cal')] : [])]
    cells.forEach(group => {
      $(`[data-index="${picked.index}"]`, group).setAttribute('aria-pressed', false)
      $(`[data-index="${index}"]`, group).setAttribute('aria-pressed', true)
    })
    picked = {...picked, index}
    if(managing) showAway()
    const cell = strip.children[index]
    const left = cell.offsetLeft - strip.scrollLeft
    if(left < 20 || left + cell.offsetWidth > strip.clientWidth - 20)
      strip.scrollTo({left:cell.offsetLeft - (strip.clientWidth - cell.offsetWidth) / 2, behavior:calm.matches ? 'instant' : 'smooth'})
  }
  // Takes a day, as the calendar and the strip give it; the rail moves by slots.
  function goTo(day){
    toSlot(slotOf(Math.max(first, Math.min(slots.length && slots.at(-1).to, day))), day)
  }
  function toSlot(slot, day){
    slot = Math.max(first, Math.min(rail.children.length - 1, slot))
    const near = Math.abs(slot - nearest()) <= 3 && !calm.matches
    heading = near ? slot : null
    pick(slot)
    // A tap on a day inside a break keeps that day chosen; the card is the same either way.
    if(day !== undefined && day !== picked.index && slotOf(day) === slot) choosePaused(day)
    if(!near && !calm.matches) return race(slot)
    stopRace()
    rail.scrollTo({left:cardLeft(slot), behavior:near ? 'smooth' : 'instant'})
  }
  function choosePaused(day){
    const cells = [strip, ...(managing ? [$('.cal')] : [])]
    cells.forEach(group => {
      $(`[data-index="${picked.index}"]`, group)?.setAttribute('aria-pressed', false)
      $(`[data-index="${day}"]`, group)?.setAttribute('aria-pressed', true)
    })
    picked = {...picked, index:day}
    if(managing) showAway()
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
      const {offset} = picked
      slots = []
      monthDays(offset).forEach((_, i) => {
        const away = i >= first && isOff(offset, i) && pauseOver(i), last = slots.at(-1)
        if(away && last?.away === away && last.to === i - 1) last.to = i
        else slots.push({from:i, to:i, away})
      })
      const now = slotOf(picked.index)
      rail.innerHTML = slots.map(({from, to, away}, slot) => from < first ? '<article hidden></article>' : away ? pauseCard({from, to}, slot === now, rail.id === 'days') : dayCard(offset, from)).join('')
      settle()
    },
    isStill:() => Math.abs(rail.scrollLeft - cardLeft(slotOf(picked.index))) <= 2
  }
  rail.addEventListener('scroll', () => {
    if(shown() !== self || rail.clientWidth !== width) return // a resize moved the rail, not the person; the observer below re-centres it
    sizeCards()
    const slot = nearest()
    if(heading === null) pick(slot)
    else if(slot === heading && Math.abs(rail.scrollLeft - cardLeft(slot)) < 2) heading = null
  }, {passive:true})
  rail.addEventListener('pointerdown', () => { if(racing) settle() }) // a touch on the way finishes the trip at once
  for(const type of ['wheel', 'touchstart']) rail.addEventListener(type, () => { if(!racing) heading = null }, {passive:true})
  new ResizeObserver(() => {
    width = rail.clientWidth
    if(width && rail.children.length && shown() === self) settle()
  }).observe(rail)
  dragScroll(rail, (shift, index) => {
    const landed = nearest(), from = slotOf(index)
    toSlot(landed === from && Math.abs(shift) > 40 ? from - Math.sign(shift) : landed)
  }, () => heading = null)
  rail.onclick = event => {
    // Neighbouring cards are inert, so a tap on one lands on the rail itself.
    if(event.target !== rail) return changeMeal(event)
    const slot = slotOf(picked.index), box = rail.children[slot].getBoundingClientRect()
    if(event.clientX < box.left) toSlot(slot - 1)
    if(event.clientX > box.right) toSlot(slot + 1)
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
  if(!balancePage.inert) renderBalance()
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
  dialog.innerHTML = '<button class="grab" aria-label="Close"></button><div class="sheet">' + (food?.gift ? `<div class="serving gift" aria-hidden="true">${food.gift}</div><div class="picker offer">${heading}` : food ? `<div class="serving"><p class="tag">${names[food.m]} <b>${food.day}</b></p>${heading}${food.note ?? nutrients(food.m)}
      <img src="${art(food.m, true)}" alt=""></div>` : `<div class="sheetHead">${heading}</div>`) + body + (food?.gift ? '</div></div>' : '</div>')
  $('.grab', dialog).onclick = () => dismiss()
  if(!dialog.open) dialog.showModal()
  $('#sheetTitle').focus({preventScroll:true}) // announces the sheet without ringing the first button
}
function changeTime(meal, m, {offset, index, top}){
  const isToday = !offset && index === TODAY
  let [min, max] = windows[m].map(hour => hour * 60)
  if(isToday) min = Math.max(min, Math.ceil((now + JOURNEY + 1) / STEP) * STEP) // it still has to be cooked and driven over
  timePicker(m, minutes(meal.time), min, max, isToday ? 'today' : format(dateOf(offset, index), {weekday:'short', day:'numeric', month:'short'}), time => {
    const before = meal.time
    meal.time = clock(time)
    render()
    timeSaved(meal, m, before, {offset, index, top})
  })
}
// The delivery time sheet: a dial and a slider within the meal's window. save gets the minutes chosen, if they changed.
function timePicker(m, start, min, max, day, save, title = dishes[m].title, note){
  let time = start
  const at = value => max > min ? (value - min) / (max - min) : 0
  const hours = Array.from({length:Math.floor(max / 60) - Math.ceil(min / 60) + 1}, (_, i) => (Math.ceil(min / 60) + i) * 60)
  sheet(title, `<div class="picker">
    <div class="dial"><button class="round" data-by="-1" aria-label="${STEP} minutes earlier">${icon('minus')}</button>
      <div><small>Delivery time</small><output></output></div>
      <button class="round" data-by="1" aria-label="${STEP} minutes later">${icon('plus')}</button></div>
    <input type="range" min="${min}" max="${max}" step="${STEP}" aria-label="Delivery time">
    <div class="hours" aria-hidden="true">${hours.map(hour => `<span style="--at:${at(hour)}">${clock(hour).replace(':00', '')}</span>`).join('')}</div>
    <button class="primary"></button></div>`, {m, day, note})
  const range = $('input', dialog), button = $('.primary', dialog)
  function show(value){
    time = Math.max(min, Math.min(max, value))
    range.value = time
    range.style.setProperty('--at', at(time))
    range.setAttribute('aria-valuetext', clock(time))
    $('output', dialog).textContent = clock(time)
    $('[data-by="-1"]', dialog).disabled = time <= min
    $('[data-by="1"]', dialog).disabled = time >= max
    button.textContent = `Deliver at ${clock(time)}`
  }
  show(start)
  range.oninput = () => show(Number(range.value))
  dialog.querySelectorAll('[data-by]').forEach(button => button.onclick = () => show(time + button.dataset.by * STEP))
  button.onclick = () => time === start ? dismiss() : save(time)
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
  const tomorrow = !offset && index === TODAY + 1, day = `${format(date, {weekday:'long'})}, ${short(date)}`
  // For sentences: 'tomorrow, on 15 Nov' reads quicker than a weekday, so tomorrow always gets it.
  return {name:meal.name.toLowerCase(), date, tomorrow, day, on:tomorrow ? `tomorrow, on ${short(date)}` : `on ${day}`}
}
const pack = (m, look = '') => `<span class="pack ${look}"><img src="${art(m, true)}" alt=""><img src="${art(m, false)}" alt=""><b>${icon('ok')}</b></span>`
function backToCard(m){
  dialog.addEventListener('close', () => $(`${managing ? '#chosen' : '#days'} .day:not([inert]) [data-do=skip][data-m="${m}"]`)?.focus({preventScroll:true}), {once:true})
}
// Skipping takes a moment on purpose: the meal, what happens to it, then a slide to confirm.
function skip(meal, m, {offset, index}){
  const {name, date, tomorrow, on} = occasion(meal, offset, index)
  const until = tomorrow ? 'tonight' : `on ${format(dateOf(offset, index - 1), {weekday:'short', day:'numeric', month:'short'})}`
  sheet(tomorrow ? `Skip tomorrow’s ${name}?` : `Skip ${name} on ${short(date)}?`, `<ul class="steps"><li>${icon('wallet')}<div><strong>You’ll get the meal back</strong><p>It goes to your balance, for your next plan.</p></div></li>
      <li>${icon('scheduled')}<div><strong>You can change your mind</strong><p>Bring it back before 9 pm ${until}.</p></div></li></ul>
    <button class="slide" aria-label="Skip ${name}"><span>Slide to skip</span><b aria-hidden="true">Skipping meal</b><i>${icon('right')}</i></button>`, {m, gift:pack(m)})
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
    $('#sheetTitle').insertAdjacentHTML('afterend', `<p>We won’t cook or send it ${on}.</p>`)
    $('.steps', dialog).outerHTML = balancePageOn
      ? `<button class="plusOne" aria-label="+1 meal added to your balance. View meal balance"><span><b>+1 meal</b> added to your balance</span>${icon('right')}</button>`
      : '<p class="plusOne"><span><b>+1 meal</b> added to your balance</span></p>'
    if(balancePageOn) $('.plusOne', dialog).onclick = showBalance
    $('.slide', dialog).outerHTML = '<button class="primary">Done</button><button class="second">Restore</button>'
    $('.primary', dialog).onclick = () => dismiss()
    $('.second', dialog).onclick = () => {
      dismiss()
      meal.kept = true
      meal.status = ''
      render()
    }
    settle(height)
  })
  backToCard(m)
}
// Restoring is good news, so it's one tap: the faded dabba comes back to life once it's confirmed.
function restore(meal, m, {offset, index}, returnFocus){
  const {name, date, tomorrow, on} = occasion(meal, offset, index)
  sheet(tomorrow ? `Restore tomorrow’s ${name}?` : `Restore ${name} on ${short(date)}?`, `<ul class="steps"><li>${icon('scheduled')}<div><strong>Arrives at ${meal.time}</strong><p>${dishes[m].title}, cooked fresh.</p></div></li>
      <li>${icon('wallet')}<div><strong>1 meal comes out of your balance</strong><p>It’s what you got back for ${meal.status === 'Paused' ? 'pausing' : 'skipping'}.</p></div></li></ul>
    <button class="primary">Restore ${name}</button>`, {m, gift:pack(m, 'resting')})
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
    $('#sheetTitle').insertAdjacentHTML('afterend', `<p>It arrives ${on} at ${meal.time}.</p>`)
    $('.steps', dialog).remove()
    $('.primary', dialog).textContent = 'Done'
    $('.primary', dialog).onclick = () => dismiss()
    settle(height)
  }
  if(returnFocus) dialog.addEventListener('close', returnFocus, {once:true})
  else backToCard(m)
}
// Drag the knob across to confirm. A tap only shows which way to go.
function slideToConfirm(track, confirm){
  const knob = $('i', track)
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
      // Reaching the end is enough: it doesn't wait for the release, which can arrive as a cancel or not at all.
      if(by >= room() - 2){
        grip = null
        tapped = -1
        finish()
      }
    }
  }
  // However the drag ends (let go, cancelled by the browser, or lost outside the frame), most of the way counts.
  track.onpointerup = track.onpointercancel = track.onlostpointercapture = () => {
    if(!grip) return
    const {moved} = grip
    grip = null
    track.classList.remove('held')
    if(!moved) return
    tapped = -1 // the click that follows a drag isn't a tap
    if(by > room() * .85) finish()
    else move(0)
  }
  track.onclick = event => {
    if(done) return
    if(tapped === -1) return tapped = 0
    if(!event.detail) return finish() // keyboard or screen reader
    if(!calm.matches) knob.animate([{translate:'0'}, {translate:'34px', offset:.45}, {translate:'0'}], {duration:620, easing:'cubic-bezier(.2,.8,.2,1)'})
  }
}
// The closed dabba waits behind the open one: once the donation is confirmed, the lid goes on, as it does for a skip.
const gift = m => '<svg class="float"><use href="#donated"/></svg>'.repeat(9) + `<span><img src="${art(m, true)}" alt=""><img class="lidded" src="${art(m, false)}" alt=""><svg><use href="#donated"/></svg></span>`
// Giving a meal away should feel good: show the meal, then say thank you in the same sheet.
// It can't be taken back, so like skipping it asks for a slide rather than a tap: a donation is always meant.
function donate(meal, day = 'today'){
  const m = names.indexOf(meal.name), name = meal.name.toLowerCase()
  const when = day === 'today' ? ['this morning', 'this afternoon', 'tonight'][m] : day
  sheet(`Donate your ${name}?`, `<p>Your ${name} will go to someone who needs a meal ${when}.</p>
    <button class="slide" aria-label="Donate ${name}"><span>Slide to donate</span><b aria-hidden="true">Donating meal</b><i>${icon('right')}</i></button>
    <small class="noteInfo">${icon('info')}Donated meals don’t add to your balance.</small>`, {m, gift:gift(m)})
  $('.sheet', dialog).classList.add('giving')
  slideToConfirm($('.slide', dialog), () => {
    const height = $('.sheet', dialog).offsetHeight
    meal.status = 'Pending'
    render()
    $('.sheet', dialog).classList.add('thanked')
    // The same rising hearts, quicker at first: they start at well over their usual pace and ease down to it over a few seconds.
    requestAnimationFrame(() => {
      const loops = [...dialog.querySelectorAll('.float')].flatMap(heart => heart.getAnimations())
      const start = performance.now(), HOLD = 700, RAMP = 2600, FAST = 4.5
      const step = time => {
        const t = Math.min(1, Math.max(0, time - start - HOLD) / RAMP) // a moment at full speed, then easing down
        loops.forEach(loop => loop.playbackRate = 1 + (FAST - 1) * (1 - t) ** 3)
        if(t < 1 && dialog.open) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
    $('#sheetTitle').textContent = 'Thank you, Moksha!'
    $('.offer p', dialog).textContent = `Someone will have a good ${name} ${when} because of you.`
    $('small', dialog).remove()
    $('.slide', dialog).outerHTML = '<button class="primary">Done</button>'
    $('.primary', dialog).onclick = () => dismiss()
    $('.primary', dialog).focus({preventScroll:true})
    settle(height)
  })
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
      if(isOff(offset, i)) return `<button data-index="${i}" aria-label="${format(dateOf(offset, i), {weekday:'long', day:'numeric', month:'long'})}: meals paused">${i + 1}</button>` // the faded band says it all
      const maybe = mightSkip(offset, i)
      // Moving a pause: its days show plain dots again, as they would before pausing.
      const shown = pausing?.edit && i >= pausing.edit.from && i <= pausing.edit.to ? meals.map(meal => meal.status === 'Paused' ? {...meal, status:''} : meal) : meals
      return `<button data-index="${i}" aria-label="${format(dateOf(offset, i), {weekday:'long', day:'numeric', month:'long'})}: ${summary(meals)}${maybe ? `. ${reason(i)}` : ''}">${i + 1}${maybe ? badge : ''}${marks(shown)}</button>`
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
  showAway()
  const hint = !pausing ? '' : pausing.from === pausing.to ? 'Drag to add days' : hints[pausing.step]
  if($('#hint').textContent !== hint) $('#hint').textContent = hint // only when it changes, so it isn't read out on every step of a drag
}
const inBreak = i => i >= pausing.from && i <= pausing.to
// A break is a week unless they say otherwise, cut short where the month ends.
const weekFrom = from => ({from, to:Math.min(from + 6, monthDays(0).length - 1)})
// A paused day: every meal paused (or skipped before), leaving nothing to deliver. The one being edited doesn't count.
const isOff = (offset, i) => {
  const meals = monthDays(offset)[i]
  if(offset || !meals?.some(meal => meal.status === 'Paused') || !meals.every(meal => ['Paused', 'Skipped'].includes(meal.status))) return false
  return !(pausing?.edit && i >= pausing.edit.from && i <= pausing.edit.to)
}
function dayClass(offset, i){
  const base = when({offset, index:i}) < 0 ? 'gone' : !offset && i === TODAY ? 'isToday' : ''
  if(isOff(offset, i) && !(pausing && inBreak(i))) return `off${isOff(offset, i - 1) ? '' : ' offStart'}${isOff(offset, i + 1) ? '' : ' offEnd'}`
  if(!pausing || !inBreak(i)) return base
  return `in${i === pausing.from ? ' from' : ''}${i === pausing.to ? ' to' : ''}`
}
const hints = {open:'', last:'Now pick your last day', done:''}
// The same line on both pause cards, with a way to the balance itself.
const balanceNote = `Paused meals will be adjusted in your ${balancePageOn ? '<button class="link" data-do="balance">meal balance</button>' : 'meal balance'}.`
const pauseArt = glossyCards
  ? '<span class="glossy-pause-art" aria-hidden="true"></span>'
  : '<svg class="case" aria-hidden="true"><use href="#suitcase"/></svg>'
function breakCard(){
  const count = toPause().length, editing = !!pausing.edit
  // Centred, like a sheet: the art on a wash of the meal colour, poking out of the top, and the two choices side by side.
  return `<article class="face break centred"><div class="top">${pauseArt}</div><div class="panel">
    <p class="lead">${count || editing ? 'Pausing meals for' : 'Meals paused for'}</p><h2>${span(pausing)}</h2>
    ${count || editing ? `<p>${balanceNote}</p>` : ''}
    <div class="actions"><button class="tinted" data-do="cancelBreak">Cancel</button><button class="primary" data-do="break"${count || editing ? '' : ' disabled'}>${editing ? 'Save changes' : count ? `${icon('pausing')}Pause ${count} meal${count === 1 ? '' : 's'}` : 'Nothing to pause'}</button></div>
  </div></article>`
}
// Meals already skipped stay skipped. When changing a pause, its own paused meals count as free again.
const toPause = () => monthDays(0).slice(pausing.from, pausing.to + 1).flat().filter(meal => !meal.status || pausing.edit && meal.status === 'Paused')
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
  const {from, step, edit} = pausing // edit: the pause being moved, if any, which new dates mustn't forget
  pausing = {...(step === 'last' && index >= from ? {from, to:index, step:'done'} : {...weekFrom(index), step:'last'}), edit}
  paintDays()
  showBreak()
}
// Brings part of Manage into view by scrolling Manage alone. scrollIntoView would also scroll the app sideways
// while Manage is still sliding in, and leave the screen blank.
function reveal(el){
  const box = el.getBoundingClientRect(), view = manage.getBoundingClientRect()
  const by = box.bottom > view.bottom ? Math.min(box.bottom - view.bottom, box.top - view.top) : box.top < view.top ? box.top - view.top : 0
  if(by) manage.scrollBy({top:by, behavior:calm.matches ? 'instant' : 'smooth'})
}
const showBreak = () => reveal($('#break'))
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
  pausing = {from:Math.min(anchor, index), to:Math.max(anchor, index), step:'done', edit:pausing?.edit}
  paintDays()
  if(starting) fadeClosedDays()
})
for(const type of ['pointerup', 'pointercancel']) $('.cal').addEventListener(type, event => {
  if(event.pointerId !== sweep?.id) return
  sweep = null
  if(swept) showBreak()
})
function confirmBreak(){
  const {from, to, edit} = pausing, meals = toPause()
  // Moving a pause: days it no longer covers get their meals back.
  const freed = edit ? pausedIn(edit).filter(meal => !meals.includes(meal)) : []
  pauses.push({from, to})
  pausing = null
  picked = {offset:0, index:from}
  meals.forEach(meal => meal.status = 'Paused')
  freed.forEach(meal => meal.status = '')
  render() // the pause card says what happened, so no message
  play($('#chosen .breakSlot:not([inert]) .break'), 'drop')
  $('#pause').focus({preventScroll:true})
}
// Any day of a break chooses the break's one card in the row, and outlines the whole band in the calendar.
const pickedBreak = () => !pausing && !picked.offset && isOff(0, picked.index) ? pauseOver(picked.index) : null
function showAway(){
  const away = pickedBreak()
  dayButtons().forEach((day, i) => day.classList.toggle('offPicked', !!away && i >= away.from && i <= away.to && isOff(0, i)))
  const html = pausing ? breakCard() : ''
  if($('#break').dataset.html !== html) $('#break').innerHTML = $('#break').dataset.html = html
}
// The card for a break, in the row of day cards. from and to are the days it covers there.
// On home the card only leads to the calendar; in Manage it holds the choices.
function pauseCard(away, live, home){
  const open = `<article class="day breakSlot" data-card="${away.from}" aria-label="Meals paused, ${span(away)}"${live ? '' : ' inert'}>`
  // Home: a plain card that sits like the day cards beside it, and only leads to the calendar.
  if(home) return `${open}${pauseHome(away)}</article>`
  return `${open}<div class="face break centred"><div class="top">${pauseArt}</div><div class="panel">
    <p class="lead">Meals paused for</p><h2>${span(away)}</h2>
    <p>${balanceNote}</p>
    <div class="actions"><button class="tinted" data-do="resume">Resume meals</button><button class="primary" data-do="editBreak">Edit dates</button></div>
  </div></div></article>`
}
// Home's paused card: the calendar's pause card, pared down: smaller art on plain white, the dates as the title, and a
// Skip-style button to change them.
function pauseHome(away){
  return `<div class="face break centred homeBreak"><div class="top">${pauseArt}</div><div class="panel">
    <p class="lead">Meals paused for</p><h2>${away.from === away.to ? short(dateOf(0, away.from)) : `${short(dateOf(0, away.from))} – ${short(dateOf(0, away.to))}`}</h2>
    <div class="homeAct"><button class="act" data-do="editBreak">Edit dates</button></div>
  </div></div>`
}
function editPause(away){
  if(!managing) openManage()
  pausing = {from:Math.max(away.from, TODAY + 1), to:away.to, step:'done', edit:away}
  toast.className = ''
  render()
  fadeClosedDays()
  play($('#break .break'), 'rise')
  showBreak()
}
// Replays an entrance on a pause card: its pieces slide up into place (rise) or down into place (drop).
function play(card, how){
  if(!card) return
  card.classList.remove('rise', 'drop')
  void card.offsetWidth
  card.classList.add(how)
}
// Only days that can still change come back; a day past the cutoff stays paused.
function resume(away){
  const meals = monthDays(0).slice(away.from, away.to + 1).flatMap((day, i) => canPause(away.from + i) ? day : []).filter(meal => meal.status === 'Paused')
  meals.forEach(meal => meal.status = '')
  render()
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
  reveal($('#chosen'))
}

/* Profile: who you are and how the plan is going. */
function renderProfile(){
  const meals = monthDays(0).flat(), count = (...states) => meals.filter(meal => states.includes(meal.status)).length
  const used = count('Delivered', 'Donated', 'Pending', 'Sharing'), back = meals.filter(inBalance).length
  $('#planEnd').textContent = planEnd
  // The month at a glance: meals left out of the month's total leads, delivered and skipped under it, and one bar of the whole month
  // (delivered, then skipped, on a light track still to come), so the split reads without any numbers.
  const left = meals.length - used - back, paused = count('Paused')
  const missed = paused === back && back ? 'paused' : paused ? 'skipped or paused' : 'skipped'
  const part = n => `${n / meals.length * 100}%`
  $('#plan').innerHTML = `<div class="face planCard"><h2>${left} of ${meals.length} meals left</h2><p><span><i class="ringDone"></i>${used} delivered</span><span><i class="ringMissed"></i>${back} ${missed}</span></p>
      <div class="split" role="img" aria-label="${used} delivered, ${back} ${missed}, ${left} to come, out of ${meals.length}"><i class="ringDone" style="width:${part(used)}"></i><i class="ringMissed" style="width:${part(back)}"></i></div></div>
    <button data-do="balance" class="face given purse"><span><strong>${back ? `${back} meal${back === 1 ? '' : 's'}` : 'No meals'} in your balance${icon('right')}</strong><small>${back ? `Worth ${credit(back)}` : 'Meals you skip in time land here'}</small></span>${icon('wallet')}</button>
    <div class="face"><h2>Meal delivery preferences</h2>
      <ul class="meal-times">${names.map((name, m) => `<li>
        ${illustrated() ? `<i class="glossy-tiffin ${name.toLowerCase()}" aria-hidden="true"></i>` : `<img src="${art(m, false)}" alt="" draggable="false">`}
        <strong>${name}</strong>
        <button data-pref="time" data-m="${m}" aria-label="Edit ${name.toLowerCase()} time, currently ${usual[m]}">${usual[m]}${icon('edit')}</button>
      </li>`).join('')}</ul></div>
    ${remindersCard()}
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
/* Meal balance: this month's credits and the meals still eligible to restore. */
const canRestoreCredit = index => index > TODAY && !closed(0, index)
// The balance page leads with meals, not money: how many you saved this month, then what happens to them when the plan ends.
// Assumption for now: every meal is worth the same, so meals carry over one for one or come back as credit at one price.
// What happens to this month's skipped meals is the subscriber's call: nothing is picked until they choose (null, 'carry' or 'refund').
let ending = null
// The plain balance page, the one Profile opens: the money, the meals it's worth, and where each part came from. Skipped meals
// are listed by day; a pause is one row for the whole break. Newest first. The fuller page above stays behind ?balance-page.
function renderPlainBalance(){
  const all = monthDays(0).flatMap((day, index) => day.map((meal, m) => ({meal, m, index}))).filter(({meal}) => inBalance(meal))
  const n = all.length
  const total = n ? `<h3 class="balanceAmount money">${credit(n)} <span>for ${count(n)}</span></h3><p class="balanceWays">Withdraw it when this plan ends, or have it adjusted in your next plan’s price.</p>`
    : `<h3 class="balanceAmount money">₹0</h3><p>Meals you skip or pause in time are added here.</p>`
  if($('#balanceTotal').innerHTML !== total) $('#balanceTotal').innerHTML = total
  $('.balanceSummary').classList.add('plain')
  const date = index => format(dateOf(0, index), {weekday:'short', day:'numeric', month:'short'})
  const breaks = pauses.map(one => ({one, meals:pausedIn(one)})).filter(({meals}) => meals.length)
  const inBreak = index => breaks.some(({one}) => index >= one.from && index <= one.to)
  const tiffin = (m, name, kind) => `<span class="creditArt">${illustrated() ? `<i class="glossy-tiffin ${name.toLowerCase()}"></i>` : `<img src="${art(m, false)}" alt="">`}<b class="${kind}">${icon(kind)}</b></span>`
  const rows = [
    ...all.filter(({meal, index}) => meal.status === 'Skipped' || !inBreak(index)).map(({meal, m, index}) => ({at:index + m / 10, art:tiffin(m, meal.name, 'skipped'), title:`${meal.name}, ${date(index)}`, text:meal.status === 'Paused' ? 'Paused' : 'Skipped', n:1})),
    ...breaks.map(({one, meals}) => ({at:one.from, art:tiffin(1, 'Lunch', 'paused'), title:`Paused, ${span(one)}`, text:count(meals.length), n:meals.length}))
  ].sort((a, b) => b.at - a.at)
  const details = !rows.length ? '' : `<div class="face creditCard"><h2>Adjusted meals</h2>
    <ul class="balanceRows creditRows">${rows.map(row => `<li aria-label="${row.title}, ${row.text}, ${credit(row.n)}">${row.art}<div><strong>${row.title}</strong><small>${row.text}</small></div><b>+${credit(row.n)}</b></li>`).join('')}</ul></div>`
  const body = $('#balanceDetails')
  if(body.dataset.html !== details) body.innerHTML = body.dataset.html = details
}
function renderBalance(){
  if(!balancePageOn) return renderPlainBalance()
  const entries = monthDays(0).flatMap((day, index) => day.map((meal, m) => ({meal, m, index, available:canRestoreCredit(index)})))
    .filter(({meal}) => inBalance(meal))
  const n = entries.length, skipped = entries.filter(({meal}) => meal.status === 'Skipped').length, paused = n - skipped
  const how = skipped && paused ? 'skipped or paused' : paused ? 'paused' : 'skipped'
  const total = n ? `<h3 class="balanceAmount">${count(n)} ${how} this month</h3>`
    : `<h3 class="balanceAmount">No meals skipped yet</h3><p>Meals you skip or pause will show here.</p>`
  if($('#balanceTotal').innerHTML !== total) $('#balanceTotal').innerHTML = total
  const upcoming = entries.filter(({available}) => available).sort((a, b) => a.index - b.index)
  const past = entries.filter(({available}) => !available)
  const days = Object.values(Object.groupBy(past, ({index}) => index)).sort((a, b) => b[0].index - a[0].index)
  const date = index => format(dateOf(0, index), {weekday:'short', day:'numeric', month:'short'})
  const details = !n ? '' : `<div class="face">
    <button class="ending" data-do="ending">
      <span><strong>What happens to these ${count(n)}?</strong>${ending ? `<small>${{carry:'Keeping them as meals next month', refund:`Getting ${credit(n)} back`}[ending]}</small>` : ''}</span>${icon('right')}</button>
  </div>
  ${upcoming.length ? `<div class="face"><h2>Still coming up</h2><p class="hint">You can have these back until 9 pm the night before.</p>
    <ul class="balanceRows">${upcoming.map(({meal, m, index}) => `<li><img src="${art(m, false)}" alt=""><div><strong>${meal.name}</strong><small>${date(index)}</small></div>
      <button class="act" data-credit-day="${index}" data-m="${m}" aria-label="Restore ${meal.name.toLowerCase()} on ${date(index)}">Restore</button></li>`).join('')}</ul></div>` : ''}
  ${days.length ? `<details class="face history"><summary><h2>Earlier this month</h2><span>${count(past.length)}</span>${icon('down')}</summary>
    <ul class="balanceRows">${days.map(day => `<li><div><strong>${date(day[0].index)}</strong><small>${day.map(({meal}) => meal.name).join(', ')} · ${day[0].meal.status.toLowerCase()}</small></div></li>`).join('')}</ul></details>` : ''}`
  const body = $('#balanceDetails')
  if(body.dataset.html !== details){
    const open = $('.history', body)?.open
    body.innerHTML = body.dataset.html = details
    if(open) $('.history', body).open = true
  }
}
// Choosing what happens to the balance: a sheet with the two ends side by side, and a Save to commit the choice.
function planEnding(trigger){
  const meals = monthDays(0).flat().filter(inBalance), n = meals.length
  const how = meals.every(meal => meal.status === 'Skipped') ? 'skipped' : meals.every(meal => meal.status === 'Paused') ? 'paused' : 'skipped and paused'
  let pick = ending
  sheet(`What happens to your ${count(n)} ${how} this month?`, `<div class="kinds" data-set="end">
      <button data-v="carry">${icon('calendar')}<strong>Keep as meals</strong><small>Added to your next month’s plan</small></button>
      <button data-v="refund">${icon('wallet')}<strong>Get ${credit(n)} back</strong><small>${credit(1)} a meal, refunded to how you paid</small></button></div>
    <button class="primary">Save</button>`)
  const save = $('.primary', dialog)
  const paint = () => {
    dialog.querySelectorAll('[data-set=end] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick))
    save.disabled = !pick || pick === ending
  }
  paint()
  $('[data-set=end]', dialog).onclick = event => { const b = event.target.closest('button'); if(b){ pick = b.dataset.v; paint() } }
  save.onclick = () => {
    ending = pick
    dismiss()
    renderBalance()
    notify(ending === 'refund' ? `You’ll get ${credit(n)} back on ${planEnd}` : `${count(n)} will be added to next month’s plan`)
    trigger?.isConnected && trigger.focus({preventScroll:true})
  }
}
/* Notifications, from the bell on home. Two kinds that shouldn't be mistaken for each other:
   messages DabbaDay sends (news and changes, from a sender, unread until seen, with at most one action), and the reminders
   the subscriber set (a schedule of their own: the time leads, no sender, nothing to mark as read). Only messages light the bell. */
const messages = [
  {tone:'alert', label:'Affects tomorrow', title:'Tomorrow’s dinner has changed', text:'Our paneer didn’t pass the morning quality check, so dinner is dal makhani instead.', when:'11:40 am', action:['See tomorrow', 'tomorrow'], read:false},
  {tone:'news', label:'DabbaDay', title:'Kitchen closed on Thu 26 Nov', text:'We’re taking a staff day. Those meals go straight to your balance, nothing to do.', when:'Yesterday', read:false},
  {tone:'news', label:'DabbaDay', title:'Your plan renews on 30 Nov', text:'Choose what happens to the meals in your balance.', when:'Mon', action:balancePageOn && ['See balance', 'balance'], read:true},
  {tone:'news', label:'DabbaDay', title:'New on the menu: millet khichdi', text:'Light and filling, on Wednesday lunches from next week.', when:'12 Nov', read:true}
]
const paintBell = () => $('#alerts').classList.toggle('read', messages.every(msg => msg.read))
// When a reminder goes off next, within the coming week.
function nextFire(r){
  for(let k = 0; k < 8; k++){
    const index = TODAY + k, day = (dateOf(0, index).getDay() + 6) % 7
    if(k === 0 && r.time <= now) continue
    const due = r.repeat === 'daily' || (r.repeat === 'weekdays' && day < 5) || (r.repeat === 'weekends' && day > 4) || (r.repeat === 'custom' && r.days.includes(day)) || (r.repeat === 'once' && r.date === index)
    if(due) return {at:k * 1440 + r.time, day:k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : format(dateOf(0, index), {weekday:'long'})}
  }
}
function renderInbox(){
  const fresh = messages.filter(msg => !msg.read).length
  const coming = reminders.filter(r => r.on).map(r => ({r, next:nextFire(r)})).filter(({next}) => next).sort((a, b) => a.next.at - b.next.at)
  $('#inboxBody').innerHTML = `<section class="inboxGroup">
    <div class="groupHead"><h3>From DabbaDay</h3>${fresh ? `<span class="fresh">${fresh} new</span>` : ''}</div>
    <ul class="msgs">${messages.map(msg => `<li class="msg ${msg.tone}${msg.read ? '' : ' unread'}">
      <img class="from" src="assets/icon-192.png" alt="">
      <div><p class="meta"><strong>${msg.label}</strong><time>${msg.when}</time></p><h4>${msg.title}</h4><p>${msg.text}</p>
      ${msg.action ? `<button class="act" data-msg="${msg.action[1]}">${msg.action[0]}</button>` : ''}</div></li>`).join('')}</ul>
  </section>
  <section class="inboxGroup">
    <div class="groupHead"><h3>Your reminders</h3><button class="manageLink" data-msg="reminders">Manage</button></div>
    ${coming.length ? `<ul class="agenda">${coming.map(({r, next}) => {
      const [time, half] = clock(r.time).split(' ')
      return `<li><time><b>${time}</b>${half}</time><i>${icon(r.kind === 'alarm' ? 'alarm' : 'bell')}</i>
        <div><strong>${reminderTitle(r)}</strong><small>${next.day} · ${whenText(r)}${r.kind === 'alarm' ? ' · Alarm' : ''}</small></div></li>`
    }).join('')}</ul>` : '<p class="agendaNone">No reminders are on. You can set one in Profile.</p>'}
  </section>`
}
function openInbox(){
  if(dialog.open) return
  toast.className = ''
  renderInbox()
  inboxPage.scrollTop = 0
  inboxPage.inert = false
  main.inert = true
  app.classList.add('inboxing')
  fadeTop()
  $('#inboxBack').focus({preventScroll:true})
}
// Leaving marks the messages as seen, so the bell's dot only comes back for something new.
function closeInbox(onward){
  messages.forEach(msg => msg.read = true)
  paintBell()
  inboxPage.inert = true
  app.classList.remove('inboxing')
  main.inert = false
  fadeTop()
  if(!onward) $('#alerts').focus({preventScroll:true})
}
let balanceTrigger
function showBalance(){
  if(dialog.open){
    dialog.addEventListener('close', showBalance, {once:true})
    return dismiss()
  }
  balanceTrigger = document.activeElement
  toast.className = ''
  renderBalance()
  balancePage.scrollTop = 0
  balancePage.inert = false
  main.inert = manage.inert = me.inert = true
  app.classList.add('balancing')
  fadeTop()
  $('#balanceBack').focus({preventScroll:true})
}
function closeBalance(){
  balancePage.inert = true
  app.classList.remove('balancing')
  ;(profiling ? me : managing ? manage : main).inert = false
  fadeTop()
  const fallback = $(profiling ? '.purse' : managing ? '#back' : '#hello')
  const trigger = balanceTrigger?.closest('main, #me, #manage') && balanceTrigger.isConnected ? balanceTrigger : fallback
  trigger.focus({preventScroll:true})
}

/* Suggestions at the end of home. */
const tips = $('#tips'), nudges = cards(tips)
const SHARED = donatedOn.length // meals donated before today; 0 shows the first-time message instead
const shared = () => SHARED + today.filter(meal => meal.status === 'Donated').length
const trio = `<span class="three">${[0, 2, 1].map(m => `<img src="${art(m, false)}" alt="" draggable="false">`).join('')}<svg><use href="#donated"/></svg></span>`
const holidayArt = '<img src="assets/holiday-banner-suitcase.png" alt="" draggable="false">'
const donationArt = '<img class="giveArt" src="assets/donation-banner-tiffins.png" alt="" draggable="false">'
// What donating does and what it costs, in that order.
function aboutDonating(){
  const steps = [
    ['scheduled', 'Too late to skip?', 'Tap Donate under today’s meal, any time before it leaves the kitchen.'],
    ['rider', 'It goes to someone else', 'We deliver it to a person who needs it, instead of to you.'],
    ['wallet', 'It isn’t credited', 'Donated meals don’t add to your balance, so skip early when you can.']
  ]
  sheet('Donating meals', `<div class="impact">${glossyCards ? donationArt : trio}${shared() ? `<strong>${shared()} meal${shared() === 1 ? '' : 's'} donated so far</strong><p>Each one reached someone who needed it.</p>` : ''}</div>
    <ul class="steps">${steps.map(([name, title, text]) => `<li>${icon(name)}<div><strong>${title}</strong><p>${text}</p></div></li>`).join('')}</ul>
    <button class="primary">Got it</button>`)
  $('#sheetTitle').classList.add('srOnly') // the picture and count say it; the title stays for screen readers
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
    {kind:'away', title:away ? 'Enjoy your break' : 'Going on a holiday?', text:away ? `Your meals are paused ${span(away)}.` : 'Pause your meals and pick up when you’re back.', action:away ? 'See dates' : 'Choose dates', art:glossyCards ? holidayArt : '<svg><use href="#suitcase"/></svg>'},
    {kind:'give', title:shared() ? (glossyCards ? `You have donated ${count(shared())} this month` : `You’ve donated ${count(shared())}`) : 'Can’t eat a meal? Donate it',
      text:given.length ? `Today’s ${given.join(' and ')} will make it ${shared() + given.length}. Thank you.` : shared() ? (glossyCards ? 'Delivered with care' : 'Each one reached someone who needed it.') : 'It reaches someone who needs it.',
      action:'Learn more', art:glossyCards ? donationArt : trio}
  ]
  if(visualExploration) list.push({
    kind:'awareness',
    title:'Let a meal go further',
    text:'1 in 9 delivered meals goes uneaten. If plans change, you can share yours.',
    action:'How to donate',
    art:'<img src="assets/donation-awareness.png?v=2" alt="" draggable="false">'
  })
  const html = list.map(({kind, title, text, action, art}) => `<article class="nudge"><div class="tip ${kind}${glossyCards ? ' glossy-tip' : ''}"><h3>${title}</h3><p>${text}</p><button data-tip="${kind}">${action}</button>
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
    if(away){
      choose(0, away.from)
    }
    else startPause()
  }
  if(kind === 'give' || kind === 'awareness') aboutDonating()
}
// The banners move on by themselves, one every few seconds, back to the first after the last. They hold still while
// someone is touching, hovering over or focused in them, for a while after, whenever home isn't what's in front,
// and not at all for people who'd rather the screen didn't move.
const TIP_EVERY = 4500, TIP_REST = 8000
let tipsQuiet = 0, tipsSeen = false, tipsHeld = false
const restTips = () => tipsQuiet = performance.now() + TIP_REST
new IntersectionObserver(([entry]) => tipsSeen = entry.isIntersecting, {threshold:.6}).observe(tips)
tips.addEventListener('pointerdown', () => { tipsHeld = true; restTips() })
addEventListener('pointerup', () => { if(tipsHeld){ tipsHeld = false; restTips() } })
tips.addEventListener('pointerenter', event => { if(event.pointerType === 'mouse') tipsHeld = true })
tips.addEventListener('pointerleave', event => { if(event.pointerType === 'mouse'){ tipsHeld = false; restTips() } })
tips.addEventListener('focusin', restTips)
tips.addEventListener('wheel', restTips, {passive:true})
setInterval(() => {
  const away = dialog.open || main.inert || document.hidden || tips.contains(document.activeElement)
  if(calm.matches || !tipsSeen || tipsHeld || away || performance.now() < tipsQuiet || tips.children.length < 2) return
  const next = nudges.nearest() + 1
  nudgeTo(next < tips.children.length ? next : 0)
}, TIP_EVERY)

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
  if(button.dataset.do === 'balance') return showBalance()
  if(button.dataset.do === 'cancelBreak') return endPause() // leaves the dates as they were, a pause being edited included
  if(button.dataset.do === 'managePause'){ // from home: the calendar, open on this pause
    const away = pauseOver(picked.index)
    openManage()
    return choose(0, away.from)
  }
  if(button.dataset.do === 'resume') return resume(pauseOver(picked.index))
  if(button.dataset.do === 'editBreak') return editPause(pauseOver(picked.index))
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
$('#balanceBack').onclick = closeBalance
$('#balanceDetails').onclick = event => {
  if(event.target.closest('[data-do=ending]')) return planEnding(event.target.closest('[data-do=ending]'))
  const button = event.target.closest('[data-credit-day]')
  if(!button) return
  const index = Number(button.dataset.creditDay), m = Number(button.dataset.m)
  const meal = monthDays(0)[index][m]
  if(!canRestoreCredit(index) || !inBalance(meal)) return
  restore(meal, m, {offset:0, index}, () => (button.isConnected ? button : $('#balanceBack')).focus({preventScroll:true}))
}
$('#plan').onclick = event => {
  if(event.target.closest('[data-do=balance]')) return showBalance()
  if(event.target.closest('[data-do=about]')) return aboutDonating()
  const rem = event.target.closest('[data-rem]')
  if(rem){
    const r = reminders[0], mode = rem.dataset.rem
    if(mode === 'toggle') r.on = !r.on
    else if(mode === remMode(r)) return
    else r.kind = mode
    renderProfile()
    $(`#plan [data-rem="${mode}"]`)?.focus({preventScroll:true})
    return
  }
  const pref = event.target.closest('[data-pref]')
  if(!pref) return
  const m = Number(pref.dataset.m)
  timePicker(m, minutes(usual[m]), ...windows[m].map(hour => hour * 60), 'every day', time => setUsual(m, clock(time)), `Usual ${names[m].toLowerCase()} time`, '')
}
/* Meal preferences, from Profile. They change every day that can still change: from tomorrow, or the day after once skipping has closed. */
const firstOpen = () => closed(0, TODAY + 1) ? TODAY + 2 : TODAY + 1
const openMeals = m => monthDays(0).slice(firstOpen()).map(meals => meals[m]).filter(Boolean)
function setUsual(m, time){
  const before = usual[m], changed = openMeals(m).filter(meal => meal.time === before)
  usual[m] = time
  changed.forEach(meal => meal.time = time)
  dismiss()
  render()
  renderProfile()
  notify(`${names[m]} arrives at ${time} from ${short(dateOf(0, firstOpen()))}`, () => { usual[m] = before; changed.forEach(meal => meal.time = before); renderProfile() })
}
/* Reminders, from Profile: one nudge before the 9 pm skip window closes, a notification unless upgraded to an alarm. */
const purposes = {plan:'Plan tomorrow’s meals', eat:'Have your meal', own:''}
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const repeats = {daily:'Every day', weekdays:'Weekdays', weekends:'Weekends', custom:'Pick days', once:'Once'}
let reminders = [
  {id:1, what:'plan', text:'', kind:'note', snooze:10, time:minutes('8:30 pm'), repeat:'daily', days:[], date:TODAY + 1, on:true}
]
const reminderTitle = r => r.what === 'own' ? r.text || 'Reminder' : purposes[r.what]
function whenText(r){
  if(r.repeat === 'once') return `Once, ${format(dateOf(0, r.date), {weekday:'short', day:'numeric', month:'short'})}`
  if(r.repeat === 'custom') return r.days.length ? r.days.slice().sort().map(d => weekdays[d]).join(', ') : 'No days picked'
  return repeats[r.repeat]
}
// Reminders exist for one thing: not missing the 9 pm skip window. A switch turns it on or off; when on, it comes one of
// two ways, each with a small picture of what lands on the phone: a notification (the default) or an alarm that rings until snoozed.
const remModes = [
  {mode:'note', label:'Notification', note:'Notify 30 minutes before skipping closes, at TIME every day.'},
  {mode:'alarm', label:'Alarm', note:'An alarm rings 30 minutes before skipping closes, at TIME every day.'}
]
const remMode = r => r.kind === 'alarm' ? 'alarm' : 'note'
function remPreview(mode, time){
  const clockText = time.replace(/ (am|pm)/, '')
  if(mode === 'note') return `<span class="mini note"><b>${clockText}</b><span class="banner"><i></i><span><em>Skipping closes at 9 pm</em><u></u></span></span></span>`
  return `<span class="mini alarm"><b>${clockText}</b><span class="ring">${icon('alarm')}</span><span class="pills"><i>Snooze</i><i>Stop</i></span></span>`
}
function remindersCard(){
  const r = reminders[0], now = remMode(r), time = clock(r.time)
  return `<div class="face prefs reminders${r.on ? '' : ' stopped'}"><div class="remHead"><div><h2 id="remHeading">‘Meal skip’ reminder</h2>
      <p class="remNote" id="remNote">${r.on ? remModes.find(m => m.mode === now).note.replace('at TIME every day', `<span class="keep">at ${time} every day</span>`) : 'You won’t get a reminder before skipping closes.'}</p></div>
      <button class="switch" role="switch" aria-checked="${r.on}" data-rem="toggle" aria-labelledby="remHeading" aria-describedby="remNote"></button></div>
    <div class="remModes" role="radiogroup" aria-label="How to remind you"${r.on ? '' : ' aria-disabled="true"'}>${remModes.map(({mode, label}) => `
      <button class="remMode" role="radio" aria-checked="${now === mode}" data-rem="${mode}"${r.on ? '' : ' disabled'}>${remPreview(mode, time)}<span class="remLabel">${label}${now === mode ? icon('ok') : ''}</span></button>`).join('')}</div></div>`
}
$('#pause').onclick = startPause
$('#break').onclick = changeMeal
$('.cal').onclick = event => {
  if(swept && event.detail) return // the click that ends a drag
  const button = event.target.closest('[data-index]')
  if(button && pausing) tapBreak(Number(button.dataset.index))
  else if(button){
    choose(picked.offset, Number(button.dataset.index))
  }
}
manage.querySelectorAll('[data-step]').forEach(button => button.onclick = () => {
  const offset = picked.offset + Number(button.dataset.step)
  choose(offset, offset ? 0 : TODAY + 1)
})
addEventListener('keydown', event => {
  if(event.key !== 'Escape' || !(managing || profiling || !balancePage.inert || !inboxPage.inert) || dialog.open) return
  event.stopImmediatePropagation() // go back one page, not out of full screen
  if(!inboxPage.inert) closeInbox()
  else if(!balancePage.inert) closeBalance()
  else if(profiling) closeProfile()
  else closeManage()
}, true)
if(inboxPageOn) $('#alerts').onclick = openInbox
$('#inboxBack').onclick = () => closeInbox()
inboxPage.onclick = event => {
  const go = event.target.closest('[data-msg]')?.dataset.msg
  if(!go) return
  closeInbox(true)
  if(go === 'tomorrow'){ openManage(); choose(0, TODAY + 1) }
  else if(go === 'balance') showBalance()
  else if(go === 'reminders'){
    openProfile()
    setTimeout(() => { const card = $('#plan .reminders'); if(card) me.scrollTo({top:card.offsetTop - 70, behavior:calm.matches ? 'instant' : 'smooth'}) }, 450)
  }
}
paintBell()
$('#account').onclick = openProfile
$('#toHome').onclick = () => {
  picked = {offset:0, index:TODAY + 1}
  render({scroll:true})
  main.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'})
}
// Pulling down at the top of home, like a refresh, brings tomorrow's card back. Nothing on screen says so, on purpose.
function refresh(){
  if(picked.offset || picked.index !== TODAY + 1) $('#toHome').onclick()
}
let tug = null
const tugFrom = ({clientX:x, clientY:y}) => tug = main.scrollTop <= 0 ? {x, y} : null
const tugTo = ({clientX:x, clientY:y}) => {
  if(tug && y - tug.y > 70 && y - tug.y > 2 * Math.abs(x - tug.x)) refresh()
  tug = null
}
main.addEventListener('touchstart', event => tugFrom(event.touches[0]), {passive:true})
main.addEventListener('touchend', event => tugTo(event.changedTouches[0]), {passive:true})
main.addEventListener('pointerdown', event => { if(event.pointerType === 'mouse' && !event.button) tugFrom(event) })
addEventListener('pointerup', event => { if(event.pointerType === 'mouse') tugTo(event) })
// A trackpad or wheel: only a scroll that started at the top counts, so scrolling back up the page doesn't.
let wheeled = 0, wheelAt = 0
main.addEventListener('wheel', event => {
  if(event.timeStamp - wheelAt > 250) wheeled = main.scrollTop <= 0 ? 0 : NaN
  wheelAt = event.timeStamp
  if(Math.abs(event.deltaY) < Math.abs(event.deltaX)) return
  wheeled -= event.deltaY
  if(wheeled > 150){ wheeled = NaN; refresh() }
}, {passive:true})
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
  const page = !inboxPage.inert ? inboxPage : !balancePage.inert ? balancePage : profiling ? me : managing ? manage : main
  const off = Math.min(1, page.scrollTop / 28)
  // On Manage and Profile the blur sits behind the title that stays in place, so the one under the clock steps aside.
  $('.status').style.setProperty('--off', page === main ? off : 0)
  if(page !== main) $('.bar', page).style.setProperty('--off', off)
}
main.onscroll = manage.onscroll = me.onscroll = balancePage.onscroll = inboxPage.onscroll = fadeTop
names.forEach((_, m) => { new Image().src = art(m, true) })
const showClock = () => $('#clock').textContent = `${(Math.floor(now / 60) + 11) % 12 + 1}:${String(now % 60).padStart(2, '0')}`
showClock()
if(AHEAD){
  $('.hero').setAttribute('aria-label', 'Tomorrow’s meals')
  $('#today').setAttribute('aria-label', 'Choose one of tomorrow’s meals')
}
render({scroll:true, animate:true})
// From the reminder, the calendar is simply there, with home waiting behind its back button.
const startPage = new URLSearchParams(location.search).get('open')
if(startPage === 'calendar' || startPage === 'balance' || startPage === 'inbox' && inboxPageOn){
  if(startPage === 'balance') showBalance()
  else if(startPage === 'inbox') openInbox()
  else openManage()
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

// The exploration shows its splash on the board and plays it when the preview opens. Any frame can ask for a splash layout too (?splash=stacked).
if(visualExploration || new URLSearchParams(location.search).has('splash')){
  if(visualExploration) $('.dish').classList.add('has-motif')
  const splash = $('#splash-view').content.firstElementChild.cloneNode(true)
  const holdSplash = new URLSearchParams(location.search).get('splash') === 'arched'
  let splashTimer
  app.after(splash)

  function showSplash(){
    clearTimeout(splashTimer)
    splash.classList.remove('playing', 'leaving')
    splash.hidden = false
    app.inert = true
  }

  function dismissSplash(){
    if(splash.hidden || splash.classList.contains('leaving')) return
    clearTimeout(splashTimer)
    splash.classList.add('leaving')
    if(!calm.matches) settleHome()
    splashTimer = setTimeout(() => {
      const restoreFocus = document.activeElement === splash
      splash.hidden = true
      app.inert = false
      if(restoreFocus) $('#hello').focus({preventScroll:true})
    }, calm.matches ? 0 : 880) // the lockup shrinks, then the circle opens: 0.26s + 0.6s
  }

  // As the circle opens, home's blocks settle towards the middle: those above it slide down into place, those below slide up,
  // fading in. The further out a block is, the further it travels and the later it starts, as the circle reaches it later.
  function settleHome(){
    const middle = innerHeight / 2
    for(const block of document.querySelectorAll('.hero header, #now, .dish, #today, #month, #days, #tips')){
      const box = block.getBoundingClientRect()
      if(!box.height || box.top > innerHeight || box.bottom < 0) continue
      const off = (box.top + box.height / 2 - middle) / middle // -1 at the top, 1 at the bottom
      const reach = Math.min(1, Math.abs(off))
      const shift = Math.sign(off) * (8 + 16 * reach)
      block.animate([{translate:`0 ${shift}px`, opacity:0}, {translate:'0 0', opacity:1}],
        {duration:700, delay:300 + 220 * reach, easing:'cubic-bezier(.2,.7,.3,1)', fill:'backwards'})
    }
  }

  // ?splash=stacked tries the words together under the logo: DABBA where DAY was, DAY arched just below it.
  if(new URLSearchParams(location.search).get('splash') === 'stacked'){
    splash.classList.add('stacked')
    $('#splash-upper-arc', splash).setAttribute('d', 'M17 171 Q110 221 203 171')
    $('#splash-lower-arc', splash).setAttribute('d', 'M42 203 Q110 246 178 203')
  }

  // DABBA and DAY sit on curves as whole words; to spring in letter by letter, each letter becomes its own text,
  // placed and turned where the font set it on the curve. Done once the font is in, so the places are right.
  const SVG = 'http://www.w3.org/2000/svg'
  let letterAt = .15
  function letterWords(){
    const words = [...splash.querySelectorAll('.splash-arcs text:not(.splash-letter)')]
    if(words.some(word => !word.getNumberOfChars())) return // a frame that isn't drawn has no places to read; try next time
    for(const word of words){
      const group = document.createElementNS(SVG, 'g')
      group.setAttribute('class', word.getAttribute('class') || '')
      ;[...word.textContent].forEach((char, i) => {
        const {x, y} = word.getStartPositionOfChar(i)
        const place = document.createElementNS(SVG, 'g')
        place.setAttribute('transform', `translate(${x} ${y}) rotate(${word.getRotationOfChar(i)})`)
        const letter = document.createElementNS(SVG, 'text')
        letter.setAttribute('class', 'splash-letter')
        letter.style.setProperty('--at', `${letterAt.toFixed(2)}s`)
        letter.textContent = char
        place.append(letter)
        group.append(place)
        letterAt += .065
      })
      letterAt += .03 // a breath between the words
      word.replaceWith(group)
    }
  }

  async function playSplash(){
    showSplash()
    await document.fonts.ready
    letterWords()
    splash.classList.remove('playing')
    void splash.offsetWidth
    splash.classList.add('playing')
    if(!holdSplash) splashTimer = setTimeout(dismissSplash, calm.matches ? 800 : 1900) // the spring settles at 1.2s; it holds a moment after
  }

  splash.addEventListener('click', dismissSplash)
  if(parent === window) playSplash()
  else {
    showSplash()
    addEventListener('message', event => {
      if(event.source !== parent || event.origin !== location.origin) return
      if(event.data === 'open') playSplash()
      if(event.data === 'preview-closed') showSplash()
    })
  }
}
