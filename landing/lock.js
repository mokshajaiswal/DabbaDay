// The reminder that goes out at 8 pm, an hour before skipping closes. Tapping it opens the calendar that same evening, with tomorrow chosen.
// Only skipping closes at 9. A delivery time can change until the meal leaves the kitchen.
// Two more versions go out the night before a day this person usually skips, in place of the standard one:
// ?pattern says so openly, and ?routine is the discarded one in Rough work. ?alarm rings instead, for those who chose Alarm.
const lock = document.querySelector('.lock'), alert = document.querySelector('.alert')
const calm = matchMedia('(prefers-reduced-motion:reduce)')
const asked = new URLSearchParams(location.search)
const usualSkip = {
  pattern:['Skipping meals tomorrow?', 'You usually skip every second Sunday. Act before the skipping window closes.'],
  routine:['Any change of plans for tomorrow?', 'Your Sunday meals are all set. You can skip any of them until 9\u00a0pm tonight.']
}
for(const version in usualSkip) if(asked.has(version)){
  document.querySelector('header p').textContent = 'Saturday, 21 November'
  document.querySelector('.alert strong').textContent = usualSkip[version][0]
  document.querySelector('#alertNote').textContent = usualSkip[version][1]
  alert.href = alert.href.replace('on=20', 'on=21')
}
// ?alarm is the same reminder for someone who chose Alarm in Profile: at 8:30 pm the system's alarm rings until it's answered.
const ringing = document.querySelector('.ringing'), snoozed = document.querySelector('.snoozed')
if(asked.has('alarm')){
  lock.classList.add('alarm')
  document.querySelector('time').textContent = '8:30'
  document.querySelector('time').dateTime = '20:30'
}
if(asked.has('phone')) alert.href += '&phone'
// Stop: the alarm goes and the lock screen is as it was. Snooze: a countdown stays on the lock screen until it rings again.
let countdown
function answer(snooze){
  ringing.classList.add('leave')
  setTimeout(() => {
    ringing.hidden = true
    if(!snooze) return
    snoozed.hidden = false
    let left = 600
    const left$ = snoozed.querySelector('.left')
    clearInterval(countdown)
    countdown = setInterval(() => {
      left = Math.max(0, left - 1)
      left$.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
    }, 1000)
  }, calm.matches ? 0 : 280)
}
document.querySelector('.snooze').onclick = () => answer(true)
document.querySelector('.stop').onclick = () => answer(false)

function wake(){
  document.querySelector('.door')?.remove()
  ringing.hidden = !lock.classList.contains('alarm')
  ringing.classList.remove('leave')
  snoozed.hidden = true
  snoozed.querySelector('.left').textContent = '10:00'
  clearInterval(countdown)
  lock.classList.remove('wake')
  void lock.offsetWidth // lets the arrival play again
  lock.classList.add('wake')
}
wake()
addEventListener('message', event => { if(event.source === parent && event.data === 'open') wake() }) // the board, going full screen
addEventListener('pageshow', event => { if(event.persisted) wake() }) // coming back from the app

// Opening the app from the banner, or from the alarm's own button: the card grows into the app.
const openApp = event => {
  const link = event.currentTarget
  if(calm.matches || event.metaKey || event.ctrlKey || event.shiftKey) return
  event.preventDefault()
  if(document.querySelector('.door')) return
  const {left, top, width, height} = link.getBoundingClientRect()
  const door = document.createElement('div')
  door.className = 'door'
  document.body.append(door)
  door.animate([{left:`${left}px`, top:`${top}px`, width:`${width}px`, height:`${height}px`, borderRadius:'24px', opacity:0}, {opacity:1, offset:.3},
    {left:0, top:0, width:`${innerWidth}px`, height:`${innerHeight}px`, borderRadius:'0px', opacity:1}], {duration:420, easing:'cubic-bezier(.3,.7,.1,1)', fill:'forwards'})
    .onfinish = () => location.href = link.href
}
alert.onclick = openApp
